'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ArrowLeftRight,
  Bell,
  BellRing,
  Bookmark,
  ChartLine,
  ChevronDown,
  ChevronRight,
  CircleUserRound,
  ClipboardCheck,
  Coins,
  FileBarChart2,
  FlaskConical,
  GitCompareArrows,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  Store,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Brand, BrandMark } from '@/components/brand'
import { ThemeToggle } from '@/components/theme-toggle'
import { useAppState } from '@/components/app-state'
import { DEMO_NOW } from '@/lib/data'
import { formatDate, initials } from '@/lib/format'
import { cn } from '@/lib/utils'

type Portal = 'farmer' | 'admin'

type NavItem = { href: string; label: string; icon: LucideIcon; badge?: number }

type NavSection = { title: string; items: NavItem[] }

type PortalUser = { name: string; role: string; email: string }

const FARMER_ITEMS: Omit<NavItem, 'badge'>[] = [
  { href: '/farmer/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/farmer/market-prices', label: 'Market Prices', icon: Store },
  { href: '/farmer/compare', label: 'Compare Markets', icon: GitCompareArrows },
  { href: '/farmer/price-history', label: 'Price History', icon: ChartLine },
  { href: '/farmer/calculator', label: 'Selling Calculator', icon: Coins },
  { href: '/farmer/favorites', label: 'My Favorites', icon: Bookmark },
  { href: '/farmer/notifications', label: 'Notifications', icon: BellRing },
  { href: '/farmer/profile', label: 'My Profile', icon: CircleUserRound },
]

const ADMIN_ITEMS: Omit<NavItem, 'badge'>[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/users', label: 'Farmers & Users', icon: Users },
  { href: '/admin/commodities', label: 'Commodities', icon: Package },
  { href: '/admin/markets', label: 'Markets', icon: Store },
  { href: '/admin/prices', label: 'Price Records', icon: FlaskConical },
  { href: '/admin/verifications', label: 'Price Review', icon: ClipboardCheck },
  { href: '/admin/reports', label: 'Reports', icon: FileBarChart2 },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
]

const SECTIONS: Record<Portal, { primary: string; label: string }[]> = {
  farmer: [
    { primary: 'Overview', label: 'Farmer portal' },
    { primary: 'Market Prices', label: 'Market Prices' },
    { primary: 'Compare Markets', label: 'Compare Markets' },
    { primary: 'Price History', label: 'Price History' },
    { primary: 'Selling Calculator', label: 'Selling Calculator' },
    { primary: 'My Favorites', label: 'My Favorites' },
    { primary: 'Notifications', label: 'Notifications' },
    { primary: 'My Profile', label: 'My Profile' },
  ],
  admin: [
    { primary: 'Dashboard', label: 'Administration' },
    { primary: 'Farmers & Users', label: 'Users' },
    { primary: 'Commodities', label: 'Commodities' },
    { primary: 'Markets', label: 'Markets' },
    { primary: 'Price Records', label: 'Price Records' },
    { primary: 'Price Review', label: 'Price Review' },
    { primary: 'Reports', label: 'Reports' },
    { primary: 'Settings', label: 'Settings' },
  ],
}

