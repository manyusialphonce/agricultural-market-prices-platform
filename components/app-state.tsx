'use client'

import * as React from 'react'
import {
  DEMO_NOW,
  getCommoditySummary,
  getMarketQuotes,
  type PriceType,
} from '@/lib/data'
import { compareMarketReturns } from '@/lib/calc'

export type SavedComparison = {
  id: string
  label: string
  commodityId: string
  priceType: PriceType
  marketIds: string[]
  quantity: number
  createdAt: string
  bestNetMarketId: string
  bestNet: number
  bestPriceMarketId: string
  bestPrice: number
}

export type SavedCalculation = {
  id: string
  label: string
  commodityId: string
  marketId: string
  quantity: number
  price: number
  gross: number
  totalCosts: number
  net: number
  createdAt: string
}

export type NotificationKind = 'price-up' | 'price-down' | 'price-update' | 'announcement'

export type AppNotification = {
  id: string
  kind: NotificationKind
  title: string
  body: string
  createdAt: string
  read: boolean
  href: string
}

export type NotificationPrefs = {
  priceIncrease: boolean
  priceDecrease: boolean
  newPrices: boolean
  announcements: boolean
  channels: { inApp: boolean; sms: boolean; email: boolean }
  frequency: 'instant' | 'daily' | 'weekly'
}

type AppState = {
  favoriteCommodities: string[]
  favoriteMarkets: string[]
  savedComparisons: SavedComparison[]
  savedCalculations: SavedCalculation[]
  notifications: AppNotification[]
  notificationPrefs: NotificationPrefs
  defaultPriceType: PriceType
  setDefaultPriceType: (value: PriceType) => void
  toggleFavoriteCommodity: (id: string) => boolean
  toggleFavoriteMarket: (id: string) => boolean
  addComparison: (comparison: Omit<SavedComparison, 'id' | 'createdAt'>) => void
  removeComparison: (id: string) => void
  addCalculation: (calculation: Omit<SavedCalculation, 'id' | 'createdAt'>) => void
  removeCalculation: (id: string) => void
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void
  setNotificationPrefs: React.Dispatch<React.SetStateAction<NotificationPrefs>>
}

const AppStateContext = React.createContext<AppState | null>(null)

function hoursAgo(hours: number) {
  return new Date(DEMO_NOW.getTime() - hours * 3600000).toISOString()
}

