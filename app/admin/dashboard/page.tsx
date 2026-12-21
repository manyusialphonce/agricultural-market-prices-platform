'use client'

import * as React from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowRight,
  BellRing,
  ChartLine,
  ClipboardCheck,
  Clock,
  Database,
  MapPin,
  Package,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-react'
import { DemoNotice, EmptyState, PageHeader, StatCard } from '@/components/shared/data-display'
import { Panel, PanelHeader, PanelBody, PanelFooter } from '@/components/shared/panel'
import { Badge, VerificationBadge } from '@/components/shared/status-badge'
import { PriceHistoryChart, type ChartRow } from '@/components/charts/price-history-chart'
import { ComparisonBarChart } from '@/components/charts/comparison-bar-chart'
import {
  ADMIN_ACTIVITIES,
  ALL_RECORDS,
  COMMODITIES,
  DEMO_NOW,
  FARMERS,
  HISTORY_DAYS,
  MARKETS,
  REGIONS,
  getCollectionActivity,
  getMarketCoverage,
  getPendingRecords,
  getRecentRecords,
} from '@/lib/data'
import { formatDate, formatNumber, formatPct, formatTime, formatTimeAgo, formatTZS } from '@/lib/format'
import { cn } from '@/lib/utils'

const ACTIVITY_TONES: Record<string, string> = {
  verification: 'bg-brand-soft text-primary',
  announcement: 'bg-info-soft text-info',
  account: 'bg-muted text-muted-foreground',
  price: 'bg-warning-soft text-amber-700 dark:text-amber-300',
}