export function AppShell({
  portal,
  user,
  pendingVerifications = 0,
  children,
}: {
  portal: Portal
  user: PortalUser
  pendingVerifications?: number
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const { notifications } = useAppState()
  const unread = notifications.filter((n) => !n.read).length

  const [collapsed, setCollapsed] = React.useState(false)
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [userMenuOpen, setUserMenuOpen] = React.useState(false)
  const userMenuRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    setMobileOpen(false)
    setUserMenuOpen(false)
  }, [pathname])

  React.useEffect(() => {
    function handlePointer(event: PointerEvent) {
      if (!userMenuRef.current?.contains(event.target as Node)) setUserMenuOpen(false)
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setUserMenuOpen(false)
        setMobileOpen(false)
      }
    }
    document.addEventListener('pointerdown', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('pointerdown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [])

  React.useEffect(() => {
    if (!mobileOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [mobileOpen])

  const navSections: NavSection[] = React.useMemo(() => {
    if (portal === 'farmer') {
      return [
        { title: 'Menu', items: FARMER_ITEMS.map((item) => ({ ...item })) },
      ]
    }
    return [
      { title: 'Management', items: ADMIN_ITEMS.map((item) => ({ ...item })) },
    ]
  }, [portal])

  const badgeFor = (item: NavItem) => {
    if (portal === 'farmer' && item.href === '/farmer/notifications') return unread
    if (portal === 'admin' && item.href === '/admin/verifications') return pendingVerifications
    return 0
  }

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  const currentLabel =
    Object.values(SECTIONS[portal]).find((section) => {
      const match = navSections.flatMap((s) => s.items).find((item) => isActive(item.href))
      return match?.label === section.primary
    })?.label ?? 'Overview'

  const portalLabel = portal === 'farmer' ? 'Farmer portal' : 'Admin portal'
  const homeHref = portal === 'farmer' ? '/farmer/dashboard' : '/admin/dashboard'
  const searchTarget = portal === 'farmer' ? '/farmer/market-prices' : '/admin/prices'

  return (
    <div className="min-h-dvh bg-background lg:flex">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'no-print sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex',
          collapsed ? 'w-[76px]' : 'w-[264px]'
        )}
      >
        <div
          className={cn(
            'flex h-16 items-center border-b border-sidebar-border',
            collapsed ? 'justify-center px-3' : 'justify-between px-4'
          )}
        >
          {collapsed ? (
            <Link href={homeHref} aria-label="ShambaPulse home">
              <BrandMark />
            </Link>
          ) : (
            <Brand href={homeHref} showTagline />
          )}
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <PanelLeftClose className="size-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="mx-auto mt-3 inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <PanelLeftOpen className="size-4" />
          </button>
        )}

        <div className={cn('flex-1 overflow-y-auto py-4', collapsed ? 'px-2.5' : 'px-3')}>
          {!collapsed && (
            <p className="mb-3 px-2.5 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              {portalLabel}
            </p>
          )}
          <nav aria-label={portal === 'farmer' ? 'Farmer portal' : 'Admin portal'}>
            {navSections.map((section) => (
              <div key={section.title}>
                <ul className="flex flex-col gap-0.5">
                  {section.items.map((item) => {
                    const active = isActive(item.href)
                    const badge = badgeFor(item)
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? 'page' : undefined}
                          title={collapsed ? item.label : undefined}
                          className={cn(
                            'group relative flex items-center rounded-xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                            collapsed ? 'h-10 justify-center' : 'h-10 gap-3 px-3',
                            active
                              ? 'bg-brand-soft text-primary'
                              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                          )}
                        >
                          <item.icon
                            className={cn('size-[18px] shrink-0', active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground')}
                            aria-hidden="true"
                          />
                          {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                          {badge > 0 &&
                            (collapsed ? (
                              <span
                                className="absolute top-1.5 right-2 size-2 rounded-full bg-destructive"
                                aria-label={`${badge} unread`}
                              />
                            ) : (
                              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[11px] font-semibold text-white tabular-nums">
                                {badge}
                              </span>
                            ))}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {!collapsed ? (
          <div className="border-t border-sidebar-border p-3">
            <div className="rounded-xl border border-border bg-background px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
                Record standards
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                Every price shows its market, collection date and review status.
              </p>
            </div>
            <Link
              href={portal === 'farmer' ? '/admin/dashboard' : '/farmer/dashboard'}
              className="mt-2 flex h-9 items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ArrowLeftRight className="size-4" aria-hidden="true" />
              {portal === 'farmer' ? 'Open admin portal' : 'Open farmer portal'}
            </Link>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 border-t border-sidebar-border py-3">
            <Link
              href={portal === 'farmer' ? '/admin/dashboard' : '/farmer/dashboard'}
              aria-label={portal === 'farmer' ? 'Open admin portal' : 'Open farmer portal'}
              title={portal === 'farmer' ? 'Open admin portal' : 'Open farmer portal'}
              className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ArrowLeftRight className="size-4" />
            </Link>
          </div>
        )}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-xs"
          />
          <div className="absolute inset-y-0 left-0 flex w-[290px] max-w-[85vw] flex-col border-r border-border bg-sidebar shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <Brand href={homeHref} showTagline />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
            <nav aria-label="Mobile portal navigation" className="flex-1 overflow-y-auto px-3 py-4">
              <p className="mb-2 px-2.5 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                {portalLabel}
              </p>
              <ul className="flex flex-col gap-0.5">
                {navSections.flatMap((section) => section.items).map((item) => {
                  const active = isActive(item.href)
                  const badge = badgeFor(item)
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors',
                          active
                            ? 'bg-brand-soft text-primary'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        )}
                      >
                        <item.icon className="size-[18px] shrink-0" aria-hidden="true" />
                        <span className="flex-1">{item.label}</span>
                        {badge > 0 && (
                          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[11px] font-semibold text-white tabular-nums">
                            {badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
              <div className="mt-4 border-t border-border pt-4">
                <Link
                  href={portal === 'farmer' ? '/admin/dashboard' : '/farmer/dashboard'}
                  className="flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <ArrowLeftRight className="size-[18px]" aria-hidden="true" />
                  {portal === 'farmer' ? 'Open admin portal' : 'Open farmer portal'}
                </Link>
                <Link
                  href="/login"
                  className="flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <LogOut className="size-[18px]" aria-hidden="true" />
                  Sign out
                </Link>
              </div>
            </nav>
          </div>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-muted lg:hidden"
            >
              <Menu className="size-4" />
            </button>
            <div className="hidden min-w-0 md:block">
              <form
                role="search"
                onSubmit={(event) => {
                  event.preventDefault()
                  const form = event.currentTarget
                  const input = form.elements.namedItem('q') as HTMLInputElement | null
                  const value = input?.value.trim() ?? ''
                  window.location.assign(value ? `${searchTarget}?q=${encodeURIComponent(value)}` : searchTarget)
                }}
                className="relative"
              >
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <label htmlFor="portal-search" className="sr-only">
                  {portal === 'farmer' ? 'Search commodities or markets' : 'Search price records'}
                </label>
                <input
                  id="portal-search"
                  name="q"
                  type="search"
                  placeholder={
                    portal === 'farmer'
                      ? 'Search commodities or markets…'
                      : 'Search price records…'
                  }
                  className="h-9 w-[240px] rounded-xl border border-border bg-card pr-3 pl-9 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 lg:w-[300px]"
                />
              </form>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[11.5px] font-medium text-muted-foreground sm:inline-flex">
              <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
              Prices as of {formatDate(DEMO_NOW)}
            </span>
            <ThemeToggle className="bg-card" />

            {portal === 'farmer' ? (
              <Link
                href="/farmer/notifications"
                aria-label={unread > 0 ? `${unread} unread notifications` : 'Notifications'}
                className="relative inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Bell className="size-4" aria-hidden="true" />
                {unread > 0 && (
                  <span className="absolute -top-1 -right-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white tabular-nums">
                    {unread}
                  </span>
                )}
              </Link>
            ) : (
              <Link
                href="/admin/verifications"
                aria-label={`${pendingVerifications} price records awaiting review`}
                className="relative inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <ClipboardCheck className="size-4" aria-hidden="true" />
                {pendingVerifications > 0 && (
                  <span className="absolute -top-1 -right-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-warning px-1 text-[10px] font-semibold text-slate-950 tabular-nums">
                    {pendingVerifications}
                  </span>
                )}
              </Link>
            )}

            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((open) => !open)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-card pr-2 pl-1.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="inline-flex size-6 items-center justify-center rounded-lg bg-primary text-[11px] font-bold text-primary-foreground">
                  {initials(user.name)}
                </span>
                <span className="hidden max-w-[120px] truncate text-[13px] font-medium text-foreground sm:inline">
                  {user.name.split(' ')[0]}
                </span>
                <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden="true" />
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 z-40 mt-2 w-64 overflow-hidden rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl"
                >
                  <div className="px-2.5 py-2">
                    <p className="text-sm font-semibold text-foreground">{user.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{user.role}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{user.email}</p>
                  </div>
                  <div className="my-1 h-px bg-border" />
                  <Link
                    href={portal === 'farmer' ? '/farmer/profile' : '/admin/settings'}
                    role="menuitem"
                    className="flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm text-foreground transition-colors hover:bg-muted"
                  >
                    {portal === 'farmer' ? (
                      <>
                        <CircleUserRound className="size-4 text-muted-foreground" aria-hidden="true" />
                        My profile
                      </>
                    ) : (
                      <>
                        <Settings className="size-4 text-muted-foreground" aria-hidden="true" />
                        Admin settings
                      </>
                    )}
                  </Link>
                  <Link
                    href={portal === 'farmer' ? '/admin/dashboard' : '/farmer/dashboard'}
                    role="menuitem"
                    className="flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm text-foreground transition-colors hover:bg-muted"
                  >
                    <ArrowLeftRight className="size-4 text-muted-foreground" aria-hidden="true" />
                    {portal === 'farmer' ? 'Switch to admin portal' : 'Switch to farmer portal'}
                  </Link>
                  <div className="my-1 h-px bg-border" />
                  <Link
                    href="/login"
                    role="menuitem"
                    className="flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm text-destructive transition-colors hover:bg-danger-soft"
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    Sign out
                  </Link>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <nav aria-label="Breadcrumb" className="no-print mb-5 flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
            <Link
              href={homeHref}
              className="inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 transition-colors hover:text-foreground"
            >
              <Home className="size-3.5" aria-hidden="true" />
              <span>{portal === 'farmer' ? 'Farmer' : 'Admin'}</span>
            </Link>
            <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="font-medium text-foreground" aria-current="page">
              {currentLabel}
            </span>
          </nav>
          {children}
        </main>

        <footer className="no-print border-t border-border px-4 py-4 text-center text-xs text-muted-foreground sm:px-6 lg:px-8">
          ShambaPulse · Agricultural Market Intelligence · All prices in TZS
        </footer>
      </div>
    </div>
  )
}
