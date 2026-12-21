'use client'

import * as React from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, MailCheck, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/auth/password-input'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^(?:\+?255\d{9}|0\d{9})$/

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = React.useState('')
  const [error, setError] = React.useState<string | undefined>()
  const [submitting, setSubmitting] = React.useState(false)
  const [sentTo, setSentTo] = React.useState<string | null>(null)

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = identifier.trim()
    const compact = value.replace(/\s+/g, '')
    if (!value) {
      setError('Enter the email address or phone number linked to your account.')
      return
    }
    if (!EMAIL_RE.test(value) && !PHONE_RE.test(compact)) {
      setError('Enter a valid email address or Tanzanian phone number.')
      return
    }
    setError(undefined)
    setSubmitting(true)
    window.setTimeout(() => {
      setSubmitting(false)
      setSentTo(value)
    }, 600)
  }

  if (sentTo) {
    return (
      <div>
        <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-primary">
          <MailCheck className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-display text-3xl leading-tight font-extrabold tracking-tight text-foreground">
          Check your inbox
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          If an account exists for{' '}
          <span className="font-medium text-foreground">{sentTo}</span>, we&apos;ve sent
          instructions to reset your password.
        </p>

        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          For security, the link expires after 30 minutes. If you do not receive a message, check
          your spam folder or try the other contact method registered to your account.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <Link
            href="/login"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-4 text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Back to sign in
          </Link>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setSentTo(null)
              setIdentifier('')
            }}
            className="h-11 w-full rounded-xl text-sm"
          >
            Use a different email or phone
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
        Account recovery
      </p>
      <h1 className="mt-2 font-display text-3xl leading-tight font-extrabold tracking-tight text-foreground">
        Forgot your password?
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Enter the email address or phone number linked to your ShambaPulse account and we&apos;ll
        send you instructions to reset your password.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
        <FormField
          id="identifier"
          label="Email or phone number"
          error={error}
          hint="Use the same email address or phone number you registered with."
        >
          <Input
            id="identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            value={identifier}
            onChange={(event) => {
              setIdentifier(event.target.value)
              if (error) setError(undefined)
            }}
            placeholder="amina.mwakyusa@example.co.tz"
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? 'identifier-error' : 'identifier-hint'}
            className="h-10 px-3 text-sm"
          />
        </FormField>

        <Button type="submit" disabled={submitting} className="h-11 w-full rounded-xl text-[15px]">
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Sending instructions…
            </>
          ) : (
            <>
              <Send className="size-4" aria-hidden="true" />
              Send reset instructions
            </>
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to sign in
        </Link>
      </p>
    </div>
  )
}