export default function AdminDashboardPage() {
  const activeFarmers = FARMERS.filter((farmer) => farmer.status === 'active').length
  const pendingRecords = React.useMemo(() => getPendingRecords(), [])
  const recentRecords = React.useMemo(() => getRecentRecords(6), [])

  const statusCounts = React.useMemo(() => {
    let verified = 0
    let pending = 0
    let rejected = 0
    for (const record of ALL_RECORDS) {
      if (record.status === 'verified') verified++
      else if (record.status === 'pending') pending++
      else rejected++
    }
    return { verified, pending, rejected, total: ALL_RECORDS.length }
  }, [])

  const activityRows: ChartRow[] = React.useMemo(
    () =>
      getCollectionActivity(14).map((point) => ({
        label: point.label,
        date: point.date,
        values: { submitted: point.submitted, verified: point.verified },
      })),
    []
  )

  const coverageData = React.useMemo(
    () =>
      getMarketCoverage()
        .slice(0, 6)
        .map((row, index) => ({
          label: row.region.name,
          value: row.volume,
          highlighted: index === 0,
          sublabel: `${row.marketCount} market${row.marketCount === 1 ? '' : 's'} · ${row.commodityCount} commodities`,
        })),
    []
  )

  const verificationRate = statusCounts.total
    ? (statusCounts.verified / statusCounts.total) * 100
    : 0
  const pendingPct = statusCounts.total ? (statusCounts.pending / statusCounts.total) * 100 : 0
  const rejectedPct = statusCounts.total ? (statusCounts.rejected / statusCounts.total) * 100 : 0

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Administration"
        title="Dashboard"
        description={`Overview of the ShambaPulse demo platform as of ${formatDate(DEMO_NOW, 'long')}, ${formatTime(DEMO_NOW)} EAT.`}
        actions={
          <>
            <Link
              href="/admin/reports"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
            >
              <ChartLine className="size-4" aria-hidden="true" />
              Reports
            </Link>
            <Link
              href="/admin/verifications"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <ClipboardCheck className="size-4" aria-hidden="true" />
              Review pending ({pendingRecords.length})
            </Link>
          </>
        }
      />

      <DemoNotice />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Registered farmers"
          value={formatNumber(FARMERS.length)}
          hint={`${activeFarmers} active · ${FARMERS.length - activeFarmers} suspended (demo profiles)`}
          icon={Users}
          tone="brand"
          href="/admin/users"
        />
        <StatCard
          label="Commodities tracked"
          value={formatNumber(COMMODITIES.length)}
          hint="Across cereals, legumes, horticulture, oilseeds and cash crops"
          icon={Package}
          tone="info"
          href="/admin/commodities"
        />
        <StatCard
          label="Markets covered"
          value={formatNumber(MARKETS.length)}
          hint={`Across ${REGIONS.filter((region) => MARKETS.some((market) => market.regionId === region.id)).length} regions in the demo dataset`}
          icon={Store}
          tone="neutral"
          href="/admin/markets"
        />
        <StatCard
          label="Recorded price entries"
          value={formatNumber(ALL_RECORDS.length)}
          hint={`${HISTORY_DAYS} days of wholesale and retail observations`}
          icon={Database}
          tone="warning"
          href="/admin/prices"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <Panel className="flex h-full flex-col">
            <PanelHeader
              icon={Activity}
              title="Price collection activity"
              description="Price points submitted by field officers and market committees, and how many were verified — last 14 days"
            />
            <PanelBody className="flex-1">
              <PriceHistoryChart
                rows={activityRows}
                series={[
                  { id: 'submitted', name: 'Submitted', color: 'var(--chart-2)' },
                  { id: 'verified', name: 'Verified', color: 'var(--chart-1)' },
                ]}
                height={272}
                valueFormatter={(value) => `${formatNumber(value)} records`}
                yTickFormatter={(value) => formatNumber(value)}
                area
                ariaLabel="Daily price collection activity over the last 14 days"
              />
            </PanelBody>
            <PanelFooter>
              <span className="text-xs text-muted-foreground">
                Sample demo activity · 12 markets reporting daily
              </span>
              <Link
                href="/admin/prices"
                className="inline-flex items-center gap-1 text-[13px] font-medium text-primary underline-offset-4 hover:underline"
              >
                Manage price records
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </PanelFooter>
          </Panel>
        </div>

        <div className="min-w-0 lg:col-span-4">
          <Panel className="flex h-full flex-col">
            <PanelHeader
              icon={ClipboardCheck}
              title="Pending verifications"
              description="Submissions waiting for review"
              action={
                <Badge tone="warning">{pendingRecords.length} pending</Badge>
              }
            />
            <PanelBody className="flex-1 pt-2">
              {pendingRecords.length === 0 ? (
                <EmptyState
                  icon={ShieldCheck}
                  title="No pending submissions"
                  description="Every submitted price record has been reviewed."
                  className="py-8"
                />
              ) : (
                <ul className="flex flex-col divide-y divide-border">
                  {pendingRecords.slice(0, 4).map((record) => (
                    <li key={record.id} className="flex items-center gap-3 py-3">
                      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-amber-700 dark:text-amber-300">
                        <Clock className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-foreground">
                          {record.commodity.name} · {record.market.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {formatTZS(record.price)} · {record.priceType} ·{' '}
                          {formatTimeAgo(record.observedAt)}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
                        {record.source}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </PanelBody>
            <PanelFooter>
              <span className="text-xs text-muted-foreground">
                {pendingRecords.length} submission{pendingRecords.length === 1 ? '' : 's'} awaiting review
              </span>
              <Link
                href="/admin/verifications"
                className="inline-flex items-center gap-1 text-[13px] font-medium text-primary underline-offset-4 hover:underline"
              >
                Open review queue
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </PanelFooter>
          </Panel>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <Panel className="flex h-full flex-col">
            <PanelHeader
              icon={Database}
              title="Recent price updates"
              description="The latest records added to the demo dataset"
              action={
                <Link
                  href="/admin/prices"
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                >
                  View all
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            />
            <div className="mt-3 flex-1 overflow-x-auto border-t border-border">
              <table className="w-full min-w-[580px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    {['Commodity', 'Market', 'Price (TZS)', 'Observed', 'Status'].map((heading, index) => (
                      <th
                        key={heading}
                        scope="col"
                        className={cn(
                          'py-2.5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase',
                          index === 0 ? 'pr-3 pl-5' : index === 4 ? 'pr-5 pl-3' : 'px-3',
                          index === 2 && 'text-right'
                        )}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {recentRecords.map((record) => (
                    <tr key={record.id} className="transition-colors hover:bg-muted/40">
                      <td className="py-3 pr-3 pl-5">
                        <p className="text-[13px] font-semibold whitespace-nowrap text-foreground">
                          {record.commodity.name}
                        </p>
                        <p className="text-[11.5px] text-muted-foreground">
                          {record.priceType} · per {record.commodity.unit}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <p className="text-[13px] font-medium whitespace-nowrap text-foreground">
                          {record.market.name}
                        </p>
                        <p className="text-[11.5px] text-muted-foreground">{record.regionName}</p>
                      </td>
                      <td className="px-3 py-3 text-right text-[13px] font-semibold whitespace-nowrap text-foreground tabular-nums">
                        {formatTZS(record.price)}
                      </td>
                      <td className="px-3 py-3">
                        <p className="text-[13px] whitespace-nowrap text-foreground">
                          {formatDate(record.observedAt)}
                        </p>
                        <p className="text-[11.5px] text-muted-foreground">
                          {formatTimeAgo(record.observedAt)} · {record.source}
                        </p>
                      </td>
                      <td className="py-3 pr-5 pl-3">
                        <VerificationBadge status={record.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>

        <div className="min-w-0 lg:col-span-5">
          <Panel className="flex h-full flex-col">
            <PanelHeader
              icon={MapPin}
              title="Market coverage"
              description="Weekly traded volume by region (tonnes, demo data)"
            />
            <PanelBody className="flex-1">
              <ComparisonBarChart
                data={coverageData}
                yWidth={104}
                valueFormatter={(value) => `${formatNumber(value)} t`}
              />
            </PanelBody>
            <PanelFooter>
              <span className="text-xs text-muted-foreground">
                {MARKETS.length} markets ·{' '}
                {REGIONS.filter((region) => MARKETS.some((market) => market.regionId === region.id)).length}{' '}
                regions · {COMMODITIES.length} commodities
              </span>
              <Link
                href="/admin/markets"
                className="inline-flex items-center gap-1 text-[13px] font-medium text-primary underline-offset-4 hover:underline"
              >
                Manage markets
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </PanelFooter>
          </Panel>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <Panel className="flex h-full flex-col">
            <PanelHeader
              icon={Activity}
              title="Recent administrative activities"
              description="What administrators and verifiers have done recently"
            />
            <PanelBody className="flex-1">
              <ol className="flex flex-col gap-4">
                {ADMIN_ACTIVITIES.map((item) => (
                  <li key={item.id} className="flex gap-3">
                    <span
                      className={cn(
                        'inline-flex size-8 shrink-0 items-center justify-center rounded-lg',
                        ACTIVITY_TONES[item.kind] ?? 'bg-muted text-muted-foreground'
                      )}
                    >
                      {item.kind === 'verification' ? (
                        <ClipboardCheck className="size-4" aria-hidden="true" />
                      ) : item.kind === 'announcement' ? (
                        <BellRing className="size-4" aria-hidden="true" />
                      ) : (
                        <Users className="size-4" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] leading-snug font-medium text-foreground">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {item.detail}
                      </p>
                    </div>
                    <span className="shrink-0 pt-0.5 text-[11px] whitespace-nowrap text-muted-foreground">
                      {formatTimeAgo(item.time)}
                    </span>
                  </li>
                ))}
              </ol>
            </PanelBody>
          </Panel>
        </div>

        <div className="min-w-0 lg:col-span-5">
          <Panel className="flex h-full flex-col">
            <PanelHeader
              icon={ShieldCheck}
              title="Data verification snapshot"
              description="Share of all demo price records by verification status"
            />
            <PanelBody className="flex flex-1 flex-col justify-center gap-5">
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-display text-3xl font-extrabold tracking-tight text-foreground tabular-nums">
                    {formatPct(verificationRate, 1, false)}
                  </p>
                  <p className="text-xs text-muted-foreground">verified records</p>
                </div>
                <div
                  className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-muted"
                  role="img"
                  aria-label={`Verified ${verificationRate.toFixed(1)}%, pending ${pendingPct.toFixed(1)}%, rejected ${rejectedPct.toFixed(1)}%`}
                >
                  <span className="h-full bg-positive" style={{ width: `${verificationRate}%` }} />
                  <span className="h-full bg-warning" style={{ width: `${pendingPct}%` }} />
                  <span className="h-full bg-destructive" style={{ width: `${rejectedPct}%` }} />
                </div>
              </div>
              <dl className="flex flex-col divide-y divide-border text-sm">
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="inline-flex items-center gap-2 text-muted-foreground">
                    <span className="size-2.5 rounded-sm bg-positive" aria-hidden="true" />
                    Verified
                  </dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {formatNumber(statusCounts.verified)}{' '}
                    <span className="text-xs font-normal text-muted-foreground">
                      ({verificationRate.toFixed(1)}%)
                    </span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="inline-flex items-center gap-2 text-muted-foreground">
                    <span className="size-2.5 rounded-sm bg-warning" aria-hidden="true" />
                    Pending review
                  </dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {formatNumber(statusCounts.pending)}{' '}
                    <span className="text-xs font-normal text-muted-foreground">
                      ({pendingPct.toFixed(1)}%)
                    </span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="inline-flex items-center gap-2 text-muted-foreground">
                    <span className="size-2.5 rounded-sm bg-destructive" aria-hidden="true" />
                    Rejected
                  </dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {formatNumber(statusCounts.rejected)}{' '}
                    <span className="text-xs font-normal text-muted-foreground">
                      ({rejectedPct.toFixed(1)}%)
                    </span>
                  </dd>
                </div>
              </dl>
            </PanelBody>
            <PanelFooter>
              <span className="text-xs text-muted-foreground">
                {formatNumber(statusCounts.total)} total demo price entries
              </span>
              <Link
                href="/admin/verifications"
                className="inline-flex items-center gap-1 text-[13px] font-medium text-primary underline-offset-4 hover:underline"
              >
                Verification workflow
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </PanelFooter>
          </Panel>
        </div>
      </div>
    </div>
  )
}
