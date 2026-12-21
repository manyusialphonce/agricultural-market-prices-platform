'use client'

import * as React from 'react'
import { toast } from 'sonner'
import {
  Activity,
  Check,
  Download,
  FileBarChart2,
  FileSpreadsheet,
  FileText,
  Loader2,
  MapPin,
  Printer,
  ShieldCheck,
  Store,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { PageHeader, Segmented } from '@/components/shared/data-display'
import { Panel, PanelHeader, PanelBody, PanelFooter } from '@/components/shared/panel'
import { Badge } from '@/components/shared/status-badge'
import { PriceHistoryChart, type ChartRow } from '@/components/charts/price-history-chart'
import { ComparisonBarChart } from '@/components/charts/comparison-bar-chart'
import {
  ALL_RECORDS,
  COMMODITIES,
  DEMO_NOW,
  FARMERS,
  HISTORY_DAYS,
  MARKETS,
  getCollectionActivity,
  getCommodity,
  getCommoditySummary,
  getMarketCoverage,
  getMarketQuotes,
  getRegion,
  getSeries,
} from '@/lib/data'
import { formatDate, formatNumber, formatPct, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

type ReportId = 'prices' | 'coverage' | 'trends' | 'farmers' | 'activity' | 'verification'

type ReportDefinition = {
  id: ReportId
  title: string
  shortTitle: string
  description: string
  icon: LucideIcon
}

const REPORTS: ReportDefinition[] = [
  {
    id: 'prices',
    title: 'Agricultural price report',
    shortTitle: 'Price report',
    description: 'Latest wholesale and retail price for every commodity in every market it trades in.',
    icon: Store,
  },
  {
    id: 'coverage',
    title: 'Market network report',
    shortTitle: 'Market network',
    description: 'Markets, commodities and weekly traded volume by region.',
    icon: MapPin,
  },
  {
    id: 'trends',
    title: 'Commodity trends report',
    shortTitle: 'Commodity trends',
    description: 'Average prices with 7-day and 30-day movements and 30-day price ranges.',
    icon: TrendingUp,
  },
  {
    id: 'farmers',
    title: 'Farmer statistics report',
    shortTitle: 'Farmer statistics',
    description: 'Registered farmers by region, account status, contributors and top crop.',
    icon: Users,
  },
  {
    id: 'activity',
    title: 'Price update activity report',
    shortTitle: 'Price activity',
    description: 'Daily price submissions and reviewed records over the selected period.',
    icon: Activity,
  },
  {
    id: 'verification',
    title: 'Price review report',
    shortTitle: 'Review summary',
    description: 'Review outcomes by data source, including pending and rejected records.',
    icon: ShieldCheck,
  },
]

const RANGE_OPTIONS = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
]

type ReportData = {
  columns: string[]
  rows: (string | number)[][]
  summary: { label: string; value: string }[]
  note?: string
}

function downloadCsv(filename: string, columns: string[], rows: (string | number)[][]) {
  const escapeCell = (value: string | number) => {
    const text = String(value)
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  const csv = [columns, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n')
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function buildReport(reportId: ReportId, days: number): ReportData {
  if (reportId === 'prices') {
    const rows: (string | number)[][] = []
    for (const commodity of COMMODITIES) {
      const wholesale = getMarketQuotes(commodity.id, 'wholesale', 'latest')
      const retail = new Map(
        getMarketQuotes(commodity.id, 'retail', 'latest').map((quote) => [quote.market.id, quote])
      )
      for (const quote of wholesale) {
        rows.push([
          commodity.name,
          quote.market.name,
          quote.regionName,
          quote.price,
          retail.get(quote.market.id)?.price ?? '',
          commodity.unit,
          formatDate(quote.observedAt),
        ])
      }
    }
    return {
      columns: [
        'Commodity',
        'Market',
        'Region',
        'Wholesale (TZS)',
        'Retail (TZS)',
        'Unit',
        'Latest observation',
      ],
      rows,
      summary: [
        { label: 'Commodities', value: String(COMMODITIES.length) },
        { label: 'Markets', value: String(MARKETS.length) },
        { label: 'Price points', value: formatNumber(rows.length) },
        { label: 'Snapshot date', value: formatDate(DEMO_NOW) },
      ],
      note: 'Snapshot report — the date range selector does not change this report.',
    }
  }

  if (reportId === 'coverage') {
    const coverage = getMarketCoverage()
    const rows = coverage.map((row) => [
      row.region.name,
      row.marketCount,
      row.commodityCount,
      row.volume,
      MARKETS.filter((market) => market.regionId === row.region.id)
        .map((market) => market.name)
        .join('; '),
    ])
    const totalVolume = coverage.reduce((sum, row) => sum + row.volume, 0)
    return {
      columns: ['Region', 'Markets', 'Commodities', 'Weekly volume (tonnes)', 'Markets covered'],
      rows,
      summary: [
        { label: 'Regions with markets', value: String(coverage.length) },
        { label: 'Total markets', value: String(MARKETS.length) },
        { label: 'Weekly volume', value: `${formatNumber(totalVolume)} t` },
        { label: 'Avg markets / region', value: (MARKETS.length / Math.max(1, coverage.length)).toFixed(1) },
      ],
      note: 'Snapshot report — the date range selector does not change this report.',
    }
  }

  if (reportId === 'trends') {
    const rows = COMMODITIES.map((commodity) => {
      const summary = getCommoditySummary(commodity.id, 'wholesale')!
      const points = getSeries(commodity.id, null, 'wholesale', 30, 'daily')
      const first = points[0]?.value ?? 0
      const last = points[points.length - 1]?.value ?? 0
      const change30 = first ? ((last - first) / first) * 100 : 0
      const values = points.map((point) => point.value)
      return [
        commodity.name,
        summary.avg,
        formatPct(summary.changePct),
        formatPct(change30),
        Math.min(...values),
        Math.max(...values),
        commodity.unit,
      ]
    })
    return {
      columns: [
        'Commodity',
        'Avg wholesale price (TZS)',
        '7-day change',
        '30-day change',
        '30-day low (TZS)',
        '30-day high (TZS)',
        'Unit',
      ],
      rows,
      summary: [
        { label: 'Commodities tracked', value: String(COMMODITIES.length) },
        {
          label: 'Rising over 7 days',
          value: String(
            COMMODITIES.filter((commodity) => (getCommoditySummary(commodity.id)?.changePct ?? 0) > 0)
              .length
          ),
        },
        {
          label: 'Falling over 7 days',
          value: String(
            COMMODITIES.filter((commodity) => (getCommoditySummary(commodity.id)?.changePct ?? 0) < 0)
              .length
          ),
        },
        { label: 'Prices in', value: 'TZS per selling unit' },
      ],
      note: 'Snapshot report using the latest 30 days of recorded prices.',
    }
  }

  if (reportId === 'farmers') {
    const byRegion = new Map<string, typeof FARMERS>()
    for (const farmer of FARMERS) {
      const list = byRegion.get(farmer.regionId) ?? []
      list.push(farmer)
      byRegion.set(farmer.regionId, list)
    }
    const rows = Array.from(byRegion.entries()).map(([regionId, farmers]) => {
      const cropCounts = new Map<string, number>()
      for (const farmer of farmers) {
        for (const cropId of farmer.commodityIds) {
          cropCounts.set(cropId, (cropCounts.get(cropId) ?? 0) + 1)
        }
      }
      const topCrop = Array.from(cropCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0]
      return [
        getRegion(regionId)?.name ?? regionId,
        farmers.length,
        farmers.filter((farmer) => farmer.status === 'active').length,
        farmers.filter((farmer) => farmer.status === 'suspended').length,
        farmers.filter((farmer) => farmer.role === 'Contributor').length,
        topCrop ? (getCommodity(topCrop)?.name ?? topCrop) : '—',
      ]
    })
    const contributors = FARMERS.filter((farmer) => farmer.role === 'Contributor').length
    return {
      columns: [
        'Region',
        'Registered farmers',
        'Active',
        'Suspended',
        'Contributors',
        'Most common crop',
      ],
      rows,
      summary: [
        { label: 'Registered farmers', value: String(FARMERS.length) },
        {
          label: 'Active accounts',
          value: String(FARMERS.filter((farmer) => farmer.status === 'active').length),
        },
        { label: 'Price contributors', value: String(contributors) },
        { label: 'Regions represented', value: String(byRegion.size) },
      ],
      note: 'Snapshot report — the date range selector does not change this report.',
    }
  }

  if (reportId === 'activity') {
    const activity = getCollectionActivity(days)
    const rows = activity.map((point) => {
      const pending = point.submitted - point.verified
      return [
        point.date,
        point.submitted,
        point.verified,
        pending,
        `${((point.verified / Math.max(1, point.submitted)) * 100).toFixed(1)}%`,
      ]
    })
    const submitted = activity.reduce((sum, point) => sum + point.submitted, 0)
    const verified = activity.reduce((sum, point) => sum + point.verified, 0)
    return {
      columns: ['Date', 'Submitted', 'Reviewed', 'Pending', 'Review rate'],
      rows,
      summary: [
        { label: 'Price points submitted', value: formatNumber(submitted) },
        { label: 'Reviewed', value: formatNumber(verified) },
        { label: 'Average per day', value: formatNumber(Math.round(submitted / Math.max(1, days))) },
        { label: 'Review rate', value: `${((verified / Math.max(1, submitted)) * 100).toFixed(1)}%` },
      ],
      note: 'Collection activity for the selected period.',
    }
  }

  // verification
  const since = HISTORY_DAYS - days
  const groups = new Map<string, { total: number; verified: number; pending: number; rejected: number }>()
  for (const record of ALL_RECORDS) {
    if (record.dayIndex < since) continue
    const entry = groups.get(record.source) ?? { total: 0, verified: 0, pending: 0, rejected: 0 }
    entry.total++
    entry[record.status]++
    groups.set(record.source, entry)
  }
  const rows = Array.from(groups.entries())
    .sort((a, b) => b[1].total - a[1].total)
    .map(([source, entry]) => [
      source,
      entry.total,
      entry.verified,
      entry.pending,
      entry.rejected,
      `${((entry.verified / Math.max(1, entry.total)) * 100).toFixed(1)}%`,
    ])
  const totals = Array.from(groups.values()).reduce(
    (acc, entry) => ({
      total: acc.total + entry.total,
      verified: acc.verified + entry.verified,
      pending: acc.pending + entry.pending,
      rejected: acc.rejected + entry.rejected,
    }),
    { total: 0, verified: 0, pending: 0, rejected: 0 }
  )
  return {
    columns: ['Data source', 'Total records', 'Reviewed', 'Pending', 'Rejected', 'Review rate'],
    rows,
    summary: [
      { label: 'Records in period', value: formatNumber(totals.total) },
      { label: 'Reviewed', value: formatNumber(totals.verified) },
      { label: 'Pending review', value: formatNumber(totals.pending) },
      {
        label: 'Review rate',
        value: `${((totals.verified / Math.max(1, totals.total)) * 100).toFixed(1)}%`,
      },
    ],
  }
}

export default function AdminReportsPage() {
  const [reportId, setReportId] = React.useState<ReportId>('prices')
  const [range, setRange] = React.useState('30')
  const [generating, setGenerating] = React.useState(false)
  const [generatedAt, setGeneratedAt] = React.useState<string>(DEMO_NOW.toISOString())

  const days = Number(range)
  const definition = REPORTS.find((report) => report.id === reportId)!
  const report = React.useMemo(() => buildReport(reportId, days), [reportId, days])

  const activityChartRows = React.useMemo<ChartRow[]>(() => {
    if (reportId !== 'activity') return []
    return getCollectionActivity(days).map((point) => ({
      label: point.label,
      date: point.date,
      values: { submitted: point.submitted, verified: point.verified },
    }))
  }, [reportId, days])

  const coverageChartData = React.useMemo(() => {
    if (reportId !== 'coverage') return []
    return getMarketCoverage()
      .slice(0, 6)
      .map((row, index) => ({
        label: row.region.name,
        value: row.volume,
        highlighted: index === 0,
        sublabel: `${row.marketCount} markets · ${row.commodityCount} commodities`,
      }))
  }, [reportId])

  function handleGenerate() {
    setGenerating(true)
    window.setTimeout(() => {
      setGenerating(false)
      setGeneratedAt(new Date().toISOString())
      toast.success(`${definition.title} generated`)
    }, 550)
  }

  function handleExportCsv() {
    const filename = `shambapulse-${reportId}-report-${range}d.csv`
    downloadCsv(filename, report.columns, report.rows)
    toast.success(`${filename} downloaded`)
  }

  function handleExportPdf() {
    toast('Opening the print dialog — choose “Save as PDF” to export the report')
    window.setTimeout(() => window.print(), 250)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Analytics"
        title="Reports & Analytics"
        description="Build price, market network, commodity trend, farmer and review reports from the platform registers, then export them as CSV or PDF."
        actions={
          <>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
            >
              <Download className="size-4" aria-hidden="true" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-70"
            >
              {generating ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <FileBarChart2 className="size-4" aria-hidden="true" />
              )}
              {generating ? 'Generating…' : 'Generate report'}
            </button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Builder */}
        <div className="flex min-w-0 flex-col gap-4 xl:col-span-4">
          <Panel>
            <PanelHeader
              icon={FileBarChart2}
              title="Choose a report"
              description="Select the report you want to build and export."
            />
            <PanelBody className="flex flex-col gap-2 pt-3">
              {REPORTS.map((item) => {
                const selected = item.id === reportId
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setReportId(item.id)}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40',
                      selected
                        ? 'border-primary/40 bg-brand-soft'
                        : 'border-border bg-background hover:bg-muted/50'
                    )}
                  >
                    <span
                      className={cn(
                        'mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg',
                        selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                      )}
                    >
                      <item.icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-semibold text-foreground">
                        {item.shortTitle}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </span>
                    </span>
                    {selected && <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />}
                  </button>
                )
              })}
            </PanelBody>
          </Panel>

          <Panel className="no-print">
            <PanelHeader
              icon={FileSpreadsheet}
              title="Report settings & export"
              description="Choose the reporting period and export format."
            />
            <PanelBody className="flex flex-col gap-4 pt-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-[12.5px] font-medium text-muted-foreground">Reporting period</span>
                <Segmented
                  options={RANGE_OPTIONS}
                  value={range}
                  onChange={setRange}
                  ariaLabel="Select reporting period"
                  className="w-fit"
                  size="sm"
                />
                <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                  Applies to price activity and price review reports. Other reports show the latest
                  snapshot.
                </p>
              </div>

              <div className="flex flex-col gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={generating}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-70"
                >
                  {generating ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileText className="size-4" aria-hidden="true" />
                  )}
                  {generating ? 'Generating report…' : 'Generate report'}
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
                  >
                    <Download className="size-4" aria-hidden="true" />
                    Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={handleExportPdf}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
                  >
                    <Printer className="size-4" aria-hidden="true" />
                    Export PDF
                  </button>
                </div>
                <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                  CSV includes all {formatNumber(report.rows.length)} rows for the selected report.
                  PDF export uses your browser&apos;s print dialog — choose “Save as PDF”.
                </p>
              </div>
            </PanelBody>
          </Panel>
        </div>

        {/* Preview */}
        <div className="min-w-0 xl:col-span-8">
          <Panel>
            <PanelHeader
              icon={definition.icon}
              title={definition.title}
              description={definition.description}
              action={
                <Badge tone="neutral">
                  {reportId === 'activity' || reportId === 'verification'
                    ? `Last ${days} days`
                    : 'Latest snapshot'}
                </Badge>
              }
            />
            <PanelBody className="flex flex-col gap-5 pt-3">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-xl border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
                <span>
                  Period:{' '}
                  <span className="font-medium text-foreground">
                    {reportId === 'activity' || reportId === 'verification'
                      ? `Last ${days} days`
                      : 'Latest snapshot'}
                  </span>
                </span>
                <span>
                  Rows: <span className="font-medium text-foreground tabular-nums">{formatNumber(report.rows.length)}</span>
                </span>
                <span>
                  Generated:{' '}
                  <span className="font-medium text-foreground">
                    {formatDate(generatedAt)} · {formatTime(generatedAt)} EAT
                  </span>
                </span>
                <span className="ml-auto inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
                  ShambaPulse price register
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {report.summary.map((item) => (
                  <div key={item.label} className="rounded-xl border border-border bg-background px-4 py-3.5">
                    <dt className="text-[11.5px] font-medium text-muted-foreground">{item.label}</dt>
                    <dd className="mt-1.5 font-display text-[19px] leading-tight font-extrabold tracking-tight text-foreground tabular-nums">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>

              {reportId === 'activity' && (
                <div className="rounded-xl border border-border p-4">
                  <p className="mb-3 text-[13px] font-semibold text-foreground">
                    Price collection activity — last {days} days
                  </p>
                  <PriceHistoryChart
                    rows={activityChartRows}
                    series={[
                      { id: 'submitted', name: 'Submitted', color: 'var(--chart-2)' },
                      { id: 'verified', name: 'Reviewed', color: 'var(--chart-1)' },
                    ]}
                    height={230}
                    area
                    valueFormatter={(value) => `${formatNumber(value)} records`}
                    yTickFormatter={(value) => formatNumber(value)}
                    ariaLabel="Price collection activity"
                  />
                </div>
              )}

              {reportId === 'coverage' && (
                <div className="rounded-xl border border-border p-4">
                  <p className="mb-3 text-[13px] font-semibold text-foreground">
                    Weekly traded volume by region (tonnes)
                  </p>
                  <ComparisonBarChart
                    data={coverageChartData}
                    yWidth={104}
                    valueFormatter={(value) => `${formatNumber(value)} t`}
                  />
                </div>
              )}

              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[13px] font-semibold text-foreground">Report preview</p>
                  <p className="text-xs text-muted-foreground">
                    Showing first {Math.min(10, report.rows.length)} of {formatNumber(report.rows.length)} rows
                  </p>
                </div>
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table className="w-full min-w-[860px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        {report.columns.map((column) => (
                          <th
                            key={column}
                            scope="col"
                            className="px-3.5 py-2.5 text-[11px] font-semibold tracking-wide whitespace-nowrap text-muted-foreground uppercase"
                          >
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {report.rows.slice(0, 10).map((row, rowIndex) => (
                        <tr key={rowIndex} className="transition-colors hover:bg-muted/40">
                          {row.map((cell, cellIndex) => (
                            <td
                              key={cellIndex}
                              className={cn(
                                'px-3.5 py-2.5 align-top text-[12.5px] text-foreground',
                                typeof cell === 'number' ? 'text-right tabular-nums' : 'text-left',
                                cellIndex === 0 && 'font-medium'
                              )}
                            >
                              {typeof cell === 'number'
                                ? cell >= 1000
                                  ? formatNumber(cell)
                                  : cell
                                : cell || '—'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {report.rows.length > 10 && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Export the report to see all {formatNumber(report.rows.length)} rows.
                  </p>
                )}
              </div>
            </PanelBody>
            <PanelFooter>
              <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                {report.note ? `${report.note} ` : ''}
                Figures are drawn from records in the ShambaPulse price register and are not official
                market statistics.
              </p>
            </PanelFooter>
          </Panel>
        </div>
      </div>
    </div>
  )
}
