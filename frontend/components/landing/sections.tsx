import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  Calculator,
  FileDown,
  GitCompareArrows,
  HandCoins,
  Search,
  Store,
  TrendingUp,
} from 'lucide-react'
import { TrendBadge } from '@/components/shared/status-badge'
import { buttonVariants } from '@/components/ui/button'
import type { CommoditySummary } from '@/lib/data'
import { formatTZS } from '@/lib/format'
import { cn } from '@/lib/utils'

const CAPABILITIES = [
  {
    icon: Store,
    title: 'Wholesale & retail prices',
    description: 'Both price types recorded separately in TZS for every commodity.',
  },
  {
    icon: GitCompareArrows,
    title: 'Market-by-market comparison',
    description: 'Line up markets side by side to see where the price advantage sits.',
  },
  {
    icon: Calculator,
    title: 'Net-return estimates',
    description: 'Deduct transport, handling and levies before choosing a buyer.',
  },
  {
    icon: FileDown,
    title: 'Exportable price records',
    description: 'Download filtered price data as CSV for reporting and planning.',
  },
]

export function CapabilitiesBand() {
  return (
    <section aria-label="Platform capabilities" className="pb-4">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {CAPABILITIES.map((capability) => (
            <div key={capability.title} className="bg-card px-5 py-5 sm:px-7">
              <span className="inline-flex size-9 items-center justify-center rounded-xl bg-brand-soft text-primary">
                <capability.icon className="size-[18px]" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-semibold text-foreground text-balance">
                {capability.title}
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
                {capability.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

const STEPS = [
  {
    icon: Search,
    title: 'Check the latest prices',
    description:
      'Search any commodity and see the latest wholesale and retail price in each market, with the observation date and review status.',
  },
  {
    icon: GitCompareArrows,
    title: 'Compare markets',
    description:
      'Put several markets side by side and see the price difference between the cheapest and the highest paying market.',
  },
  {
    icon: Calculator,
    title: 'Estimate your returns',
    description:
      'Add transport, loading and other selling expenses to turn a headline price into your real expected income.',
  },
  {
    icon: HandCoins,
    title: 'Sell with confidence',
    description:
      'Choose the market that leaves you with the most money — not just the one that quotes the highest price.',
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-24 border-y border-border bg-card/50">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
            How it works
          </p>
          <h2 className="mt-3 font-display text-3xl leading-tight font-extrabold tracking-tight text-foreground text-balance sm:text-4xl">
            From market price to a confident sale
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground text-pretty">
            Four simple steps help you decide what to sell, where to sell it and what you can
            expect to keep.
          </p>
        </div>

        <ol className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-display text-[11px] font-bold tracking-[0.14em] text-primary uppercase">
                  Step {String(index + 1).padStart(2, '0')}
                </span>
                <span className="inline-flex size-9 items-center justify-center rounded-xl bg-brand-soft text-primary">
                  <step.icon className="size-[18px]" aria-hidden="true" />
                </span>
              </div>
              <h3 className="mt-5 font-display text-[17px] leading-snug font-bold tracking-tight text-foreground">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function FeaturedCommodities({ summaries }: { summaries: CommoditySummary[] }) {
  return (
    <section id="commodities" className="scroll-mt-24">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
              Featured commodities
            </p>
            <h2 className="mt-3 font-display text-3xl leading-tight font-extrabold tracking-tight text-foreground text-balance sm:text-4xl">
              Tanzanian crops, priced across markets
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground text-pretty">
              Average wholesale prices across recorded markets, with the 7-day movement for each
              commodity.
            </p>
          </div>
          <Link
            href="/farmer/market-prices"
            className={cn(buttonVariants({ variant: 'outline' }), 'h-10 w-fit rounded-xl px-4 text-sm')}
          >
            View all market prices
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {summaries.map((summary) => (
            <Link
              key={summary.commodity.id}
              href={`/farmer/market-prices?commodity=${summary.commodity.id}`}
              className="group rounded-2xl border border-border bg-card p-3 transition-all hover:border-ring/50 hover:shadow-[0_16px_40px_-24px_rgba(15,23,42,0.35)] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-muted">
                <Image
                  src={summary.commodity.image}
                  alt={`${summary.commodity.name} — representative commodity photo`}
                  fill
                  sizes="(min-width: 1024px) 300px, (min-width: 640px) 45vw, 92vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <span className="absolute top-2.5 left-2.5 rounded-full bg-background/90 px-2.5 py-0.5 text-[11px] font-medium text-foreground backdrop-blur">
                  {summary.commodity.category}
                </span>
              </div>
              <div className="flex items-start justify-between gap-2 px-1.5 pt-3.5">
                <div className="min-w-0">
                  <h3 className="font-display text-base leading-tight font-bold tracking-tight text-foreground">
                    {summary.commodity.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {summary.commodity.localName}
                  </p>
                </div>
                <TrendBadge value={summary.changePct} label="7-day change" />
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-border px-1.5 pt-3">
                <span className="font-display text-[17px] font-extrabold tracking-tight text-foreground tabular-nums">
                  {formatTZS(summary.avg)}
                </span>
                <span className="text-[11px] text-muted-foreground">per {summary.commodity.unit}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

const BENEFITS = [
  {
    icon: BadgeCheck,
    title: 'Transparent price records',
    description:
      'Every price shows when it was observed, which market reported it and its current review status.',
  },
  {
    icon: GitCompareArrows,
    title: 'Highest price vs. best return',
    description:
      'The market quoting the highest price is not always the most profitable once transport is deducted. We show both.',
  },
  {
    icon: TrendingUp,
    title: 'Trends over time',
    description:
      'Daily, weekly and monthly price history helps you decide whether to sell now or wait for a better window.',
  },
  {
    icon: BellRing,
    title: 'Alerts for your crops',
    description:
      'Follow the commodities you grow and get notified when prices rise or fall in the markets you care about.',
  },
]

export function Benefits() {
  return (
    <section className="border-y border-border bg-card/50">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-8 lg:py-20">
        <div className="lg:col-span-5">
          <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
            Platform benefits
          </p>
          <h2 className="mt-3 font-display text-3xl leading-tight font-extrabold tracking-tight text-foreground text-balance sm:text-4xl">
            Built around the decisions farmers actually make
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground text-pretty">
            Selling well is not only about the price on the board. It is about knowing your options,
            understanding your costs and choosing the market that leaves more in your pocket.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/farmer/calculator"
              className={cn(buttonVariants(), 'h-10 rounded-xl px-4 text-sm')}
            >
              Try the selling calculator
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/farmer/dashboard"
              className={cn(buttonVariants({ variant: 'outline' }), 'h-10 rounded-xl px-4 text-sm')}
            >
              Open farmer dashboard
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
          {BENEFITS.map((benefit) => (
            <div key={benefit.title} className="rounded-2xl border border-border bg-card p-5">
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand-soft text-primary">
                <benefit.icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-base leading-snug font-bold tracking-tight text-foreground">
                {benefit.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {benefit.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
