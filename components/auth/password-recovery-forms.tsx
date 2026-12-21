'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CheckCircle2, KeyRound, Loader2, MailCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField, PasswordInput } from '@/components/auth/password-input'
import { requestPasswordReset, resetPassword } from '@/app/actions/auth'

export function ForgotPasswordForm() {
  const [email, setEmail] = React.useState('')
  const [error, setError] = React.useState<string | undefined>()
  const [submitting, setSubmitting] = React.useState(false)
  const [sent, setSent] = React.useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter the email address you registered with.')
      return
    }
    setError(undefined)
    setSubmitting(true)
    try {
      await requestPasswordReset({ email })
      setSent(true)
    } finally {
      setSubmitting(false)
    }
  }

  if (sent) {
    return (
      <div>
        <span className="inline-flex size-12 items-center justify-center rounded-full bg-brand-soft text-primary">
          <MailCheck className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-display text-3xl leading-tight font-extrabold tracking-tight text-foreground">
          Check your inbox
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          If an account exists for <span className="font-medium text-foreground">{email.trim()}</span>, we
          have sent a single-use link to reset your password. The link expires in one hour.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <Button
            type="button"
            onClick={() => setSent(false)}
            variant="outline"
            className="h-11 w-full rounded-xl text-[15px]"
          >
            Use a different email
          </Button>
          <Link
            href="/login"
            className="inline-flex h-11 items-center justify-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to sign in
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div>
      <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">Account recovery</p>
      <h1 className="mt-2 font-display text-3xl leading-tight font-extrabold tracking-tight text-foreground">
        Forgot your password?
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Enter the email address linked to your ShambaPulse account and we will send you a link to choose a
        new password.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
        <FormField id="email" label="Email address" error={error}>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              if (error) setError(undefined)
            }}
            placeholder="amina.mwakyusa@example.co.tz"
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? 'email-error' : undefined}
            className="h-10 px-3 text-sm"
          />
        </FormField>

        <Button type="submit" disabled={submitting} className="mt-1 h-11 w-full rounded-xl text-[15px]">
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Sending link…
            </>
          ) : (
            <>
              <KeyRound className="size-4" aria-hidden="true" />
              Send reset link
            </>
          )}
        </Button>
      </form>

      <Link
        href="/login"
        className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to sign in
      </Link>
    </div>
  )
}

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter()
  const [password, setPassword] = React.useState('')
  const [confirm, setConfirm] = React.useState('')
  const [errors, setErrors] = React.useState<{ password?: string; confirm?: string; form?: string }>({})
  const [submitting, setSubmitting] = React.useState(false)
  const [done, setDone] = React.useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: typeof errors = {}
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      next.password = 'Use at least 8 characters, including a letter and a number.'
    }
    if (confirm !== password) next.confirm = 'Passwords do not match.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    try {
      const result = await resetPassword({ token, password })
      if (!result.ok) {
        setErrors({ form: result.error, ...(result.fieldErrors ?? {}) })
        return
      }
      setDone(true)
      toast.success('Password updated — sign in with your new password')
      router.push('/login')
    } finally {
      setSubmitting(false)
    }
  }

  if (!token) {
    return (
      <div>
        <h1 className="font-display text-3xl leading-tight font-extrabold tracking-tight text-foreground">
          Reset link incomplete
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          This page needs the single-use link from your password reset email. Request a fresh link to
          continue.
        </p>
        <Link
          href="/forgot-password"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          Request a new link
        </Link>
      </div>
    )
  }

  if (done) {
    return (
      <div>
        <span className="inline-flex size-12 items-center justify-center rounded-full bg-brand-soft text-primary">
          <CheckCircle2 className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-display text-3xl leading-tight font-extrabold tracking-tight text-foreground">
          Password updated
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          You can now sign in with your new password.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          Go to sign in
        </Link>
      </div>
    )
  }

  return (
    <div>
      <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">Account recovery</p>
      <h1 className="mt-2 font-display text-3xl leading-tight font-extrabold tracking-tight text-foreground">
        Choose a new password
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Your new password must be at least 8 characters and include a letter and a number.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
        <FormField id="password" label="New password" error={errors.password}>
          <PasswordInput
            id="password"
            value={password}
            onChange={(value) => {
              setPassword(value)
              if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }))
            }}
            autoComplete="new-password"
            invalid={Boolean(errors.password)}
            describedBy={errors.password ? 'password-error' : undefined}
          />
        </FormField>
        <FormField id="confirm" label="Confirm new password" error={errors.confirm}>
          <PasswordInput
            id="confirm"
            value={confirm}
            onChange={(value) => {
              setConfirm(value)
              if (errors.confirm) setErrors((prev) => ({ ...prev, confirm: undefined }))
            }}
            autoComplete="new-password"
            invalid={Boolean(errors.confirm)}
            describedBy={errors.confirm ? 'confirm-error' : undefined}
          />
        </FormField>
        {errors.form && (
          <p role="alert" className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] leading-relaxed text-destructive">
            {errors.form}
          </p>
        )}
        <Button type="submit" disabled={submitting} className="mt-1 h-11 w-full rounded-xl text-[15px]">
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Updating password…
            </>
          ) : (
            'Update password'
          )}
        </Button>
      </form>
    </div>
  )
}
