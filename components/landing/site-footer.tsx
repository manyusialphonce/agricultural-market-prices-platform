import Link from 'next/link'
import { Brand } from '@/components/brand'

const FOOTER_COLUMNS = [
  {
    title: 'Platform',
    links: [
      { href: '/farmer/market-prices', label: 'Market prices' },
      { href: '/farmer/compare', label: 'Compare markets' },
      { href: '/farmer/calculator', label: 'Selling calculator' },
      { href: '/farmer/price-history', label: 'Price history' },
    ],
  },
  {
    title: 'Portals',
    links: [
      { href: '/login', label: 'Sign in' },
      { href: '/register', label: 'Create an account' },
      { href: '/farmer/dashboard', label: 'Farmer dashboard' },
      { href: '/admin/dashboard', label: 'Administration portal' },
    ],
  },
  {
    title: 'Explore',
    links: [
      { href: '/#how-it-works', label: 'How it works' },
      { href: '/#commodities', label: 'Commodities' },
      { href: '/#intelligence', label: 'Market intelligence' },
      { href: '/#faq', label: 'FAQ' },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Brand />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground text-pretty">
              Agricultural market intelligence and farmer decision support for Tanzania. Compare
              prices, understand costs and negotiate from a stronger position.
            </p>
            <p className="mt-5 inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs leading-relaxed text-muted-foreground">
              <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
              Wholesale and retail prices recorded in TZS
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            {FOOTER_COLUMNS.map((column) => (
              <div key={column.title}>
                <h3 className="font-display text-[13px] font-bold tracking-wide text-foreground uppercase">
                  {column.title}
                </h3>
                <ul className="mt-3.5 flex flex-col gap-2.5">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 ShambaPulse. All rights reserved.</p>
          <p>Built for farmers and market participants in Tanzania · Prices in TZS</p>
        </div>
      </div>
    </footer>
  )
}
