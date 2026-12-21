import { redirect } from 'next/navigation'
import { ForgotPasswordForm } from '@/components/auth/password-recovery-forms'
import { getSessionUser } from '@/lib/session'
import { ROLE_HOME } from '@/lib/roles'

export const metadata = { title: 'Forgot password' }

export default async function ForgotPasswordPage() {
  const user = await getSessionUser()
  if (user) redirect(ROLE_HOME[user.role])
  return <ForgotPasswordForm />
}
