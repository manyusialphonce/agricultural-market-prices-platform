import { BadgeCheck, Store } from 'lucide-react'
import { PageHeader } from '@/components/marketplace/page-header'
import { ProfileForm } from '@/components/profile-form'
import { Badge } from '@/components/shared/status-badge'
import { formatDate } from '@/lib/format'
import { getFarmerListings } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Profile' }

export default async function FarmerProfilePage() {
  const user = await requireRole('farmer')
  const listings = await getFarmerListings(user.id)
  const live = listings.filter((item) => item.status === 'active').length

  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="Farmer profile"
        description="Keep your contact details, location and crops current. Buyers see your name, district and phone number on your listings and purchase requests."
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-display text-base font-bold tracking-tight text-foreground">Personal details</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">Changes are saved to your account immediately.</p>
          <div className="mt-4">
            <ProfileForm
              role="farmer"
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
                <Badge tone="brand">Farmer</Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Verification</span>
                {user.verified ? (
                  <Badge tone="success" icon={BadgeCheck}>
                    Verified farmer
                  </Badge>
                ) : (
                  <Badge tone="warning">Pending review</Badge>
                )}
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Live listings</span>
                <span className="font-medium text-foreground tabular-nums">{live}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Member since</span>
                <span className="font-medium text-foreground">{formatDate(user.createdAt, 'long')}</span>
              </div>
            </div>
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-brand-soft px-3 py-2.5 text-[12.5px] leading-relaxed text-primary">
              <Store className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Changing your crops affects the market prices highlighted on your dashboard.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
