import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, Check } from 'lucide-react'
import { Brand } from '@/components/brand'
import { ThemeToggle } from '@/components/theme-toggle'
import { AuthContainer } from '@/components/auth/auth-container'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-2">
      <div className="flex min-h-dvh flex-col px-5 py-5 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between gap-4">
          <Brand />
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Back to home
            </Link>
            <ThemeToggle />
          </div>
        </div>

        <main className="flex flex-1 items-center justify-center py-8">
          <AuthContainer>{children}</AuthContainer>
        </main>

        <p className="text-center text-xs leading-relaxed text-muted-foreground lg:text-left">
          © 2026 ShambaPulse · Agricultural Market Intelligence · Prices in TZS
        </p>
      </div>

      <div className="relative hidden p-3 lg:block">
        <div className="relative h-[calc(100dvh-1.5rem)] overflow-hidden rounded-[28px] bg-[#0F172A]">
          <Image
            src="/images/auth-fields.png"
            alt="A Tanzanian farmer inspecting ripe maize in a green field at golden hour"
            fill
            sizes="50vw"
            className="object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-[#0F172A]/25 to-transparent"
            aria-hidden="true"
          />
          <div className="absolute inset-x-0 bottom-0 p-8 text-white xl:p-10">
            <div className="max-w-md rounded-2xl border border-white/15 bg-white/[0.07] p-5 backdrop-blur-md">
              <p className="text-xs font-semibold tracking-[0.14em] text-emerald-300 uppercase">
                ShambaPulse
              </p>
              <p className="mt-3 font-display text-[19px] leading-snug font-semibold text-white text-pretty">
                Know the price before you negotiate.
              </p>
              <ul className="mt-4 flex flex-col gap-2.5 text-sm leading-relaxed text-slate-200">
                {[
                  'Wholesale and retail prices recorded in TZS',
                  'Compare markets and estimate returns after transport and handling',
                  'A review status shown on every price record',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
                      <Check className="size-3" aria-hidden="true" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
