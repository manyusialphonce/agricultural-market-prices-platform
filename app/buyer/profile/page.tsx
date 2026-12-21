import { BadgeCheck, ShieldCheck } from 'lucide-react'
import { PageHeader } from '@/components/marketplace/page-header'
import { ProfileForm } from '@/components/profile-form'
import { Badge } from '@/components/shared/status-badge'
import { formatDate } from '@/lib/format'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Profile' }

export default async function BuyerProfilePage() {
  const user = await requireRole('buyer')

  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="Buyer profile"
        description="Keep your contact details and sourcing preferences up to date. Farmers see your name and phone number when you send a purchase request."
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-display text-base font-bold tracking-tight text-foreground">Personal details</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">Changes are saved to your account immediately.</p>
          <div className="mt-4">
            <ProfileForm
              role="buyer"
              initial={{
                name: user.name,
                email: user.email,
                phone: user.phone,
                regionId: user.regionId ?? '',
                district: user.district ?? '',
                crops: user.crops,
              }}
            />
          </div>
        </section>

        <aside className="flex flex-col gap-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-display text-base font-bold tracking-tight text-foreground">Account status</h2>
            <div className="mt-3 flex flex-col gap-3 text-[13px]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Account type</span>
                <Badge tone="brand">Buyer</Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Verification</span>
                {user.verified ? (
                  <Badge tone="success" icon={BadgeCheck}>Verified buyer</Badge>
                ) : (
                  <Badge tone="neutral">Not verified</Badge>
                )}
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Member since</span>
                <span className="font-medium text-foreground">{formatDate(user.createdAt, 'long')}</span>
              </div>
            </div>
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-brand-soft px-3 py-2.5 text-[12.5px] leading-relaxed text-primary">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Your phone number is only shared with the farmer once you send them a purchase request or message.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
