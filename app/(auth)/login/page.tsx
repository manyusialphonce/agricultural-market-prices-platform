'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, LogIn } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { FormField, PasswordInput } from '@/components/auth/password-input'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^(?:\+?255\d{9}|0\d{9})$/

type Errors = { identifier?: string; password?: string }

export default function LoginPage() {
  const router = useRouter()
  const [identifier, setIdentifier] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [remember, setRemember] = React.useState(true)
  const [errors, setErrors] = React.useState<Errors>({})
  const [submitting, setSubmitting] = React.useState(false)

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: Errors = {}
    const id = identifier.trim()
    const compact = id.replace(/\s+/g, '')

    if (!id) next.identifier = 'Enter your email address or phone number.'
    else if (!EMAIL_RE.test(id) && !PHONE_RE.test(compact))
      next.identifier = 'Enter a valid email address or Tanzanian phone number.'

    if (!password) next.password = 'Enter your password.'
    else if (password.length < 6) next.password = 'Password must be at least 6 characters.'

    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    window.setTimeout(() => {
      toast.success('Signed in to the demo farmer portal')
      router.push('/farmer/dashboard')
    }, 550)
  }

  return (
    <div>
      <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">Welcome back</p>
      <h1 className="mt-2 font-display text-3xl leading-tight font-extrabold tracking-tight text-foreground">
        Sign in to ShambaPulse
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Check prices, compare markets and estimate your selling returns.
      </p>

      <div className="mt-5 rounded-xl border border-info/25 bg-info-soft px-3.5 py-2.5 text-xs leading-relaxed text-info">
        Prototype sign-in: enter any valid email or Tanzanian phone number and a password of at
        least 6 characters. No real account is needed.
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
        <FormField id="identifier" label="Email or phone number" error={errors.identifier}>
          <Input
            id="identifier"
            name="identifier"
            type="text"
            inputMode="email"
            autoComplete="username"
            value={identifier}
            onChange={(event) => {
              setIdentifier(event.target.value)
              if (errors.identifier) setErrors((prev) => ({ ...prev, identifier: undefined }))
            }}
            placeholder="amina.mwakyusa@example.co.tz"
            aria-invalid={Boolean(errors.identifier) || undefined}
            aria-describedby={errors.identifier ? 'identifier-error' : undefined}
            className="h-10 px-3 text-sm"
          />
        </FormField>

        <FormField id="password" label="Password" error={errors.password}>
          <PasswordInput
            id="password"
            value={password}
            onChange={(value) => {
              setPassword(value)
              if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }))
            }}
            invalid={Boolean(errors.password)}
            describedBy={errors.password ? 'password-error' : undefined}
          />
        </FormField>

        <div className="flex items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
            <Checkbox
              checked={remember}
              onCheckedChange={(checked) => setRemember(Boolean(checked))}
            />
            Remember me
          </label>
          <Link
            href="/forgot-password"
            className="text-[13px] font-medium text-primary underline-offset-4 hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" disabled={submitting} className="mt-1 h-11 w-full rounded-xl text-[15px]">
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            <>
              <LogIn className="size-4" aria-hidden="true" />
              Sign in
            </>
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to ShambaPulse?{' '}
        <Link href="/register" className="font-medium text-primary underline-offset-4 hover:underline">
          Create a farmer account
        </Link>
      </p>

      <p className="mt-6 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
        Reviewing the administration side?{' '}
        <Link href="/admin/dashboard" className="font-medium text-primary underline-offset-4 hover:underline">
          Open the admin demo portal
        </Link>
      </p>
    </div>
  )
}
