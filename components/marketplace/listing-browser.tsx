'use client'

import * as React from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { ListingCard } from '@/components/marketplace/listing-card'
import { Badge } from '@/components/shared/status-badge'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { formatNumber } from '@/lib/format'
import type { ListingSummary } from '@/lib/marketplace'

type SortKey = 'newest' | 'price-asc' | 'price-desc' | 'quantity'

const PAGE_SIZE = 9

export function ListingBrowser({
  listings,
  initialQuery = '',
  initialCommodity = '',
}: {
  listings: ListingSummary[]
  initialQuery?: string
  initialCommodity?: string
}) {
  const [query, setQuery] = React.useState(initialQuery)
  const [commodity, setCommodity] = React.useState(initialCommodity)
  const [region, setRegion] = React.useState('')
  const [priceBand, setPriceBand] = React.useState('')
  const [sort, setSort] = React.useState<SortKey>('newest')
  const [visible, setVisible] = React.useState(PAGE_SIZE)

  const commodities = React.useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>()
    for (const item of listings) {
      const entry = map.get(item.commodityId) ?? { id: item.commodityId, name: item.commodityName, count: 0 }
      entry.count += 1
      map.set(item.commodityId, entry)
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count)
  }, [listings])

  const regions = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const item of listings) map.set(item.regionId, item.regionName)
    return Array.from(map.entries()).map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))
  }, [listings])

  const priceCeiling = React.useMemo(
    () => Math.max(1, ...listings.map((item) => item.pricePerUnit)),
    [listings]
  )

  const bands = React.useMemo(() => {
    const third = priceCeiling / 3
    return [
      { id: 'low', label: `Under TZS ${formatNumber(Math.round(third))}`, min: 0, max: third },
      { id: 'mid', label: `TZS ${formatNumber(Math.round(third))} – ${formatNumber(Math.round((third * 2)))}`, min: third, max: third * 2 },
      { id: 'high', label: `Above TZS ${formatNumber(Math.round(third * 2))}`, min: third * 2, max: Number.POSITIVE_INFINITY },
    ]
  }, [priceCeiling])

  const filtered = React.useMemo(() => {
    const needle = query.trim().toLowerCase()
    const band = bands.find((item) => item.id === priceBand)
    const rows = listings.filter((item) => {
      if (commodity && item.commodityId !== commodity) return false
      if (region && item.regionId !== region) return false
      if (band && (item.pricePerUnit < band.min || item.pricePerUnit >= band.max)) return false
      if (needle) {
        const haystack = `${item.title} ${item.description} ${item.farmerName} ${item.commodityName} ${item.district} ${item.regionName}`.toLowerCase()
        if (!haystack.includes(needle)) return false
      }
      return true
    })
    return rows.sort((a, b) => {
      if (sort === 'price-asc') return a.pricePerUnit - b.pricePerUnit
      if (sort === 'price-desc') return b.pricePerUnit - a.pricePerUnit
      if (sort === 'quantity') return b.quantity - a.quantity
      return a.createdAt < b.createdAt ? 1 : -1
    })
  }, [listings, query, commodity, region, priceBand, sort, bands])

  React.useEffect(() => {
    setVisible(PAGE_SIZE)
  }, [query, commodity, region, priceBand, sort])

  const activeFilters = [commodity, region, priceBand].filter(Boolean).length + (query.trim() ? 1 : 0)

  function clearFilters() {
    setQuery('')
    setCommodity('')
    setRegion('')
    setPriceBand('')
    setSort('newest')
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <label htmlFor="marketplace-search" className="sr-only">
              Search produce listings
            </label>
            <Input
              id="marketplace-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search produce, farmer, district…"
              className="h-10 pl-9 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:w-[520px]">
            <label className="sr-only" htmlFor="marketplace-region">
              Region
            </label>
            <NativeSelect
              id="marketplace-region"
              value={region}
              onChange={(event) => setRegion(event.target.value)}
              className="h-10"
            >
              <option value="">All regions</option>
              {regions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </NativeSelect>
            <label className="sr-only" htmlFor="marketplace-price">
              Price range
            </label>
            <NativeSelect
              id="marketplace-price"
              value={priceBand}
              onChange={(event) => setPriceBand(event.target.value)}
              className="h-10"
            >
              <option value="">Any price</option>
              {bands.map((band) => (
                <option key={band.id} value={band.id}>
                  {band.label}
                </option>
              ))}
            </NativeSelect>
            <label className="sr-only" htmlFor="marketplace-sort">
              Sort listings
            </label>
            <NativeSelect
              id="marketplace-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              className="col-span-2 h-10 sm:col-span-1"
            >
              <option value="newest">Newest first</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="quantity">Largest volume</option>
            </NativeSelect>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <SlidersHorizontal className="size-3.5" aria-hidden="true" />
            Commodity
          </span>
          <button
            type="button"
            aria-pressed={commodity === ''}
            onClick={() => setCommodity('')}
            className={`h-8 rounded-full border px-3 text-[12.5px] font-medium transition-colors ${
              commodity === ''
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-background text-muted-foreground hover:text-foreground'
            }`}
          >
            All
          </button>
          {commodities.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={commodity === item.id}
              onClick={() => setCommodity(commodity === item.id ? '' : item.id)}
              className={`h-8 rounded-full border px-3 text-[12.5px] font-medium transition-colors ${
                commodity === item.id
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground'
              }`}
            >
              {item.name}
              <span className="ml-1 tabular-nums opacity-70">{item.count}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted-foreground" role="status">
          Showing <span className="font-semibold text-foreground">{formatNumber(Math.min(visible, filtered.length))}</span> of{' '}
          <span className="font-semibold text-foreground">{formatNumber(filtered.length)}</span> available listings
        </p>
        {activeFilters > 0 && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-medium text-primary transition-colors hover:bg-muted"
          >
            <X className="size-3.5" aria-hidden="true" />
            Clear filters ({activeFilters})
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <p className="font-display text-lg font-bold tracking-tight text-foreground">No listings match those filters</p>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
            Try a different commodity or widen your price range. New produce is added as farmers list their harvest.
          </p>
          {activeFilters > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 inline-flex h-9 items-center rounded-xl border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              Reset all filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.slice(0, visible).map((item) => (
              <ListingCard key={item.id} listing={item} href={`/buyer/marketplace/${item.id}`} />
            ))}
          </div>
          {visible < filtered.length && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setVisible((count) => count + PAGE_SIZE)}
                className="inline-flex h-10 items-center rounded-xl border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                Show more listings ({formatNumber(filtered.length - visible)} remaining)
              </button>
            </div>
          )}
          <div className="flex items-center justify-center gap-2 pt-1">
            <Badge tone="neutral">Prices recorded in TZS</Badge>
            <Badge tone="neutral">Listings reviewed by ShambaPulse</Badge>
          </div>
        </>
      )}
    </div>
  )
}
