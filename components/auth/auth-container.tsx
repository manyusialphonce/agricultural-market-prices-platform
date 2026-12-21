'use client'

import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

export function AuthContainer({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isRegister = pathname === '/register'

  return <div className={cn('w-full', isRegister ? 'max-w-[500px]' : 'max-w-[420px]')}>{children}</div>
}
