import Link from 'next/link'
import { ShieldAlert } from 'lucide-react'
import { Brand } from '@/components/brand'
import { buttonVariants } from '@/components/ui/button'
import { getSessionUser } from '@/lib/session'
import { ROLE_HOME, ROLE_LABEL } from '@/lib/roles'
import { cn } from '@/lib/utils'

export const metadata = { title: 'Access restricted' }

export default async function UnauthorizedPage() {
  const user = await getSessionUser()
  const home = user ? ROLE_HOME[user.role] : '/login'

  return (
    <main className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border px-5 py-4 sm:px-8">
        <Brand />
      </header>
      <div className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-7 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <span className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-warning-soft text-amber-700 dark:text-amber-300">
            <ShieldAlert className="size-6" aria-hidden="true" />
          </span>
          <p className="mt-4 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            403 · Access restricted
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-foreground">
            This portal is not available to your account
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {user
              ? `You are signed in as a ${ROLE_LABEL[user.role].toLowerCase()}. Your account can only open the ${ROLE_LABEL[user.role]} workspace.`
              : 'Sign in with an account that has access to this workspace.'}
          </p>
          <Link href={home} className={cn(buttonVariants(), 'mt-6 h-10 w-full rounded-xl')}>
            {user ? 'Go to my dashboard' : 'Sign in'}
          </Link>
        </div>
      </div>
    </main>
  )
}