function buildSeedNotifications(): AppNotification[] {
  const maize = getCommoditySummary('maize', 'wholesale')
  const tomatoes = getCommoditySummary('tomatoes', 'wholesale')
  const beans = getCommoditySummary('beans', 'wholesale')
  const maizeQuotes = getMarketQuotes('maize', 'wholesale', 'latest')
  const bestMaize = maizeQuotes[0]

  const fmt = (n: number) => `TZS ${Math.round(n).toLocaleString('en-US')}`
  const pct = (n: number) => `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(1)}%`

  return [
    {
      id: 'n1',
      kind: 'price-up',
      title: 'Maize prices rising across tracked markets',
      body: `The average wholesale price of maize across recorded markets moved ${pct(
        maize?.changePct ?? 0
      )} over the last 7 days to ${fmt(maize?.avg ?? 0)} per 90 kg bag.`,
      createdAt: hoursAgo(2),
      read: false,
      href: '/farmer/price-history?commodity=maize',
    },
    {
      id: 'n2',
      kind: 'price-update',
      title: `New price recorded at ${bestMaize?.market.name ?? 'Kariakoo Market'}`,
      body: `${fmt(bestMaize?.price ?? 0)} per 90 kg bag for wholesale maize, observed ${bestMaize?.observedAt ? new Date(bestMaize.observedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Dar_es_Salaam' }) : 'today'}.`,
      createdAt: hoursAgo(5),
      read: false,
      href: '/farmer/market-prices?commodity=maize',
    },
    {
      id: 'n3',
      kind: 'price-down',
      title: 'Tomato prices eased this week',
      body: `Tomatoes fell ${pct(tomatoes?.changePct ?? 0)} over 7 days. If you are holding stock, compare markets before selling.`,
      createdAt: hoursAgo(9),
      read: false,
      href: '/farmer/compare?commodity=tomatoes',
    },
    {
      id: 'n4',
      kind: 'announcement',
      title: 'Holiday trading hours — Dar es Salaam markets',
      body: 'Kariakoo, Tandale and Mbagala markets will close early on 25 and 26 December. Plan deliveries accordingly.',
      createdAt: hoursAgo(26),
      read: false,
      href: '/farmer/notifications',
    },
    {
      id: 'n5',
      kind: 'price-update',
      title: 'Beans prices refreshed in the Southern Highlands',
      body: `Mwanjelwa and Mafinga markets were updated. The average across recorded markets is now ${fmt(
        beans?.avg ?? 0
      )} per 100 kg bag.`,
      createdAt: hoursAgo(30),
      read: true,
      href: '/farmer/market-prices?commodity=beans',
    },
    {
      id: 'n6',
      kind: 'price-down',
      title: 'Onion prices softened in Dodoma',
      body: 'Dodoma Central Market recorded a lower wholesale price than last week. Compare net returns before choosing a buyer.',
      createdAt: hoursAgo(54),
      read: true,
      href: '/farmer/compare?commodity=onions',
    },
    {
      id: 'n7',
      kind: 'announcement',
      title: 'New: estimate your selling returns',
      body: 'Use the Selling Calculator to deduct transport, loading and other costs from your expected sales before you negotiate.',
      createdAt: hoursAgo(78),
      read: true,
      href: '/farmer/calculator',
    },
    {
      id: 'n8',
      kind: 'price-update',
      title: 'Weekly market summary is ready',
      body: 'See how maize, beans, tomatoes and onions moved across recorded markets this week.',
      createdAt: hoursAgo(120),
      read: true,
      href: '/farmer/dashboard',
    },
  ]
}

function buildSeedComparisons(): SavedComparison[] {
  const maizeRows = compareMarketReturns({
    commodityId: 'maize',
    priceType: 'wholesale',
    period: 'latest',
    marketIds: ['kariakoo', 'mwanjelwa', 'kirumba', 'mafinga', 'morogoro-central'],
    quantity: 30,
    farmRegionId: 'iringa',
  })
  const beansRows = compareMarketReturns({
    commodityId: 'beans',
    priceType: 'wholesale',
    period: 'latest',
    marketIds: ['mwanjelwa', 'mafinga', 'kirumba', 'kariakoo'],
    quantity: 12,
    farmRegionId: 'iringa',
  })
  const bestNet = (rows: typeof maizeRows) =>
    rows.reduce((best, r) => (r.net > best.net ? r : best), rows[0])
  const bestPrice = (rows: typeof maizeRows) =>
    rows.reduce((best, r) => (r.quote.price > best.quote.price ? r : best), rows[0])

  return [
    {
      id: 'cmp-1',
      label: 'Maize · 30 bags from Iringa',
      commodityId: 'maize',
      priceType: 'wholesale',
      marketIds: ['kariakoo', 'mwanjelwa', 'kirumba', 'mafinga', 'morogoro-central'],
      quantity: 30,
      createdAt: hoursAgo(20),
      bestNetMarketId: bestNet(maizeRows).quote.market.id,
      bestNet: bestNet(maizeRows).net,
      bestPriceMarketId: bestPrice(maizeRows).quote.market.id,
      bestPrice: bestPrice(maizeRows).quote.price,
    },
    {
      id: 'cmp-2',
      label: 'Beans · 12 bags from Iringa',
      commodityId: 'beans',
      priceType: 'wholesale',
      marketIds: ['mwanjelwa', 'mafinga', 'kirumba', 'kariakoo'],
      quantity: 12,
      createdAt: hoursAgo(70),
      bestNetMarketId: bestNet(beansRows).quote.market.id,
      bestNet: bestNet(beansRows).net,
      bestPriceMarketId: bestPrice(beansRows).quote.market.id,
      bestPrice: bestPrice(beansRows).quote.price,
    },
  ]
}

