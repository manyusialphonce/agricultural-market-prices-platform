'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check, Loader2, Sprout, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { FormField, PasswordInput } from '@/components/auth/password-input'
import { COMMODITIES, REGIONS, getRegion } from '@/lib/data'
import { cn } from '@/lib/utils'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^(?:\+?255\d{9}|0\d{9})$/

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

type Errors = Partial<Record<keyof FormState, string>>

const INITIAL: FormState = {
  fullName: '',
  phone: '',
  email: '',
  password: '',
  regionId: '',
  district: '',
  crops: [],
  terms: false,
}

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = React.useState<FormState>(INITIAL)
  const [errors, setErrors] = React.useState<Errors>({})
  const [submitting, setSubmitting] = React.useState(false)

  const region = form.regionId ? getRegion(form.regionId) : undefined

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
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
    if (state.fullName.trim().length < 3) next.fullName = 'Enter your full name as it appears on your ID.'
    if (!PHONE_RE.test(state.phone.replace(/\s+/g, '')))
      next.phone = 'Enter a valid Tanzanian phone number, e.g. 0754 218 640.'
    if (!EMAIL_RE.test(state.email.trim()))
      next.email = 'Enter a valid email address, e.g. name@example.co.tz.'
    if (state.password.length < 8 || !/[A-Za-z]/.test(state.password) || !/\d/.test(state.password))
      next.password = 'Use at least 8 characters, including a letter and a number.'
    if (!state.regionId) next.regionId = 'Select your region.'
    if (!state.district) next.district = 'Select your district.'
    if (state.crops.length === 0) next.crops = 'Choose at least one crop you grow or sell.'
    if (!state.terms) next.terms = 'Please confirm that you agree to the platform terms.'
    return next
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = validate(form)
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    window.setTimeout(() => {
      toast.success('Farmer account created — welcome to ShambaPulse')
      router.push('/farmer/dashboard')
    }, 650)
  }

  return (
    <div>
      <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
        Farmer registration
      </p>
      <h1 className="mt-2 font-display text-3xl leading-tight font-extrabold tracking-tight text-foreground">
        Create your farmer account
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Tell us where you farm and which crops you sell so we can show the most useful prices.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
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
                setForm((prev) => ({
                  ...prev,
                  regionId: event.target.value,
                  district: '',
                }))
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

        <fieldset>
          <legend className="flex items-center gap-2 text-[13px] font-medium text-foreground">
            <Sprout className="size-4 text-primary" aria-hidden="true" />
            Preferred crops
          </legend>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Choose the crops you grow or sell most often.
          </p>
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
              I agree to the ShambaPulse terms of service and consent to receiving market price
              updates by email or SMS according to my notification preferences.
            </span>
          </label>
          {errors.terms && (
            <p role="alert" className="mt-1.5 text-xs text-destructive">
              {errors.terms}
            </p>
          )}
        </div>

        <Button type="submit" disabled={submitting} className="mt-1 h-11 w-full rounded-xl text-[15px]">
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Creating your profile…
            </>
          ) : (
            <>
              <UserPlus className="size-4" aria-hidden="true" />
              Create farmer account
            </>
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  )
}
