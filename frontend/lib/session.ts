import { cache } from 'react'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { normalizeRole, ROLE_HOME, type Role } from '@/lib/roles'

export type SessionUser = {
  id: string
  name: string
  email: string
  role: Role
  phone: string
  regionId: string | null
  district: string | null
  crops: string[]
  verified: boolean
  createdAt: Date
}

function parseCrops(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.filter((item): item is string => typeof item === 'string')
  if (typeof raw !== 'string') return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null)
  if (!session?.user) return null
  const raw = session.user as typeof session.user & {
    role?: string | null
    phone?: string | null
    regionId?: string | null
    district?: string | null
    crops?: string | null
    disabled?: boolean | null
    verified?: boolean | null
  }
  // A disabled account is treated as signed out everywhere.
  if (raw.disabled) return null
  const role = normalizeRole(raw.role)
  if (!role) return null
  return {
    id: raw.id,
    name: raw.name,
    email: raw.email,
    role,
    phone: raw.phone ?? '',
    regionId: raw.regionId ?? null,
    district: raw.district ?? null,
    crops: parseCrops(raw.crops),
    verified: Boolean(raw.verified),
    createdAt: new Date(raw.createdAt),
  }
})

export async function requireRole(role: Role): Promise<SessionUser> {
  const user = await getSessionUser()
  if (!user) redirect('/login')
  if (user.role !== role) redirect(`/unauthorized?area=${role}`)
  return user
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser()
  if (!user) redirect('/login')
  return user
}

export function homeFor(role: Role) {
  return ROLE_HOME[role]
}
