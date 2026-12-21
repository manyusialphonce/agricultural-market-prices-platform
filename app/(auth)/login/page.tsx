import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/auth/login-form'
import { getSessionUser } from '@/lib/session'
import { ROLE_HOME } from '@/lib/roles'

export const metadata = { title: 'Sign in' }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>
}) {
  const user = await getSessionUser()
  if (user) redirect(ROLE_HOME[user.role])
  const { reset } = await searchParams

  return (
    <LoginForm
      notice={reset === '1' ? 'Your password was updated. Sign in with your new password.' : undefined}
    />
  )
}
