'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check, Loader2, ShoppingBasket, Sprout, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { FormField, PasswordInput } from '@/components/auth/password-input'
import { registerAccount } from '@/app/actions/auth'
import { COMMODITIES, REGIONS, getRegion } from '@/lib/data'
import { ROLE_HOME } from '@/lib/roles'
import { cn } from '@/lib/utils'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^(?:\+?255\d{9}|0\d{9})$/

type RegRole = 'farmer' | 'buyer'

type FormState = {
  fullName: string
  phone: string
  email: string
  password: string
  regionId: string
  district: string
  crops: string[]
  terms: boolean
}

type Errors = Partial<Record<keyof FormState | 'role' | 'form', string>>

const ROLE_OPTIONS = [
  { value: 'farmer', title: 'Farmer', description: 'I sell agricultural produce.', Icon: Sprout },
  { value: 'buyer', title: 'Buyer', description: 'I buy agricultural produce.', Icon: ShoppingBasket },
] as const

const COPY: Record<
  RegRole,
  {
    submit: string
    cropsLegend: string
    cropsHint: string
    cropsError: string
    toast: string
  }
> = {
  farmer: {
    submit: 'Create farmer account',
    cropsLegend: 'Crops you grow',
    cropsHint: 'Choose the crops you grow or sell most often.',
    cropsError: 'Choose at least one crop you grow.',
    toast: 'Farmer account created — welcome to ShambaPulse',
  },
  buyer: {
    submit: 'Create buyer account',
    cropsLegend: 'Commodities you buy',
    cropsHint: 'Choose the commodities you source most often.',
    cropsError: 'Choose at least one commodity you buy.',
    toast: 'Buyer account created — welcome to ShambaPulse',
  },
}

