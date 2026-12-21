import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Check, MapPin, ShieldCheck, Wallet } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { Sparkline } from '@/components/charts/sparkline'
import { TrendBadge } from '@/components/shared/status-badge'
import { bestNetOpportunity, compareMarketReturns } from '@/lib/calc'
import { getMarketQuotes, getSeries } from '@/lib/data'
import { formatTZS } from '@/lib/format'
import { cn } from '@/lib/utils'

export function Hero() {
  const topQuote = getMarketQuotes('maize', 'wholesale', 'latest')[0]
  const sparkPoints = getSeries('maize', [topQuote.market.id], 'wholesale', 30, 'daily')
  const opportunities = compareMarketReturns({
    commodityId: 'maize',
    priceType: 'wholesale',
    period: 'latest',
    marketIds: [],
    quantity: 30,
    farmRegionId: 'iringa',
  })
  const bestNet = bestNetOpportunity(opportunities)

  const priceCard = (
    <div className="w-full rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xl sm:w-[300px]">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-muted-foreground">
          <span className="size-1.5 rounded-full bg-brand-accent" aria-hidden="true" />
          Latest recorded price
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-positive">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          Verified
        </span>
      </div>
      <div className="mt-2.5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Maize · 90 kg bag · Wholesale</p>
          <p className="mt-0.5 font-display text-[26px] leading-none font-extrabold tracking-tight text-foreground tabular-nums">
            {formatTZS(topQuote.price)}
          </p>
        </div>
        <Sparkline data={sparkPoints} className="h-11 w-24 shrink-0" />
      </div>
      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-border pt-3">
        <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-foreground">
          <MapPin className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="truncate">{topQuote.market.name}</span>
        </span>
        <TrendBadge value={topQuote.changePct} label="7-day change" />
      </div>
    </div>
  )

  const netCard = bestNet && (
    <div className="w-full rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xl sm:w-[252px]">
      <div className="flex items-center gap-2 text-[11.5px] font-medium text-muted-foreground">
        <Wallet className="size-3.5 text-primary" aria-hidden="true" />
        Best estimated net return
      </div>
      <p className="mt-1.5 font-display text-xl leading-none font-extrabold tracking-tight text-foreground tabular-nums">
        {formatTZS(bestNet.net, { compact: true })}
      </p>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        30 bags of maize from Iringa →{' '}
        <span className="font-medium text-foreground">{bestNet.quote.market.name}</span>
      </p>
    </div>
  )

  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-10 pb-14 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:pt-16 lg:pb-20">
        <div className="lg:col-span-6 xl:pr-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
            <span className="relative flex size-2" aria-hidden="true">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-accent opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-brand-accent" />
            </span>
            Market intelligence for Tanzanian farmers
          </span>

          <h1 className="mt-5 font-display text-[38px] leading-[1.06] font-extrabold tracking-tight text-foreground text-balance sm:text-5xl lg:text-[56px]">
            Make Smarter Agricultural{' '}
            <span className="text-primary">Selling Decisions.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground text-pretty sm:text-[17px]">
            Check market prices for your crops, compare markets side by side, and see what
            you&apos;ll actually earn after transport and selling costs — before you agree to a
            buyer&apos;s price.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/farmer/market-prices"
              className={cn(buttonVariants(), 'h-12 justify-center gap-2 rounded-xl px-5 text-[15px]')}
            >
              Explore Market Prices
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/register"
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'h-12 justify-center rounded-xl px-5 text-[15px]'
              )}
            >
              Get Started
            </Link>
          </div>

          <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-muted-foreground">
            {['12 markets tracked', '8 key commodities', 'Wholesale & retail prices'].map((item) => (
              <li key={item} className="inline-flex items-center gap-1.5">
                <span className="inline-flex size-4 items-center justify-center rounded-full bg-brand-soft text-primary">
                  <Check className="size-3" aria-hidden="true" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-6">
          <div className="relative mx-auto max-w-[520px] lg:mr-0 lg:max-w-none">
            <div
              className="absolute -inset-3 -z-10 hidden rounded-[36px] bg-brand-soft sm:block"
              aria-hidden="true"
            />
            <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] border border-border bg-muted shadow-[0_24px_60px_-24px_rgba(15,23,42,0.35)] sm:aspect-[6/5] lg:aspect-[4/5]">
              <Image
                src="/images/hero-market.png"
                alt="A Tanzanian farmer smiling at a busy market while holding a basket of fresh maize and tomatoes"
                fill
                priority
                sizes="(min-width: 1024px) 560px, 92vw"
                className="object-cover object-[50%_30%]"
              />
            </div>

            {/* Floating data cards on larger screens */}
            <div className="absolute top-6 -right-4 hidden lg:block">{priceCard}</div>
            <div className="absolute bottom-8 -left-5 hidden lg:block">{netCard}</div>
          </div>

          {/* Stacked data cards on small screens */}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row lg:hidden">
            {priceCard}
            {netCard}
          </div>
        </div>
      </div>
    </section>
  )
}
