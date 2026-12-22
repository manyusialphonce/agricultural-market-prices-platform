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
import { loginAccount } from '@/app/actions/auth'
import { ROLE_HOME } from '@/lib/roles'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^(?:\+?255\d{9}|0\d{9})$/

type Errors = { identifier?: string; password?: string; form?: string }

export function LoginForm({ notice }: { notice?: string }) {
  const router = useRouter()
  const [identifier, setIdentifier] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [remember, setRemember] = React.useState(true)
  const [errors, setErrors] = React.useState<Errors>({})
  const [submitting, setSubmitting] = React.useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: Errors = {}
    const id = identifier.trim()
    const compact = id.replace(/[\s-]+/g, '')

    if (!id) next.identifier = 'Enter your email address or phone number.'
    else if (!EMAIL_RE.test(id) && !PHONE_RE.test(compact))
      next.identifier = 'Enter a valid email address or Tanzanian phone number.'
    if (!password) next.password = 'Enter your password.'

    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    try {
      const result = await loginAccount({ identifier: id, password, rememberMe: remember })
      if (!result.ok) {
        setErrors({ form: result.error })
        return
      }
      toast.success(`Welcome back, ${result.data.name.split(' ')[0]}`)
      router.push(ROLE_HOME[result.data.role])
      router.refresh()
    } catch (error) {
      console.log('[v0] login submit failed:', error)
      setErrors({ form: 'Something went wrong while signing in. Please try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">Welcome back</p>
      <h1 className="mt-2 font-display text-3xl leading-tight font-extrabold tracking-tight text-foreground">
        Sign in to ShambaPulse
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Farmers, buyers and administrators use one sign-in. We take you to the right workspace
        automatically.
      </p>

      {notice && (
        <p
          role="status"
          className="mt-4 rounded-xl border border-border bg-brand-soft px-3.5 py-2.5 text-[13px] leading-relaxed text-primary"
        >
          {notice}
        </p>
      )}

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
              if (errors.identifier || errors.form) setErrors((prev) => ({ ...prev, identifier: undefined, form: undefined }))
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
              if (errors.password || errors.form) setErrors((prev) => ({ ...prev, password: undefined, form: undefined }))
            }}
            invalid={Boolean(errors.password)}
            describedBy={errors.password ? 'password-error' : undefined}
          />
        </FormField>

        <div className="flex items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
            <Checkbox checked={remember} onCheckedChange={(checked) => setRemember(Boolean(checked))} />
            Keep me signed in
          </label>
          <Link
            href="/forgot-password"
            className="text-[13px] font-medium text-primary underline-offset-4 hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        {errors.form && (
          <p role="alert" className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] leading-relaxed text-destructive">
            {errors.form}
          </p>
        )}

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
          Create an account
        </Link>
      </p>

      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <Link
          href="/register?role=farmer"
          className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-[13px] leading-relaxed text-muted-foreground transition-colors hover:border-ring/50 hover:text-foreground"
        >
          <span className="block font-semibold text-foreground">Sell your harvest</span>
          Farmer account · list produce and receive requests
        </Link>
        <Link
          href="/register?role=buyer"
          className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-[13px] leading-relaxed text-muted-foreground transition-colors hover:border-ring/50 hover:text-foreground"
        >
          <span className="block font-semibold text-foreground">Source produce</span>
          Buyer account · browse listings and place requests
        </Link>
      </div>
    </div>
  )
}