function buildSeedCalculations(): SavedCalculation[] {
  const maize = getMarketQuotes('maize', 'wholesale', 'latest').find(
    (q) => q.market.id === 'mwanjelwa'
  )
  const price = maize?.price ?? 64000
  const quantity = 25
  const gross = price * quantity
  const totalCosts = 412000
  return [
    {
      id: 'calc-1',
      label: 'Maize · 25 bags to Mwanjelwa',
      commodityId: 'maize',
      marketId: 'mwanjelwa',
      quantity,
      price,
      gross,
      totalCosts,
      net: gross - totalCosts,
      createdAt: hoursAgo(46),
    },
  ]
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [favoriteCommodities, setFavoriteCommodities] = React.useState<string[]>([
    'maize',
    'beans',
    'tomatoes',
  ])
  const [favoriteMarkets, setFavoriteMarkets] = React.useState<string[]>([
    'mwanjelwa',
    'kariakoo',
    'kirumba',
  ])
  const [savedComparisons, setSavedComparisons] = React.useState<SavedComparison[]>(() =>
    buildSeedComparisons()
  )
  const [savedCalculations, setSavedCalculations] = React.useState<SavedCalculation[]>(() =>
    buildSeedCalculations()
  )
  const [notifications, setNotifications] = React.useState<AppNotification[]>(() =>
    buildSeedNotifications()
  )
  const [notificationPrefs, setNotificationPrefs] = React.useState<NotificationPrefs>({
    priceIncrease: true,
    priceDecrease: true,
    newPrices: true,
    announcements: true,
    channels: { inApp: true, sms: true, email: false },
    frequency: 'instant',
  })
  const [defaultPriceType, setDefaultPriceType] = React.useState<PriceType>('wholesale')

  const value = React.useMemo<AppState>(
    () => ({
      favoriteCommodities,
      favoriteMarkets,
      savedComparisons,
      savedCalculations,
      notifications,
      notificationPrefs,
      defaultPriceType,
      setDefaultPriceType,
      toggleFavoriteCommodity: (id) => {
        let added = false
        setFavoriteCommodities((prev) => {
          if (prev.includes(id)) return prev.filter((c) => c !== id)
          added = true
          return [...prev, id]
        })
        return added
      },
      toggleFavoriteMarket: (id) => {
        let added = false
        setFavoriteMarkets((prev) => {
          if (prev.includes(id)) return prev.filter((m) => m !== id)
          added = true
          return [...prev, id]
        })
        return added
      },
      addComparison: (comparison) => {
        setSavedComparisons((prev) => [
          {
            ...comparison,
            id: `cmp-${Date.now()}`,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ])
      },
      removeComparison: (id) =>
        setSavedComparisons((prev) => prev.filter((comparison) => comparison.id !== id)),
      addCalculation: (calculation) => {
        setSavedCalculations((prev) => [
          {
            ...calculation,
            id: `calc-${Date.now()}`,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ])
      },
      removeCalculation: (id) =>
        setSavedCalculations((prev) => prev.filter((calculation) => calculation.id !== id)),
      markNotificationRead: (id) =>
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, read: true } : n))
        ),
      markAllNotificationsRead: () =>
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true }))),
      setNotificationPrefs,
    }),
    [
      favoriteCommodities,
      favoriteMarkets,
      savedComparisons,
      savedCalculations,
      notifications,
      notificationPrefs,
      defaultPriceType,
    ]
  )

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}

export function useAppState() {
  const context = React.useContext(AppStateContext)
  if (!context) throw new Error('useAppState must be used within AppStateProvider')
  return context
}

export function useUnreadCount() {
  const { notifications } = useAppState()
  return notifications.filter((n) => !n.read).length
}
