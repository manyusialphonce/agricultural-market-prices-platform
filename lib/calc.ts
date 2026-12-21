import {
  getCommodity,
  getMarket,
  getMarketQuotes,
  getRegion,
  type MarketQuote,
  type Period,
  type PriceType,
} from './data'

/** Default demo assumption: TZS 18 per km to move 100 kg of produce. */
export const DEFAULT_TRANSPORT_RATE = 18

export type LatLng = { lat: number; lng: number }

export function haversineKm(a: LatLng, b: LatLng) {
  const R = 6371
  const dLat = ((b.lat - a.lat) * Math.PI) / 180
  const dLng = ((b.lng - a.lng) * Math.PI) / 180
  const lat1 = (a.lat * Math.PI) / 180
  const lat2 = (b.lat * Math.PI) / 180
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export function roadDistanceKm(a: LatLng, b: LatLng) {
  // Straight-line distance scaled to approximate road distance in the prototype.
  return Math.round(haversineKm(a, b) * 1.25)
}

export function distanceFromRegionToMarket(regionId: string, marketId: string) {
  const region = getRegion(regionId)
  const market = getMarket(marketId)
  if (!region || !market) return 0
  return roadDistanceKm(region, market)
}

export type ReturnInput = {
  quantity: number
  price: number
  transportCost: number
  loadingCost: number
  otherCost: number
}

export type ReturnBreakdown = {
  gross: number
  totalCosts: number
  net: number
  netPerUnit: number
  marginPct: number
  costRatioPct: number
}

export function computeReturn(input: ReturnInput): ReturnBreakdown {
  const quantity = Math.max(0, input.quantity || 0)
  const gross = quantity * Math.max(0, input.price || 0)
  const transport = Math.max(0, input.transportCost || 0)
  const loading = Math.max(0, input.loadingCost || 0)
  const other = Math.max(0, input.otherCost || 0)
  const totalCosts = transport + loading + other
  const net = gross - totalCosts
  return {
    gross,
    totalCosts,
    net,
    netPerUnit: quantity > 0 ? net / quantity : 0,
    marginPct: gross > 0 ? (net / gross) * 100 : 0,
    costRatioPct: gross > 0 ? (totalCosts / gross) * 100 : 0,
  }
}

export type MarketOpportunity = {
  quote: MarketQuote
  distanceKm: number
  transportCost: number
  handlingCost: number
  otherCost: number
  totalCosts: number
  gross: number
  net: number
  netPerUnit: number
  marginPct: number
  rank: number
}

export type CompareOptions = {
  commodityId: string
  priceType: PriceType
  period: Period
  marketIds: string[]
  quantity: number
  farmRegionId: string
  otherCost?: number
  transportRate?: number
}

export function compareMarketReturns(options: CompareOptions): MarketOpportunity[] {
  const commodity = getCommodity(options.commodityId)
  const region = getRegion(options.farmRegionId)
  if (!commodity || !region) return []
  const rate = options.transportRate ?? DEFAULT_TRANSPORT_RATE
  const quantity = Math.max(0, options.quantity)
  const otherCost = Math.max(0, options.otherCost ?? 0)

  const quotes = getMarketQuotes(options.commodityId, options.priceType, options.period).filter(
    (q) => options.marketIds.length === 0 || options.marketIds.includes(q.market.id)
  )

  const rows = quotes.map((quote) => {
    const distanceKm = roadDistanceKm(region, quote.market)
    const transportPerUnit = (distanceKm * rate * commodity.unitKg) / 100
    const transportCost = transportPerUnit * quantity
    const handlingCost = quote.market.handlingFee * quantity
    const totalCosts = transportCost + handlingCost + otherCost
    const gross = quote.price * quantity
    const net = gross - totalCosts
    return {
      quote,
      distanceKm,
      transportCost,
      handlingCost,
      otherCost,
      totalCosts,
      gross,
      net,
      netPerUnit: quantity > 0 ? net / quantity : 0,
      marginPct: gross > 0 ? (net / gross) * 100 : 0,
      rank: 0,
    }
  })

  return rows.sort((a, b) => b.net - a.net).map((row, i) => ({ ...row, rank: i + 1 }))
}

export function bestPriceOpportunity(rows: MarketOpportunity[]) {
  return rows.reduce<MarketOpportunity | null>(
    (best, row) => (!best || row.quote.price > best.quote.price ? row : best),
    null
  )
}

export function bestNetOpportunity(rows: MarketOpportunity[]) {
  return rows.reduce<MarketOpportunity | null>(
    (best, row) => (!best || row.net > best.net ? row : best),
    null
  )
}
