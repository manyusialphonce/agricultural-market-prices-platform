'use client'

import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import {
  ChartLine,
  Clock,
  Database,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  SearchX,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import {
  DemoNotice,
  EmptyState,
  PageHeader,
  Pagination,
  StatCard,
} from '@/components/shared/data-display'
import { Panel, PanelHeader, PanelBody } from '@/components/shared/panel'
import { VerificationBadge } from '@/components/shared/status-badge'
import { PriceHistoryChart, type ChartRow } from '@/components/charts/price-history-chart'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  ALL_RECORDS,
  COMMODITIES,
  DATASET_FIRST_DATE,
  DATASET_LAST_DATE,
  HISTORY_DAYS,
  MARKETS,
  PRICE_SOURCES,
  getCommodity,
  getMarket,
  getRegion,
  getSeries,
  isoDateToDayIndex,
  type PriceRecord,
  type PriceType,
  type RecordStatus,
} from '@/lib/data'
import { formatDate, formatNumber, formatPct, formatTime, formatTimeAgo, formatTZS } from '@/lib/format'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 10
const RECENT_DAYS = 14

type AdminRecord = PriceRecord & { isNew?: boolean; edited?: boolean }

type RecordForm = {
  commodityId: string
  marketId: string
  priceType: PriceType
  price: string
  observedDate: string
  source: string
  note: string
}

type FormErrors = Partial<Record<'commodityId' | 'marketId' | 'price' | 'observedDate' | 'source', string>>

function marketsFor(commodityId: string) {
  return MARKETS.filter((market) => market.commodities.includes(commodityId)).sort((a, b) =>
    a.name.localeCompare(b.name)
  )
}

function buildInitialRecords(): AdminRecord[] {
  return ALL_RECORDS.filter((record) => record.dayIndex >= HISTORY_DAYS - RECENT_DAYS).map(
    (record) => ({ ...record })
  )
}

