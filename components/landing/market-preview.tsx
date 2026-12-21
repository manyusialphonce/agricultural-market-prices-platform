'use client'

import * as React from 'react'
import Link from 'next/link'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ArrowRight, ArrowUpRight, MapPin, ShieldCheck } from 'lucide-react'
import { getMarketQuotes } from '@/lib/data'
import { formatTZS } from '@/lib/format'
import { cn } from '@/lib/utils'
import { TrendBadge } from '@/components/shared/status-badge'

const TABS = [
  { id: 'maize', label: 'Maize' },
  { id: 'beans', label: 'Beans' },
  { id: 'tomatoes', label: 'Tomatoes' },
] as const

type TabId = (typeof TABS)[number]['id']

function shortMarketName(name: string) {
  return name.replace(' Central Market', '').replace(' Market', '')
}

type PreviewTooltipProps = {
  active?: boolean
  payload?: { payload?: { fullName: string; price: number; region: string } }[]
}

function PreviewTooltip({ active, payload }: PreviewTooltipProps) {
  const point = payload?.[0]?.payload
  if (!active || !point) return null
  return (
    <div className="rounded-xl border border-white/10 bg-[#0F172A] px-3 py-2 text-xs shadow-xl">
      <p className="font-medium text-white">{point.fullName}</p>
      <p className="mt-0.5 text-slate-400">{point.region} · wholesale</p>
      <p className="mt-1 font-display text-sm font-bold text-white tabular-nums">
        {formatTZS(point.price)}
      </p>
    </div>
  )
}

export function MarketPreview() {
  const [tab, setTab] = React.useState<TabId>('maize')

  const quotes = React.useMemo(() => getMarketQuotes(tab, 'wholesale', 'latest'), [tab])
  const chartData = quotes.slice(0, 7).map((quote) => ({
    name: shortMarketName(quote.market.name),
    fullName: quote.market.name,
    region: quote.regionName,
    price: quote.price,
  }))
  const top = quotes[0]

  return (
    <section id="intelligence" className="scroll-mt-24">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="overflow-hidden rounded-[28px] bg-[#0F172A] text-slate-100 shadow-[0_30px_80px_-40px_rgba(15,23,42,0.7)]">
          <div className="grid gap-8 p-6 sm:p-9 lg:grid-cols-12 lg:gap-10 lg:p-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold tracking-[0.14em] text-emerald-400 uppercase">
                Market intelligence preview
              </p>
              <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-display text-2xl leading-tight font-extrabold tracking-tight text-white text-balance sm:text-3xl">
                    See where your crop pays the most
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
                    Compare the latest wholesale price for the same crop across markets. Switch
                    commodities to see how the picture changes.
                  </p>
                </div>
              </div>

              <div
                role="group"
                aria-label="Choose a commodity"
                className="mt-6 inline-flex rounded-xl bg-white/5 p-1 ring-1 ring-white/10"
              >
                {TABS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={tab === item.id}
                    onClick={() => setTab(item.id)}
                    className={cn(
                      'h-8 rounded-lg px-3.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70',
                      tab === item.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="mt-6 h-[300px] w-full sm:h-[320px]">
                <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 320 }}>
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 0, right: 44, bottom: 0, left: 0 }}
                    barCategoryGap={10}
                  >
                    <CartesianGrid horizontal={false} stroke="rgba(148,163,184,0.14)" />
                    <XAxis
                      type="number"
                      tickFormatter={(value: number) => `${Math.round(value / 1000)}k`}
                      tick={{ fill: '#94A3B8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickCount={5}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={100}
                      tick={{ fill: '#CBD5E1', fontSize: 11.5 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={(props) => <PreviewTooltip {...(props as unknown as PreviewTooltipProps)} />}
                      cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                    />
                    <Bar dataKey="price" radius={[0, 6, 6, 0]} barSize={18} isAnimationActive={false}>
                      {chartData.map((entry, index) => (
                        <Cell
                          key={entry.fullName}
                          fill={index === 0 ? '#22C55E' : '#16A34A'}
                          fillOpacity={index === 0 ? 1 : 0.55}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-3 text-[11.5px] text-slate-500">
                Latest verified wholesale price per unit · sample demo data
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="flex h-full flex-col rounded-2xl bg-white/[0.04] p-5 ring-1 ring-white/10 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-400">
                    {TABS.find((item) => item.id === tab)?.label} · highest paying markets
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                    <ShieldCheck className="size-3.5" aria-hidden="true" />
                    Verified
                  </span>
                </div>

                <ol className="mt-4 flex flex-col gap-2.5">
                  {quotes.slice(0, 4).map((quote, index) => (
                    <li
                      key={quote.market.id}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-xl px-3 py-3',
                        index === 0 ? 'bg-emerald-400/10 ring-1 ring-emerald-400/25' : 'bg-white/[0.03]'
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={cn(
                            'inline-flex size-7 shrink-0 items-center justify-center rounded-lg font-display text-xs font-bold tabular-nums',
                            index === 0
                              ? 'bg-emerald-400 text-emerald-950'
                              : 'bg-white/10 text-slate-300'
                          )}
                        >
                          {index + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-white">
                            {quote.market.name}
                          </p>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-400">
                            <MapPin className="size-3" aria-hidden="true" />
                            {quote.regionName}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="font-display text-sm font-bold text-white tabular-nums">
                          {formatTZS(quote.price)}
                        </span>
                        <TrendBadge value={quote.changePct} />
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="mt-auto pt-5">
                  {top && (
                    <p className="mb-4 text-xs leading-relaxed text-slate-400">
                      Highest price today:{' '}
                      <span className="font-medium text-white">{top.market.name}</span> at{' '}
                      <span className="font-medium text-white tabular-nums">
                        {formatTZS(top.price)}
                      </span>
                      . Net returns depend on your transport costs — compare them before you sell.
                    </p>
                  )}
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Link
                      href={`/farmer/compare?commodity=${tab}`}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                    >
                      Compare markets
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </Link>
                    <Link
                      href="/farmer/market-prices"
                      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 px-4 text-sm font-medium text-slate-200 transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                    >
                      All market prices
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
