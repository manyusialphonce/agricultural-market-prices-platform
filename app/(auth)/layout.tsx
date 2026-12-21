import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, Quote } from 'lucide-react'
import { Brand } from '@/components/brand'
import { ThemeToggle } from '@/components/theme-toggle'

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
          <div className="w-full max-w-[420px]">{children}</div>
        </main>

        <p className="text-center text-xs leading-relaxed text-muted-foreground lg:text-left">
          Demo prototype · Sample data only · No real accounts are created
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
              <Quote className="size-5 text-emerald-300" aria-hidden="true" />
              <p className="mt-3 font-display text-[17px] leading-relaxed font-semibold text-white text-pretty">
                Knowing the price in Mwanjelwa and Kirumba before the buyer called changed how I
                negotiated. I finally sell where I earn more.
              </p>
              <p className="mt-3 text-sm text-slate-300">
                Amina Mwakyusa · Maize farmer, Mufindi, Iringa{' '}
                <span className="text-slate-400">(demo profile)</span>
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-slate-300">
              <span>
                <span className="font-display font-bold text-white tabular-nums">12</span> markets
              </span>
              <span>
                <span className="font-display font-bold text-white tabular-nums">8</span> commodities
              </span>
              <span>
                <span className="font-display font-bold text-white tabular-nums">180</span> days of
                price history
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
