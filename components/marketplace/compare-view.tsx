'use client'

import * as React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { TrendBadge } from '@/components/shared/status-badge'
import { formatPct, formatTZS } from '@/lib/format'
import { cn } from '@/lib/utils'

export type CompareRow = {
  id: string
  name: string
  localName: string
  category: string
  unit: string
  unitKg: number
  image: string
  wholesaleAvg: number
  retailAvg: number
  changePct: number
  bestMarketName: string
  bestMarketPrice: number
  listingCount: number
}

const MAX_SELECTION = 3

export function CompareView({ rows, initial }: { rows: CompareRow[]; initial: string[] }) {
  const valid = initial.filter((id) => rows.some((row) => row.id === id)).slice(0, MAX_SELECTION)
  const [selected, setSelected] = React.useState<string[]>(valid.length > 0 ? valid : rows.slice(0, 3).map((row) => row.id))

  function toggle(id: string) {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id)
      if (prev.length >= MAX_SELECTION) return [...prev.slice(1), id]
      return [...prev, id]
    })
  }

  const chosen = rows.filter((row) => selected.includes(row.id))
  const maxPrice = Math.max(1, ...chosen.map((row) => row.wholesaleAvg))
  const maxKgPrice = Math.max(1, ...chosen.map((row) => row.wholesaleAvg / row.unitKg))

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <p className="text-[12.5px] font-medium text-muted-foreground">
          Pick up to {MAX_SELECTION} commodities to compare average wholesale prices, retail spreads and normalised price per kilogram.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {rows.map((row) => {
            const active = selected.includes(row.id)
            return (
              <button
                key={row.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggle(row.id)}
                className={cn(
                  'inline-flex h-9 items-center gap-2 rounded-full border pr-3.5 pl-2 text-[13px] font-medium transition-colors',
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                )}
              >
                <span className="relative size-6 overflow-hidden rounded-full bg-muted">
                  <Image src={row.image} alt="" fill sizes="24px" className="object-cover" />
                </span>
                {row.name}
              </button>
            )
          })}
        </div>
      </div>

      {chosen.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center text-sm text-muted-foreground">
          Select at least one commodity to start comparing.
        </div>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            {chosen.map((row) => (
              <article key={row.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-center gap-3">
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-muted">
                    <Image src={row.image} alt="" fill sizes="48px" className="object-cover" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-[15px] font-bold tracking-tight text-foreground">{row.name}</h2>
                    <p className="truncate text-[12px] text-muted-foreground">
                      {row.localName} · {row.category}
                    </p>
                  </div>
                  <span className="ml-auto">
                    <TrendBadge value={row.changePct} label="7 day change" />
                  </span>
                </div>

                <dl className="mt-4 flex flex-col gap-3 text-[13px]">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-muted-foreground">Wholesale average</dt>
                      <dd className="font-display text-lg font-extrabold text-foreground tabular-nums">{formatTZS(row.wholesaleAvg)}</dd>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.max(4, (row.wholesaleAvg / maxPrice) * 100)}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[11.5px] text-muted-foreground">per {row.unit}</p>
                  </div>
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-muted-foreground">Per kilogram</dt>
                      <dd className="font-semibold text-foreground tabular-nums">
                        {formatTZS(Math.round(row.wholesaleAvg / row.unitKg))}
                      </dd>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-brand-accent"
                        style={{ width: `${Math.max(4, ((row.wholesaleAvg / row.unitKg) / maxKgPrice) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <dt className="text-muted-foreground">Retail average</dt>
                    <dd className="font-semibold text-foreground tabular-nums">{formatTZS(row.retailAvg)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <dt className="text-muted-foreground">Retail margin</dt>
                    <dd className="font-semibold text-foreground tabular-nums">
                      {formatPct(((row.retailAvg - row.wholesaleAvg) / Math.max(1, row.wholesaleAvg)) * 100, 1, false)}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <dt className="text-muted-foreground">Best wholesale market</dt>
                    <dd className="text-right font-medium text-foreground">
                      {row.bestMarketName}
                      <span className="block text-[11.5px] text-muted-foreground tabular-nums">{formatTZS(row.bestMarketPrice)}</span>
                    </dd>
                  </div>
                </dl>

                <Link
                  href={`/buyer/marketplace?commodity=${row.id}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline"
                >
                  {row.listingCount > 0
                    ? `${row.listingCount} listing${row.listingCount === 1 ? '' : 's'} available`
                    : 'No listings yet'}
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <caption className="sr-only">Commodity price comparison</caption>
              <thead className="border-b border-border bg-background text-[11.5px] tracking-wide text-muted-foreground uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Commodity</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Wholesale</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Per kg</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Retail</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">7-day change</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Live listings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {chosen.map((row) => (
                  <tr key={row.id}>
                    <th scope="row" className="px-4 py-3 font-medium text-foreground">{row.name}</th>
                    <td className="px-4 py-3 text-right tabular-nums text-foreground">{formatTZS(row.wholesaleAvg)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-foreground">
                      {formatTZS(Math.round(row.wholesaleAvg / row.unitKg))}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-foreground">{formatTZS(row.retailAvg)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <TrendBadge value={row.changePct} />
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-foreground">{row.listingCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
