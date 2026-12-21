import { redirect } from 'next/navigation'
import { RegisterForm } from '@/components/auth/register-form'
import { getSessionUser } from '@/lib/session'
import { ROLE_HOME } from '@/lib/roles'

export const metadata = { title: 'Create an account' }

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const user = await getSessionUser()
  if (user) redirect(ROLE_HOME[user.role])
  const { role } = await searchParams

  return <RegisterForm initialRole={role === 'buyer' ? 'buyer' : 'farmer'} />
}