export function RegisterForm({ initialRole = 'farmer' }: { initialRole?: RegRole }) {
  const router = useRouter()
  const [role, setRole] = React.useState<RegRole>(initialRole)
  const [form, setForm] = React.useState<FormState>({
    fullName: '',
    phone: '',
    email: '',
    password: '',
    regionId: '',
    district: '',
    crops: [],
    terms: false,
  })
  const [errors, setErrors] = React.useState<Errors>({})
  const [submitting, setSubmitting] = React.useState(false)

  const copy = COPY[role]
  const region = form.regionId ? getRegion(form.regionId) : undefined

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key] || errors.form) setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }))
  }

  function chooseRole(nextRole: RegRole) {
    setRole(nextRole)
    setErrors((prev) => ({ ...prev, role: undefined, form: undefined, crops: undefined }))
  }

  function toggleCrop(id: string) {
    setForm((prev) => ({
      ...prev,
      crops: prev.crops.includes(id) ? prev.crops.filter((c) => c !== id) : [...prev.crops, id],
    }))
    if (errors.crops) setErrors((prev) => ({ ...prev, crops: undefined }))
  }

  function validate(state: FormState): Errors {
    const next: Errors = {}
    if (state.fullName.trim().length < 2) next.fullName = 'Enter your full name as it appears on your ID.'
    if (!PHONE_RE.test(state.phone.replace(/[\s-]+/g, '')))
      next.phone = 'Enter a valid Tanzanian phone number, e.g. 0754 218 640.'
    if (!EMAIL_RE.test(state.email.trim())) next.email = 'Enter a valid email address, e.g. name@example.co.tz.'
    if (state.password.length < 8 || !/[A-Za-z]/.test(state.password) || !/\d/.test(state.password))
      next.password = 'Use at least 8 characters, including a letter and a number.'
    if (!state.regionId) next.regionId = 'Select your region.'
    if (!state.district) next.district = 'Select your district.'
    if (state.crops.length === 0) next.crops = copy.cropsError
    if (!state.terms) next.terms = 'Please confirm that you agree to the platform terms.'
    return next
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = validate(form)
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    try {
      const result = await registerAccount({ ...form, role })
      if (!result.ok) {
        setErrors({ ...(result.fieldErrors ?? {}), form: result.error })
        return
      }
      toast.success(copy.toast)
      router.push(ROLE_HOME[result.data.role])
      router.refresh()
    } catch (error) {
      console.log('[v0] register submit failed:', error)
      setErrors({ form: 'We could not create your account right now. Please try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section
      aria-labelledby="register-heading"
      className="rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-[0_1px_2px_rgba(15,23,42,0.04),0_24px_48px_-24px_rgba(15,23,42,0.22)] sm:p-7"
    >
      <header>
        <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">Create an account</p>
        <h1
          id="register-heading"
          className="mt-2 font-display text-2xl leading-tight font-extrabold tracking-tight text-foreground text-balance sm:text-3xl"
        >
          Join ShambaPulse
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground text-pretty">
          One account to sell your harvest or source produce. Choose how you will use the marketplace, then add
          your details.
        </p>
      </header>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-5">
        <fieldset className="min-w-0">
          <legend className="text-[13px] font-medium text-foreground">Register as</legend>
          <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
            {ROLE_OPTIONS.map((option) => {
              const selected = role === option.value
              const isFarmer = option.value === 'farmer'
              const Icon = option.Icon
              return (
                <label
                  key={option.value}
                  className={cn(
                    'group relative flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/40',
                    selected
                      ? isFarmer
                        ? 'border-primary bg-brand-soft'
                        : 'border-info bg-info-soft'
                      : 'border-border bg-card hover:border-ring/50 hover:bg-muted/40'
                  )}
                >
                  <input
                    type="radio"
                    name="role"
                    value={option.value}
                    checked={selected}
                    onChange={() => chooseRole(option.value)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      'mt-px inline-flex size-9 shrink-0 items-center justify-center rounded-lg border bg-card',
                      selected
                        ? isFarmer
                          ? 'border-primary/25 text-primary'
                          : 'border-info/25 text-info'
                        : 'border-border text-muted-foreground group-hover:text-foreground'
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm leading-5 font-semibold text-foreground">{option.title}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                      {option.description}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'mt-px inline-flex size-4 shrink-0 items-center justify-center rounded-full border-2 bg-card transition-colors',
                      selected ? (isFarmer ? 'border-primary' : 'border-info') : 'border-input'
                    )}
                  >
                    {selected && <span className={cn('size-2 rounded-full', isFarmer ? 'bg-primary' : 'bg-info')} />}
                  </span>
                </label>
              )
            })}
          </div>
          {errors.role && (
            <p role="alert" className="mt-1.5 text-xs text-destructive">
              {errors.role}
            </p>
          )}
        </fieldset>

        <div className="flex flex-col gap-4 border-t border-border pt-5">
          <h2 className="text-[13px] font-medium text-foreground">Personal information</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="fullName" label="Full name" error={errors.fullName}>
              <Input
                id="fullName"
                name="fullName"
                autoComplete="name"
                value={form.fullName}
                onChange={(event) => update('fullName', event.target.value)}
                placeholder="e.g. Amina Mwakyusa"
                aria-invalid={Boolean(errors.fullName) || undefined}
                aria-describedby={errors.fullName ? 'fullName-error' : undefined}
                className="h-10 px-3 text-sm"
              />
            </FormField>

            <FormField id="phone" label="Phone number" error={errors.phone}>
              <Input
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={(event) => update('phone', event.target.value)}
                placeholder="0754 218 640"
                aria-invalid={Boolean(errors.phone) || undefined}
                aria-describedby={errors.phone ? 'phone-error' : undefined}
                className="h-10 px-3 text-sm"
              />
            </FormField>
          </div>

          <FormField id="email" label="Email address" error={errors.email}>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(event) => update('email', event.target.value)}
              placeholder="amina.mwakyusa@example.co.tz"
              aria-invalid={Boolean(errors.email) || undefined}
              aria-describedby={errors.email ? 'email-error' : undefined}
              className="h-10 px-3 text-sm"
            />
          </FormField>

          <FormField
            id="password"
            label="Password"
            error={errors.password}
            hint="At least 8 characters, including a letter and a number."
          >
            <PasswordInput
              id="password"
              value={form.password}
              onChange={(value) => update('password', value)}
              placeholder="Create a password"
              autoComplete="new-password"
              invalid={Boolean(errors.password)}
              describedBy={errors.password ? 'password-error' : 'password-hint'}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="regionId" label="Region" error={errors.regionId}>
              <NativeSelect
                id="regionId"
                value={form.regionId}
                onChange={(event) => {
                  setForm((prev) => ({ ...prev, regionId: event.target.value, district: '' }))
                  setErrors((prev) => ({ ...prev, regionId: undefined, district: undefined }))
                }}
                aria-invalid={Boolean(errors.regionId) || undefined}
                aria-describedby={errors.regionId ? 'regionId-error' : undefined}
                className="h-10"
              >
                <option value="">Select region</option>
                {REGIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </NativeSelect>
            </FormField>

            <FormField id="district" label="District" error={errors.district}>
              <NativeSelect
                id="district"
                value={form.district}
                onChange={(event) => update('district', event.target.value)}
                disabled={!region}
                aria-invalid={Boolean(errors.district) || undefined}
                aria-describedby={errors.district ? 'district-error' : undefined}
                className="h-10 disabled:bg-muted"
              >
                <option value="">{region ? 'Select district' : 'Select a region first'}</option>
                {region?.districts.map((district) => (
                  <option key={district} value={district}>
                    {district}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          </div>
        </div>

        <div className="h-px bg-border" aria-hidden="true" />

        <fieldset className="min-w-0">
          <legend className="flex items-center gap-2 text-[13px] font-medium text-foreground">
            {role === 'farmer' ? (
              <Sprout className="size-4 text-primary" aria-hidden="true" />
            ) : (
              <ShoppingBasket className="size-4 text-primary" aria-hidden="true" />
            )}
            {copy.cropsLegend}
          </legend>
          <p className="mt-0.5 text-xs text-muted-foreground">{copy.cropsHint}</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {COMMODITIES.map((commodity) => {
              const selected = form.crops.includes(commodity.id)
              return (
                <button
                  key={commodity.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleCrop(commodity.id)}
                  className={cn(
                    'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40',
                    selected
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-muted-foreground hover:border-ring/50 hover:text-foreground'
                  )}
                >
                  {selected && <Check className="size-3.5" aria-hidden="true" />}
                  {commodity.name}
                </button>
              )
            })}
          </div>
          {errors.crops && (
            <p role="alert" className="mt-1.5 text-xs text-destructive">
              {errors.crops}
            </p>
          )}
        </fieldset>

        <div>
          <label className="flex items-start gap-2.5 text-[13px] leading-relaxed text-muted-foreground">
            <Checkbox
              checked={form.terms}
              onCheckedChange={(checked) => update('terms', Boolean(checked))}
              className="mt-0.5"
            />
            <span>
              I agree to the ShambaPulse terms of service and confirm the information I provide is
              accurate.
            </span>
          </label>
          {errors.terms && (
            <p role="alert" className="mt-1.5 text-xs text-destructive">
              {errors.terms}
            </p>
          )}
        </div>

        {errors.form && (
          <p role="alert" className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] leading-relaxed text-destructive">
            {errors.form}
          </p>
        )}

        <Button type="submit" disabled={submitting} className="h-11 w-full rounded-xl text-[15px]">
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Creating your profile…
            </>
          ) : (
            <>
              <UserPlus className="size-4" aria-hidden="true" />
              {copy.submit}
            </>
          )}
        </Button>
      </form>

      <p className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </section>
  )
}
