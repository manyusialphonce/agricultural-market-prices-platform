'use server'

import { randomUUID } from 'node:crypto'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { APIError } from 'better-auth/api'
import { and, eq, ne } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { notification, user as userTable } from '@/lib/db/schema'
import { COMMODITIES, REGIONS } from '@/lib/data'
import { normalizeRole, type Role } from '@/lib/roles'
import { getSessionUser } from '@/lib/session'
import { normalizePhone } from '@/lib/phone'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const COMMODITY_IDS = new Set(COMMODITIES.map((commodity) => commodity.id))

export type ActionResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? { data?: undefined } : { data: T }))
  | { ok: false; error: string; fieldErrors?: Record<string, string> }

function isPhoneLike(value: string) {
  return /^[\d\s+-]{9,}$/.test(value)
}

export async function registerAccount(input: {
  fullName: string
  phone: string
  email: string
  password: string
  regionId: string
  district: string
  crops: string[]
  role: string
  terms: boolean
}): Promise<ActionResult<{ role: Role }>> {
  const fieldErrors: Record<string, string> = {}
  const fullName = (input.fullName ?? '').trim()
  const email = (input.email ?? '').trim().toLowerCase()
  const phone = normalizePhone(input.phone ?? '')
  const password = input.password ?? ''
  const role = normalizeRole(input.role)
  const region = REGIONS.find((item) => item.id === input.regionId)
  const crops = Array.isArray(input.crops) ? input.crops.filter((id) => COMMODITY_IDS.has(id)) : []

  if (!role || (role !== 'farmer' && role !== 'buyer')) {
    fieldErrors.role = 'Choose whether you are registering as a farmer or a buyer.'
  }
  if (fullName.length < 2 || fullName.length > 80) {
    fieldErrors.fullName = 'Enter your full name (2–80 characters).'
  }
  if (!phone) fieldErrors.phone = 'Enter a valid Tanzanian phone number, e.g. 0754 218 640.'
  if (!EMAIL_RE.test(email)) fieldErrors.email = 'Enter a valid email address.'
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    fieldErrors.password = 'Use at least 8 characters, including a letter and a number.'
  }
  if (!region) fieldErrors.regionId = 'Select your region.'
  else if (!region.districts.includes(input.district)) fieldErrors.district = 'Select your district.'
  if (crops.length === 0) {
    fieldErrors.crops =
      role === 'buyer' ? 'Choose at least one commodity you buy.' : 'Choose at least one crop you grow.'
  }
  if (!input.terms) fieldErrors.terms = 'Please confirm that you agree to the platform terms.'
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: 'Please correct the highlighted fields.', fieldErrors }
  }

  const [existingEmail] = await db
    .select({ id: userTable.id })
    .from(userTable)
    .where(eq(userTable.email, email))
    .limit(1)
  if (existingEmail) {
    return {
      ok: false,
      error: 'An account already exists for this email.',
      fieldErrors: { email: 'An account with this email already exists. Try signing in instead.' },
    }
  }
  const [existingPhone] = await db
    .select({ id: userTable.id })
    .from(userTable)
    .where(eq(userTable.phone, phone!))
    .limit(1)
  if (existingPhone) {
    return {
      ok: false,
      error: 'An account already exists for this phone number.',
      fieldErrors: { phone: 'This phone number is already registered. Try signing in instead.' },
    }
  }

  let createdId: string
  try {
    const result = await auth.api.signUpEmail({
      body: {
        email,
        password,
        name: fullName,
        phone: phone!,
        regionId: input.regionId,
        district: input.district,
        crops: JSON.stringify(crops),
      },
    })
    createdId = result.user.id
  } catch (error) {
    console.error('Account registration failed.')
    if (error instanceof APIError && error.body?.code === 'USER_ALREADY_EXISTS') {
      return {
        ok: false,
        error: 'An account already exists for this email.',
        fieldErrors: { email: 'An account with this email already exists. Try signing in instead.' },
      }
    }
    return { ok: false, error: 'We could not create your account. Please try again.' }
  }

  await db.update(userTable).set({ role: role!, updatedAt: new Date() }).where(eq(userTable.id, createdId))

  await db.insert(notification).values({
    id: randomUUID(),
    userId: createdId,
    kind: 'account',
    title: role === 'buyer' ? 'Your buyer account is ready' : 'Your farmer account is ready',
    body:
      role === 'buyer'
        ? 'Browse verified farmers, send purchase requests and track your orders from your dashboard.'
        : 'Create your first produce listing so buyers can find your harvest.',
    href: role === 'buyer' ? '/buyer/marketplace' : '/farmer/listings',
  })

  return { ok: true, data: { role: role! } }
}