function PriceRecordsContent() {
  const searchParams = useSearchParams()

  const [records, setRecords] = React.useState<AdminRecord[]>(() => buildInitialRecords())
  const [search, setSearch] = React.useState(() => searchParams.get('q') ?? '')
  const [commodityFilter, setCommodityFilter] = React.useState('all')
  const [marketFilter, setMarketFilter] = React.useState('all')
  const [typeFilter, setTypeFilter] = React.useState<'all' | PriceType>('all')
  const [statusFilter, setStatusFilter] = React.useState<'all' | RecordStatus>('all')
  const [page, setPage] = React.useState(1)

  const [formOpen, setFormOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [form, setForm] = React.useState<RecordForm>({
    commodityId: 'maize',
    marketId: 'kariakoo',
    priceType: 'wholesale',
    price: '',
    observedDate: DATASET_LAST_DATE,
    source: PRICE_SOURCES[0],
    note: '',
  })
  const [errors, setErrors] = React.useState<FormErrors>({})
  const [historyRecord, setHistoryRecord] = React.useState<AdminRecord | null>(null)

  const queryQ = searchParams.get('q')
  React.useEffect(() => {
    if (queryQ !== null) setSearch(queryQ)
  }, [queryQ])

  const filtered = React.useMemo(() => {
    const query = search.trim().toLowerCase()
    return records.filter((record) => {
      if (commodityFilter !== 'all' && record.commodityId !== commodityFilter) return false
      if (marketFilter !== 'all' && record.marketId !== marketFilter) return false
      if (typeFilter !== 'all' && record.priceType !== typeFilter) return false
      if (statusFilter !== 'all' && record.status !== statusFilter) return false
      if (query) {
        const commodity = getCommodity(record.commodityId)
        const market = getMarket(record.marketId)
        const haystack = [
          commodity?.name,
          commodity?.localName,
          market?.name,
          market?.district,
          record.source,
          record.note,
          record.id,
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(query)) return false
      }
      return true
    })
  }, [records, search, commodityFilter, marketFilter, typeFilter, statusFilter])

  React.useEffect(() => {
    setPage(1)
  }, [search, commodityFilter, marketFilter, typeFilter, statusFilter])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const verifiedCount = filtered.filter((record) => record.status === 'verified').length
  const pendingCount = filtered.filter((record) => record.status === 'pending').length
  const rejectedCount = filtered.filter((record) => record.status === 'rejected').length

  const activeFilters =
    (search ? 1 : 0) +
    (commodityFilter !== 'all' ? 1 : 0) +
    (marketFilter !== 'all' ? 1 : 0) +
    (typeFilter !== 'all' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0)

  function resetFilters() {
    setSearch('')
    setCommodityFilter('all')
    setMarketFilter('all')
    setTypeFilter('all')
    setStatusFilter('all')
  }

  function openNewDialog() {
    setEditingId(null)
    setForm({
      commodityId: 'maize',
      marketId: 'kariakoo',
      priceType: 'wholesale',
      price: '',
      observedDate: DATASET_LAST_DATE,
      source: PRICE_SOURCES[0],
      note: '',
    })
    setErrors({})
    setFormOpen(true)
  }

  function openEditDialog(record: AdminRecord) {
    setEditingId(record.id)
    setForm({
      commodityId: record.commodityId,
      marketId: record.marketId,
      priceType: record.priceType,
      price: String(record.price),
      observedDate: record.observedAt.slice(0, 10),
      source: record.source,
      note: record.note ?? '',
    })
    setErrors({})
    setFormOpen(true)
  }

  function updateForm<K extends keyof RecordForm>(key: K, value: RecordForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (key in errors) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function handleCommodityChange(commodityId: string) {
    const supported = marketsFor(commodityId)
    setForm((prev) => ({
      ...prev,
      commodityId,
      marketId: supported.some((market) => market.id === prev.marketId)
        ? prev.marketId
        : (supported[0]?.id ?? ''),
    }))
    setErrors((prev) => ({ ...prev, commodityId: undefined }))
  }

  function saveRecord(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: FormErrors = {}
    if (!form.commodityId) next.commodityId = 'Select a commodity.'
    if (!form.marketId) next.marketId = 'Select a market.'
    const price = Number(form.price)
    if (!Number.isFinite(price) || price <= 0) next.price = 'Enter a price greater than zero.'
    if (!form.observedDate) next.observedDate = 'Select the observation date.'
    else if (form.observedDate < DATASET_FIRST_DATE || form.observedDate > DATASET_LAST_DATE)
      next.observedDate = `Choose a date between ${formatDate(DATASET_FIRST_DATE, 'short')} and ${formatDate(DATASET_LAST_DATE, 'short')}.`
    if (!form.source) next.source = 'Select the data source.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    const commodity = getCommodity(form.commodityId)!
    const observedAt = `${form.observedDate}T08:30:00+03:00`
    const dayIndex = isoDateToDayIndex(form.observedDate)

    if (editingId) {
      setRecords((prev) =>
        prev.map((record) =>
          record.id === editingId
            ? {
                ...record,
                commodityId: form.commodityId,
                marketId: form.marketId,
                priceType: form.priceType,
                price: Math.round(price),
                unit: commodity.unit,
                observedAt,
                dayIndex,
                source: form.source,
                note: form.note.trim() || undefined,
                edited: true,
              }
            : record
        )
      )
      toast.success('Price record updated (demo session only)')
    } else {
      const newRecord: AdminRecord = {
        id: `manual-${Date.now()}`,
        commodityId: form.commodityId,
        marketId: form.marketId,
        priceType: form.priceType,
        price: Math.round(price),
        unit: commodity.unit,
        dayIndex,
        observedAt,
        status: 'verified',
        source: form.source,
        note: form.note.trim() || undefined,
        verifiedAt: new Date().toISOString(),
        verifiedBy: 'Grace Mushi',
        isNew: true,
      }
      setRecords((prev) => [newRecord, ...prev])
      toast.success('Price record added (demo session only)')
    }
    setFormOpen(false)
  }

  const formMarkets = marketsFor(form.commodityId)
  const formCommodity = getCommodity(form.commodityId)

  const historyRows = React.useMemo<ChartRow[]>(() => {
    if (!historyRecord) return []
    return getSeries(historyRecord.commodityId, [historyRecord.marketId], historyRecord.priceType, 30, 'daily').map(
      (point) => ({ label: point.label, date: point.date, values: { price: point.value } })
    )
  }, [historyRecord])

  const historyStats = React.useMemo(() => {
    if (!historyRows.length) return null
    const values = historyRows.map((row) => row.values.price)
    const first = values[0]
    const last = values[values.length - 1]
    return {
      first,
      last,
      high: Math.max(...values),
      low: Math.min(...values),
      changePct: first ? ((last - first) / first) * 100 : 0,
    }
  }, [historyRows])

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Prices"
        title="Price Records"
        description="Record new market prices, edit existing observations, and review the latest wholesale and retail records across all markets."
        actions={
          <button
            type="button"
            onClick={openNewDialog}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="size-4" aria-hidden="true" />
            Record new price
          </button>
        }
      />

      <DemoNotice>
        Showing the last {RECENT_DAYS} days of the demo dataset ({formatNumber(records.length)} records).
        Records you add or edit are kept in memory for this session and do not change the dataset
        used by farmer charts.
      </DemoNotice>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Records in view"
          value={formatNumber(filtered.length)}
          hint={`Last ${RECENT_DAYS} days · wholesale & retail`}
          icon={Database}
          tone="brand"
        />
        <StatCard
          label="Verified"
          value={formatNumber(verifiedCount)}
          hint={filtered.length ? `${((verifiedCount / filtered.length) * 100).toFixed(1)}% of matching records` : 'No records'}
          icon={ShieldCheck}
          tone="info"
        />
        <StatCard
          label="Pending review"
          value={formatNumber(pendingCount)}
          hint="Awaiting a verifier decision"
          icon={Clock}
          tone="warning"
          href="/admin/verifications"
        />
        <StatCard
          label="Rejected"
          value={formatNumber(rejectedCount)}
          hint="Flagged as inaccurate or incomplete"
          icon={XCircle}
          tone="neutral"
        />
      </div>

      <Panel>
        <PanelHeader
          icon={Database}
          title="Filter price records"
          description="Find a record by commodity, market, price type, verification status or keyword."
          action={
            activeFilters > 0 ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset filters ({activeFilters})
              </button>
            ) : undefined
          }
        />
        <PanelBody className="grid gap-4 pt-3 md:grid-cols-2 xl:grid-cols-12">
          <div className="flex flex-col gap-1.5 xl:col-span-3">
            <Label htmlFor="records-search" className="text-[12.5px] font-medium text-muted-foreground">
              Search
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                id="records-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Commodity, market, source…"
                className="h-9 pr-3 pl-9 text-sm"
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5 xl:col-span-2">
            <Label htmlFor="records-commodity" className="text-[12.5px] font-medium text-muted-foreground">
              Commodity
            </Label>
            <NativeSelect
              id="records-commodity"
              value={commodityFilter}
              onChange={(event) => setCommodityFilter(event.target.value)}
            >
              <option value="all">All commodities</option>
              {COMMODITIES.map((commodity) => (
                <option key={commodity.id} value={commodity.id}>
                  {commodity.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="flex flex-col gap-1.5 xl:col-span-3">
            <Label htmlFor="records-market" className="text-[12.5px] font-medium text-muted-foreground">
              Market
            </Label>
            <NativeSelect
              id="records-market"
              value={marketFilter}
              onChange={(event) => setMarketFilter(event.target.value)}
            >
              <option value="all">All markets</option>
              {MARKETS.map((market) => (
                <option key={market.id} value={market.id}>
                  {market.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="flex flex-col gap-1.5 xl:col-span-2">
            <Label htmlFor="records-type" className="text-[12.5px] font-medium text-muted-foreground">
              Price type
            </Label>
            <NativeSelect
              id="records-type"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value as typeof typeFilter)}
            >
              <option value="all">Wholesale & retail</option>
              <option value="wholesale">Wholesale</option>
              <option value="retail">Retail</option>
            </NativeSelect>
          </div>
          <div className="flex flex-col gap-1.5 xl:col-span-2">
            <Label htmlFor="records-status" className="text-[12.5px] font-medium text-muted-foreground">
              Status
            </Label>
            <NativeSelect
              id="records-status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
            >
              <option value="all">All statuses</option>
              <option value="verified">Verified</option>
              <option value="pending">Pending review</option>
              <option value="rejected">Rejected</option>
            </NativeSelect>
          </div>
        </PanelBody>

        {filtered.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No price records match your filters"
            description="Try a different commodity, market or status, or reset the filters."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset filters
              </button>
            }
          />
        ) : (
          <>
            <div className="mt-4 overflow-x-auto border-t border-border">
              <table className="w-full min-w-[1040px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    {['Commodity', 'Market', 'Type', 'Price (TZS)', 'Observed', 'Source', 'Status'].map((heading, index) => (
                      <th
                        key={heading}
                        scope="col"
                        className={cn(
                          'py-2.5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase',
                          index === 0 ? 'pr-3 pl-5' : 'px-3',
                          index === 3 && 'text-right'
                        )}
                      >
                        {heading}
                      </th>
                    ))}
                    <th scope="col" className="py-2.5 pr-5 pl-3 text-right text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paged.map((record) => {
                    const commodity = getCommodity(record.commodityId)
                    const market = getMarket(record.marketId)
                    const region = market ? getRegion(market.regionId) : undefined
                    return (
                      <tr key={record.id} className="transition-colors hover:bg-muted/40">
                        <td className="py-3 pr-3 pl-5">
                          <p className="flex items-center gap-2 text-[13px] font-semibold whitespace-nowrap text-foreground">
                            {commodity?.name ?? record.commodityId}
                            {record.isNew && (
                              <span className="rounded-full bg-info-soft px-1.5 py-0.5 text-[10.5px] font-semibold text-info">
                                New
                              </span>
                            )}
                            {record.edited && (
                              <span className="rounded-full bg-warning-soft px-1.5 py-0.5 text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
                                Edited
                              </span>
                            )}
                          </p>
                          <p className="text-[11.5px] text-muted-foreground">per {record.unit}</p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="text-[13px] font-medium whitespace-nowrap text-foreground">
                            {market?.name ?? record.marketId}
                          </p>
                          <p className="text-[11.5px] text-muted-foreground">{region?.name}</p>
                        </td>
                        <td className="px-3 py-3 text-[13px] text-muted-foreground capitalize">
                          {record.priceType}
                        </td>
                        <td className="px-3 py-3 text-right text-[13px] font-semibold text-foreground tabular-nums">
                          {formatTZS(record.price)}
                        </td>
                        <td className="px-3 py-3">
                          <p className="text-[13px] whitespace-nowrap text-foreground">
                            {formatDate(record.observedAt)}
                          </p>
                          <p className="text-[11.5px] text-muted-foreground">
                            {formatTime(record.observedAt)} EAT · {formatTimeAgo(record.observedAt)}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-[12.5px] whitespace-nowrap text-muted-foreground">
                          {record.source}
                        </td>
                        <td className="px-3 py-3">
                          <VerificationBadge status={record.status} />
                        </td>
                        <td className="py-3 pr-5 pl-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setHistoryRecord(record)}
                              aria-label={`View price history for ${commodity?.name} at ${market?.name}`}
                              title="View price history"
                              className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            >
                              <ChartLine className="size-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditDialog(record)}
                              aria-label={`Edit price record for ${commodity?.name} at ${market?.name}`}
                              title="Edit record"
                              className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            >
                              <Pencil className="size-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="border-t border-border px-5 py-3.5">
              <Pagination
                page={safePage}
                pageCount={pageCount}
                onPageChange={setPage}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
              />
            </div>
          </>
        )}
      </Panel>

      {/* Add / edit record dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold">
              {editingId ? 'Edit price record' : 'Record a new price'}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? 'Adjust the recorded price, date, source or notes. Changes stay in this browser session.'
                : 'Add a market price observation to the demo dataset for this session.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={saveRecord} noValidate className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="record-commodity" className="text-[13px]">
                  Commodity
                </Label>
                <NativeSelect
                  id="record-commodity"
                  value={form.commodityId}
                  onChange={(event) => handleCommodityChange(event.target.value)}
                  aria-invalid={Boolean(errors.commodityId) || undefined}
                >
                  {COMMODITIES.map((commodity) => (
                    <option key={commodity.id} value={commodity.id}>
                      {commodity.name} ({commodity.localName})
                    </option>
                  ))}
                </NativeSelect>
                {errors.commodityId && <p role="alert" className="text-xs text-destructive">{errors.commodityId}</p>}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="record-market" className="text-[13px]">
                  Market
                </Label>
                <NativeSelect
                  id="record-market"
                  value={form.marketId}
                  onChange={(event) => updateForm('marketId', event.target.value)}
                  aria-invalid={Boolean(errors.marketId) || undefined}
                >
                  {formMarkets.map((market) => (
                    <option key={market.id} value={market.id}>
                      {market.name} — {getRegion(market.regionId)?.name}
                    </option>
                  ))}
                </NativeSelect>
                {errors.marketId && <p role="alert" className="text-xs text-destructive">{errors.marketId}</p>}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="record-type" className="text-[13px]">
                  Price type
                </Label>
                <NativeSelect
                  id="record-type"
                  value={form.priceType}
                  onChange={(event) => updateForm('priceType', event.target.value as PriceType)}
                >
                  <option value="wholesale">Wholesale</option>
                  <option value="retail">Retail</option>
                </NativeSelect>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-foreground">Measurement unit</span>
                <div className="flex h-9 items-center rounded-lg border border-dashed border-border bg-muted/40 px-3 text-sm text-foreground">
                  {formCommodity?.unit}
                  <span className="ml-2 text-xs text-muted-foreground">(from commodity)</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="record-price" className="text-[13px]">
                Price per {formCommodity?.unit} (TZS)
              </Label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                  TZS
                </span>
                <Input
                  id="record-price"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={100}
                  value={form.price}
                  onChange={(event) => updateForm('price', event.target.value)}
                  placeholder="e.g. 68000"
                  aria-invalid={Boolean(errors.price) || undefined}
                  className="h-9 pl-11 text-sm tabular-nums"
                />
              </div>
              {errors.price && <p role="alert" className="text-xs text-destructive">{errors.price}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="record-date" className="text-[13px]">
                  Observation date
                </Label>
                <Input
                  id="record-date"
                  type="date"
                  min={DATASET_FIRST_DATE}
                  max={DATASET_LAST_DATE}
                  value={form.observedDate}
                  onChange={(event) => updateForm('observedDate', event.target.value)}
                  aria-invalid={Boolean(errors.observedDate) || undefined}
                  className="h-9 text-sm"
                />
                {errors.observedDate && <p role="alert" className="text-xs text-destructive">{errors.observedDate}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="record-source" className="text-[13px]">
                  Data source
                </Label>
                <NativeSelect
                  id="record-source"
                  value={form.source}
                  onChange={(event) => updateForm('source', event.target.value)}
                  aria-invalid={Boolean(errors.source) || undefined}
                >
                  {PRICE_SOURCES.map((source) => (
                    <option key={source} value={source}>
                      {source}
                    </option>
                  ))}
                </NativeSelect>
                {errors.source && <p role="alert" className="text-xs text-destructive">{errors.source}</p>}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="record-note" className="text-[13px]">
                Notes <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Textarea
                id="record-note"
                rows={2}
                value={form.note}
                onChange={(event) => updateForm('note', event.target.value)}
                placeholder="e.g. Low supply after heavy rain; price expected to rise."
                className="text-sm"
              />
            </div>

            <div className="mt-1 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
                className="h-9 rounded-xl px-3.5 text-[13px]"
              >
                Cancel
              </Button>
              <Button type="submit" className="h-9 rounded-xl px-4 text-[13px]">
                {editingId ? 'Save changes' : 'Record price'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Price history dialog */}
      <Dialog open={Boolean(historyRecord)} onOpenChange={(open) => !open && setHistoryRecord(null)}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-2xl">
          {historyRecord && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-lg font-bold">
                  {getCommodity(historyRecord.commodityId)?.name} price history
                </DialogTitle>
                <DialogDescription>
                  {getMarket(historyRecord.marketId)?.name} · {historyRecord.priceType} · per{' '}
                  {historyRecord.unit} · last 30 days of demo data
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground">
                <span>
                  Selected record:{' '}
                  <span className="font-semibold text-foreground tabular-nums">
                    {formatTZS(historyRecord.price)}
                  </span>{' '}
                  on {formatDate(historyRecord.observedAt)}
                </span>
                <span aria-hidden="true">·</span>
                <VerificationBadge status={historyRecord.status} />
                <span aria-hidden="true">·</span>
                <span>{historyRecord.source}</span>
              </div>

              <PriceHistoryChart
                rows={historyRows}
                series={[
                  {
                    id: 'price',
                    name: `${getCommodity(historyRecord.commodityId)?.name} · ${getMarket(historyRecord.marketId)?.name}`,
                    color: 'var(--chart-1)',
                  },
                ]}
                area
                height={240}
                ariaLabel="Price history for the selected market and commodity"
              />

              {historyStats && (
                <dl className="grid grid-cols-2 gap-3 border-t border-border pt-4 sm:grid-cols-4">
                  <div>
                    <dt className="text-[11.5px] text-muted-foreground">Latest (30 days)</dt>
                    <dd className="mt-1 text-[13.5px] font-semibold text-foreground tabular-nums">
                      {formatTZS(historyStats.last)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] text-muted-foreground">30-day change</dt>
                    <dd className="mt-1 text-[13.5px] font-semibold text-foreground tabular-nums">
                      {formatPct(historyStats.changePct)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] text-muted-foreground">30-day high</dt>
                    <dd className="mt-1 text-[13.5px] font-semibold text-foreground tabular-nums">
                      {formatTZS(historyStats.high)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] text-muted-foreground">30-day low</dt>
                    <dd className="mt-1 text-[13.5px] font-semibold text-foreground tabular-nums">
                      {formatTZS(historyStats.low)}
                    </dd>
                  </div>
                </dl>
              )}

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setHistoryRecord(null)}
                  className="h-9 rounded-xl px-3.5 text-[13px]"
                >
                  Close
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function AdminPricesPage() {
  return (
    <React.Suspense fallback={null}>
      <PriceRecordsContent />
    </React.Suspense>
  )
}
