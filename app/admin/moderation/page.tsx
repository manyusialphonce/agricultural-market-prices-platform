import { desc, eq } from 'drizzle-orm'
import { PageHeader } from '@/components/marketplace/page-header'
import { ModerationManager, type ModerationReportRow } from '@/components/admin/moderation-manager'
import { db } from '@/lib/db'
import { listing, moderationReport, user as userTable } from '@/lib/db/schema'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Suspicious activity' }

export default async function AdminModerationPage() {
  await requireRole('administrator')

  const rows = await db
    .select({
      report: moderationReport,
      reporterName: userTable.name,
      reporterRole: userTable.role,
      listingStatus: listing.status,
    })
    .from(moderationReport)
    .innerJoin(userTable, eq(moderationReport.reporterId, userTable.id))
    .leftJoin(listing, eq(moderationReport.listingId, listing.id))
    .orderBy(desc(moderationReport.createdAt))

  const reports: ModerationReportRow[] = rows.map(({ report, reporterName, reporterRole, listingStatus }) => ({
    id: report.id,
    subject: report.subject,
    reason: report.reason,
    details: report.details,
    status: report.status,
    resolutionNote: report.resolutionNote,
    createdAt: report.createdAt.toISOString(),
    reporterName,
    reporterRole,
    listingId: report.listingId,
    listingStatus,
  }))

  return (
    <div>
      <PageHeader
        eyebrow="Trust & safety"
        title="Suspicious activity reports"
        description="Reports raised by buyers and farmers about listings. Review the listing, take moderation action and close the report with a short note for the record."
      />
      <ModerationManager reports={reports} />
    </div>
  )
}
