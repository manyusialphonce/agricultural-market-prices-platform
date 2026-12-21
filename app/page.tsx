import { SiteHeader } from '@/components/landing/site-header'
import { Hero } from '@/components/landing/hero'
import {
  Benefits,
  CapabilitiesBand,
  FeaturedCommodities,
  HowItWorks,
} from '@/components/landing/sections'
import { MarketPreview } from '@/components/landing/market-preview'
import { Faq } from '@/components/landing/faq'
import { SiteFooter } from '@/components/landing/site-footer'
import { getAllCommoditySummaries } from '@/lib/data'

export default function LandingPage() {
  const summaries = getAllCommoditySummaries('wholesale')

  return (
    <div className="min-h-dvh bg-background">
      <SiteHeader />
      <main>
        <Hero />
        <CapabilitiesBand />
        <HowItWorks />
        <FeaturedCommodities summaries={summaries} />
        <MarketPreview />
        <Benefits />
        <Faq />
      </main>
      <SiteFooter />
    </div>
  )
}