export async function loginAccount(input: {
  identifier: string
  password: string
  rememberMe?: boolean
}): Promise<ActionResult<{ role: Role; name: string }>> {
  const identifier = (input.identifier ?? '').trim()
  const password = input.password ?? ''
  if (!identifier || !password) {
    return { ok: false, error: 'Enter your email/phone number and password.' }
  }

  let email = identifier.toLowerCase()
  if (isPhoneLike(identifier)) {
    const phone = normalizePhone(identifier)
    if (!phone) return { ok: false, error: 'Invalid phone number or password.' }
    const [row] = await db
      .select({ email: userTable.email })
      .from(userTable)
      .where(eq(userTable.phone, phone))
      .limit(1)
    if (!row) return { ok: false, error: 'Invalid phone number or password.' }
    email = row.email
  } else if (!EMAIL_RE.test(email)) {
    return { ok: false, error: 'Invalid email address or password.' }
  }

  let signedInId: string
  let signedInName: string
  try {
    const result = await auth.api.signInEmail({
      body: { email, password, rememberMe: input.rememberMe !== false },
      headers: await headers(),
    })
    signedInId = result.user.id
    signedInName = result.user.name
  } catch (error) {
    console.warn('Authentication rejected a sign-in attempt.')
    return { ok: false, error: 'Invalid credentials. Check your details and try again.' }
  }

  const [row] = await db
    .select({ role: userTable.role, disabled: userTable.disabled })
    .from(userTable)
    .where(eq(userTable.id, signedInId))
    .limit(1)

  if (!row || row.disabled) {
    await auth.api.signOut({ headers: await headers() }).catch(() => undefined)
    return {
      ok: false,
      error: 'This account has been disabled. Contact a ShambaPulse administrator for help.',
    }
  }

  const role = normalizeRole(row.role)
  if (!role) {
    await auth.api.signOut({ headers: await headers() }).catch(() => undefined)
    return { ok: false, error: 'This account does not have portal access yet.' }
  }

  return { ok: true, data: { role, name: signedInName } }
}

export async function requestPasswordReset(input: { email: string }): Promise<ActionResult> {
  const email = (input.email ?? '').trim().toLowerCase()
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: 'Enter a valid email address.', fieldErrors: { email: 'Enter a valid email address.' } }
  }

  const [row] = await db
    .select({ id: userTable.id })
    .from(userTable)
    .where(eq(userTable.email, email))
    .limit(1)

  if (row) {
    const headerList = await headers()
    const origin = headerList.get('origin') ?? process.env.BETTER_AUTH_URL ?? 'http://localhost:3000'
    try {
      await auth.api.requestPasswordReset({
        body: { email, redirectTo: `${origin}/reset-password` },
      })
    } catch (error) {
      console.error('Password reset request could not be processed.')
    }
  }

  // Always report the same outcome so the form cannot be used to probe accounts.
  return { ok: true }
}

export async function resetPassword(input: { token: string; password: string }): Promise<ActionResult> {
  const token = (input.token ?? '').trim()
  const password = input.password ?? ''
  if (!token) return { ok: false, error: 'This reset link is incomplete. Request a new one.' }
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return {
      ok: false,
      error: 'Use at least 8 characters, including a letter and a number.',
      fieldErrors: { password: 'Use at least 8 characters, including a letter and a number.' },
    }
  }
  try {
    await auth.api.resetPassword({ body: { token, newPassword: password } })
  } catch (error) {
    console.warn('Password reset token was rejected.')
    return { ok: false, error: 'This reset link is invalid or has expired. Request a new one.' }
  }
  return { ok: true }
}

export async function updateProfile(input: {
  name: string
  phone: string
  regionId: string
  district: string
  crops: string[]
}): Promise<ActionResult> {
  const sessionUser = await getSessionUser()
  if (!sessionUser) return { ok: false, error: 'Your session has expired. Sign in again.' }

  const fieldErrors: Record<string, string> = {}
  const name = (input.name ?? '').trim()
  const phone = normalizePhone(input.phone ?? '')
  const region = REGIONS.find((item) => item.id === input.regionId)
  const crops = Array.isArray(input.crops) ? input.crops.filter((id) => COMMODITY_IDS.has(id)) : []

  if (name.length < 2 || name.length > 80) fieldErrors.name = 'Enter your full name.'
  if (!phone) fieldErrors.phone = 'Enter a valid Tanzanian phone number.'
  if (!region) fieldErrors.regionId = 'Select your region.'
  else if (!region.districts.includes(input.district)) fieldErrors.district = 'Select your district.'
  if (crops.length === 0) fieldErrors.crops = 'Choose at least one commodity.'
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: 'Please correct the highlighted fields.', fieldErrors }
  }

  const clash = await db
    .select({ id: userTable.id })
    .from(userTable)
    .where(and(eq(userTable.phone, phone!), ne(userTable.id, sessionUser.id)))
    .limit(1)
  if (clash.length > 0) {
    return {
      ok: false,
      error: 'That phone number is already in use.',
      fieldErrors: { phone: 'That phone number is already in use by another account.' },
    }
  }

  await db
    .update(userTable)
    .set({
      name,
      phone: phone!,
      regionId: input.regionId,
      district: input.district,
      crops: JSON.stringify(crops),
      updatedAt: new Date(),
    })
    .where(eq(userTable.id, sessionUser.id))

  revalidatePath('/farmer/profile')
  revalidatePath('/buyer/profile')
  revalidatePath('/', 'layout')
  return { ok: true }
}
