/**
 * ShambaPulse price register.
 * Commodity, market, region and price-record master data plus the query helpers
 * used by the farmer and administration portals. All prices are recorded in TZS.
 */

export type PriceType = 'wholesale' | 'retail'
export type RecordStatus = 'verified' | 'pending' | 'rejected'
export type Granularity = 'daily' | 'weekly' | 'monthly'

export type Commodity = {
  id: string
  name: string
  localName: string
  category: string
  unit: string
  unitKg: number
  basePrice: number
  description: string
  image: string
  recentDrift: number
  volatility: number
  seasonality: number[]
}

export type Region = {
  id: string
  name: string
  districts: string[]
  lat: number
  lng: number
}

export type Market = {
  id: string
  name: string
  regionId: string
  district: string
  type: 'urban' | 'assembly' | 'border'
  lat: number
  lng: number
  handlingFee: number
  weeklyVolumeTons: number
  status: 'active' | 'inactive'
  commodities: string[]
  description: string
}

export type PriceRecord = {
  id: string
  commodityId: string
  marketId: string
  priceType: PriceType
  price: number
  unit: string
  dayIndex: number
  observedAt: string
  status: RecordStatus
  source: string
  note?: string
  verifiedAt?: string
  verifiedBy?: string
}

export const DEMO_NOW = new Date('2026-12-21T08:30:00+03:00')
export const HISTORY_DAYS = 180

export const PRICE_SOURCES = [
  'Market survey',
  'Field officer',
  'Market committee',
  'SMS report',
  'Trader report',
]

export const COMMODITY_CATEGORIES = ['Cereals', 'Legumes', 'Horticulture', 'Oilseeds', 'Cash crops']

export const COMMODITIES: Commodity[] = [
  {
    id: 'maize',
    name: 'Maize',
    localName: 'Mahindi',
    category: 'Cereals',
    unit: '90 kg bag',
    unitKg: 90,
    basePrice: 62000,
    description: 'White and yellow maize traded in 90 kg bags, the staple cereal across Tanzania.',
    image: '/images/crop-maize.png',
    recentDrift: 0.045,
    volatility: 0.028,
    seasonality: [1.1, 1.12, 1.08, 1.02, 0.95, 0.88, 0.85, 0.87, 0.92, 0.97, 1.02, 1.07],
  },
  {
    id: 'rice',
    name: 'Rice',
    localName: 'Mchele',
    category: 'Cereals',
    unit: '25 kg bag',
    unitKg: 25,
    basePrice: 74000,
    description: 'Locally grown aromatic rice sold in 25 kg bags from Morogoro, Mbeya and Mwanza.',
    image: '/images/crop-rice.png',
    recentDrift: -0.012,
    volatility: 0.022,
    seasonality: [1.08, 1.1, 1.06, 1.02, 0.98, 0.94, 0.92, 0.94, 0.97, 1.0, 1.03, 1.06],
  },
  {
    id: 'beans',
    name: 'Beans',
    localName: 'Maharage',
    category: 'Legumes',
    unit: '100 kg bag',
    unitKg: 100,
    basePrice: 168000,
    description: 'Red and yellow kidney beans from the Southern Highlands, packed in 100 kg bags.',
    image: '/images/crop-beans.png',
    recentDrift: 0.026,
    volatility: 0.032,
    seasonality: [1.12, 1.14, 1.1, 1.04, 0.96, 0.9, 0.88, 0.9, 0.94, 0.99, 1.04, 1.09],
  },
  {
    id: 'tomatoes',
    name: 'Tomatoes',
    localName: 'Nyanya',
    category: 'Horticulture',
    unit: '20 kg crate',
    unitKg: 20,
    basePrice: 36000,
    description: 'Fresh tomatoes in 20 kg crates, highly perishable with the most volatile prices.',
    image: '/images/crop-tomatoes.png',
    recentDrift: -0.055,
    volatility: 0.06,
    seasonality: [0.95, 0.92, 0.96, 1.0, 1.04, 1.08, 1.06, 1.0, 0.96, 0.95, 1.0, 1.05],
  },
  {
    id: 'onions',
    name: 'Onions',
    localName: 'Vitunguu',
    category: 'Horticulture',
    unit: '25 kg bag',
    unitKg: 25,
    basePrice: 48000,
    description: 'Red and yellow onions traded in 25 kg mesh bags from Singida, Manyara and Iringa.',
    image: '/images/crop-onions.png',
    recentDrift: 0.032,
    volatility: 0.04,
    seasonality: [1.06, 1.08, 1.04, 1.0, 0.96, 0.92, 0.9, 0.92, 0.96, 1.0, 1.04, 1.05],
  },
  {
    id: 'sesame',
    name: 'Sesame',
    localName: 'Ufuta',
    category: 'Oilseeds',
    unit: '100 kg bag',
    unitKg: 100,
    basePrice: 205000,
    description: 'Export-grade sesame seed sold in 100 kg bags from Dodoma, Morogoro and Ruvuma.',
    image: '/images/crop-sesame.png',
    recentDrift: 0.038,
    volatility: 0.026,
    seasonality: [1.05, 1.07, 1.06, 1.03, 0.99, 0.95, 0.93, 0.94, 0.97, 1.0, 1.03, 1.04],
  },
  {
    id: 'sunflower',
    name: 'Sunflower',
    localName: 'Alizeti',
    category: 'Oilseeds',
    unit: '100 kg bag',
    unitKg: 100,
    basePrice: 98000,
    description: 'Sunflower seed for cooking-oil milling, traded in 100 kg bags.',
    image: '/images/crop-sunflower.png',
    recentDrift: -0.018,
    volatility: 0.03,
    seasonality: [1.06, 1.08, 1.05, 1.02, 0.98, 0.94, 0.91, 0.92, 0.95, 1.0, 1.04, 1.06],
  },
  {
    id: 'coffee',
    name: 'Coffee',
    localName: 'Kahawa',
    category: 'Cash crops',
    unit: '60 kg bag',
    unitKg: 60,
    basePrice: 520000,
    description: 'Arabica parchment coffee in 60 kg bags from Mbeya, Iringa, Kilimanjaro and Arusha.',
    image: '/images/crop-coffee.png',
    recentDrift: 0.021,
    volatility: 0.02,
    seasonality: [0.98, 1.0, 1.02, 1.04, 1.06, 1.08, 1.09, 1.08, 1.05, 1.02, 0.99, 0.97],
  },
]

export const REGIONS: Region[] = [
  {
    id: 'dar-es-salaam',
    name: 'Dar es Salaam',
    districts: ['Ilala', 'Kinondoni', 'Temeke', 'Ubungo', 'Kigamboni'],
    lat: -6.7924,
    lng: 39.2083,
  },
  {
    id: 'morogoro',
    name: 'Morogoro',
    districts: ['Morogoro Urban', 'Kilosa', 'Mvomero', 'Gairo'],
    lat: -6.8278,
    lng: 37.6591,
  },
  {
    id: 'dodoma',
    name: 'Dodoma',
    districts: ['Dodoma Urban', 'Chamwino', 'Kondoa', 'Kongwa'],
    lat: -6.163,
    lng: 35.7516,
  },
  {
    id: 'mbeya',
    name: 'Mbeya',
    districts: ['Mbeya City', 'Mbeya District', 'Mbarali', 'Chunya'],
    lat: -8.9094,
    lng: 33.4608,
  },
  {
    id: 'iringa',
    name: 'Iringa',
    districts: ['Iringa Urban', 'Mufindi', 'Kilolo', 'Iringa District'],
    lat: -7.7663,
    lng: 35.692,
  },
  {
    id: 'mwanza',
    name: 'Mwanza',
    districts: ['Ilemela', 'Nyamagana', 'Misungwi', 'Sengerema'],
    lat: -2.5164,
    lng: 32.9175,
  },
  {
    id: 'arusha',
    name: 'Arusha',
    districts: ['Arusha City', 'Arusha District', 'Monduli', 'Karatu'],
    lat: -3.3869,
    lng: 36.683,
  },
  {
    id: 'kilimanjaro',
    name: 'Kilimanjaro',
    districts: ['Moshi Municipal', 'Moshi District', 'Hai', 'Siha'],
    lat: -3.3347,
    lng: 37.3401,
  },
  {
    id: 'tanga',
    name: 'Tanga',
    districts: ['Tanga City', 'Muheza', 'Korogwe', 'Handeni'],
    lat: -5.0689,
    lng: 39.0988,
  },
  {
    id: 'ruvuma',
    name: 'Ruvuma',
    districts: ['Songea Urban', 'Songea District', 'Mbinga', 'Namtumbo'],
    lat: -10.6833,
    lng: 35.65,
  },
  {
    id: 'manyara',
    name: 'Manyara',
    districts: ['Babati Town', 'Babati District', 'Mbulu', 'Hanang'],
    lat: -4.2136,
    lng: 35.7478,
  },
  {
    id: 'njombe',
    name: 'Njombe',
    districts: ['Njombe Town', 'Makambako', 'Wangingombe', 'Ludewa'],
    lat: -9.3333,
    lng: 34.7667,
  },
  {
    id: 'pwani',
    name: 'Pwani',
    districts: ['Kibaha Town', 'Bagamoyo', 'Kisarawe', 'Mkuranga'],
    lat: -6.7667,
    lng: 38.9167,
  },
  {
    id: 'singida',
    name: 'Singida',
    districts: ['Singida Urban', 'Ikungi', 'Manyoni', 'Mkalama'],
    lat: -4.8167,
    lng: 34.75,
  },
  {
    id: 'tabora',
    name: 'Tabora',
    districts: ['Tabora Urban', 'Urambo', 'Igunga', 'Nzega'],
    lat: -5.0167,
    lng: 32.8,
  },
  {
    id: 'kagera',
    name: 'Kagera',
    districts: ['Bukoba Municipal', 'Muleba', 'Karagwe', 'Missenyi'],
    lat: -1.3317,
    lng: 31.8122,
  },
]

export const MARKETS: Market[] = [
  {
    id: 'kariakoo',
    name: 'Kariakoo Market',
    regionId: 'dar-es-salaam',
    district: 'Ilala',
    type: 'urban',
    lat: -6.818,
    lng: 39.279,
    handlingFee: 2500,
    weeklyVolumeTons: 1850,
    status: 'active',
    commodities: ['maize', 'rice', 'beans', 'tomatoes', 'onions', 'sesame', 'sunflower'],
    description: 'Tanzania’s largest wholesale hub, supplying retailers across Dar es Salaam and beyond.',
  },
  {
    id: 'tandale',
    name: 'Tandale Market',
    regionId: 'dar-es-salaam',
    district: 'Kinondoni',
    type: 'urban',
    lat: -6.779,
    lng: 39.253,
    handlingFee: 2000,
    weeklyVolumeTons: 620,
    status: 'active',
    commodities: ['maize', 'rice', 'beans', 'tomatoes', 'onions', 'sesame'],
    description: 'Busy neighbourhood market serving Kinondoni households and small retailers.',
  },
  {
    id: 'mbagala',
    name: 'Mbagala Market',
    regionId: 'dar-es-salaam',
    district: 'Temeke',
    type: 'urban',
    lat: -6.897,
    lng: 39.261,
    handlingFee: 2000,
    weeklyVolumeTons: 540,
    status: 'active',
    commodities: ['maize', 'rice', 'beans', 'tomatoes', 'onions', 'sunflower'],
    description: 'Fast-growing market on the southern corridor of Dar es Salaam.',
  },
  {
    id: 'morogoro-central',
    name: 'Morogoro Central Market',
    regionId: 'morogoro',
    district: 'Morogoro Urban',
    type: 'urban',
    lat: -6.823,
    lng: 37.664,
    handlingFee: 1500,
    weeklyVolumeTons: 780,
    status: 'active',
    commodities: ['maize', 'rice', 'beans', 'tomatoes', 'onions', 'sesame', 'sunflower'],
    description: 'Regional collection and distribution market on the A7 highway to Dar es Salaam.',
  },
  {
    id: 'kilosa',
    name: 'Kilosa Market',
    regionId: 'morogoro',
    district: 'Kilosa',
    type: 'assembly',
    lat: -6.833,
    lng: 36.988,
    handlingFee: 1200,
    weeklyVolumeTons: 260,
    status: 'active',
    commodities: ['maize', 'rice', 'beans', 'sesame', 'sunflower'],
    description: 'Rural assembly market where village traders consolidate grain for regional buyers.',
  },
  {
    id: 'dodoma-central',
    name: 'Dodoma Central Market',
    regionId: 'dodoma',
    district: 'Dodoma Urban',
    type: 'urban',
    lat: -6.175,
    lng: 35.742,
    handlingFee: 1500,
    weeklyVolumeTons: 520,
    status: 'active',
    commodities: ['maize', 'beans', 'onions', 'sesame', 'sunflower', 'tomatoes'],
    description: 'Central hub for grain, oilseeds and onions from the central zone.',
  },
  {
    id: 'mwanjelwa',
    name: 'Mwanjelwa Market',
    regionId: 'mbeya',
    district: 'Mbeya City',
    type: 'urban',
    lat: -8.9,
    lng: 33.46,
    handlingFee: 1600,
    weeklyVolumeTons: 690,
    status: 'active',
    commodities: ['maize', 'rice', 'beans', 'onions', 'sunflower', 'coffee'],
    description: 'Gateway market for Southern Highlands produce heading to Dar es Salaam and Zambia.',
  },
  {
    id: 'mafinga',
    name: 'Mafinga Market',
    regionId: 'iringa',
    district: 'Mufindi',
    type: 'assembly',
    lat: -8.1333,
    lng: 35.2833,
    handlingFee: 1300,
    weeklyVolumeTons: 310,
    status: 'active',
    commodities: ['maize', 'beans', 'sunflower', 'coffee'],
    description: 'Tea and maize belt assembly market on the Iringa–Mbeya corridor.',
  },
  {
    id: 'kirumba',
    name: 'Kirumba Market',
    regionId: 'mwanza',
    district: 'Ilemela',
    type: 'urban',
    lat: -2.51,
    lng: 32.9,
    handlingFee: 1800,
    weeklyVolumeTons: 910,
    status: 'active',
    commodities: ['maize', 'rice', 'beans', 'tomatoes', 'onions', 'sesame', 'sunflower'],
    description: 'Largest market in the Lake Zone, serving Mwanza and cross-border traders.',
  },
  {
    id: 'soko-kuu',
    name: 'Soko Kuu Market',
    regionId: 'arusha',
    district: 'Arusha City',
    type: 'urban',
    lat: -3.387,
    lng: 36.683,
    handlingFee: 2000,
    weeklyVolumeTons: 640,
    status: 'active',
    commodities: ['maize', 'beans', 'tomatoes', 'onions', 'coffee'],
    description: 'Northern tourism-belt market with strong demand for fresh produce and coffee.',
  },
  {
    id: 'moshi-central',
    name: 'Moshi Central Market',
    regionId: 'kilimanjaro',
    district: 'Moshi Municipal',
    type: 'urban',
    lat: -3.335,
    lng: 37.34,
    handlingFee: 1600,
    weeklyVolumeTons: 470,
    status: 'active',
    commodities: ['maize', 'beans', 'rice', 'tomatoes', 'onions', 'coffee'],
    description: 'Kilimanjaro’s main market for coffee, cereals and horticultural produce.',
  },
  {
    id: 'songea-central',
    name: 'Songea Central Market',
    regionId: 'ruvuma',
    district: 'Songea Urban',
    type: 'assembly',
    lat: -10.68,
    lng: 35.65,
    handlingFee: 1400,
    weeklyVolumeTons: 240,
    status: 'active',
    commodities: ['maize', 'beans', 'sesame', 'sunflower'],
    description: 'Southern assembly market connecting Ruvuma farmers to Mbeya and Dar es Salaam buyers.',
  },
]

const COMMODITY_MAP = new Map(COMMODITIES.map((c) => [c.id, c]))
const MARKET_MAP = new Map(MARKETS.map((m) => [m.id, m]))
const REGION_MAP = new Map(REGIONS.map((r) => [r.id, r]))

export function getCommodity(id: string) {
  return COMMODITY_MAP.get(id)
}
export function getMarket(id: string) {
  return MARKET_MAP.get(id)
}
export function getRegion(id: string) {
  return REGION_MAP.get(id)
}
export function getMarketRegion(market: Market) {
  return REGION_MAP.get(market.regionId)!
}

/* ------------------------------------------------------------------ */
/* Deterministic price generation                                      */
/* ------------------------------------------------------------------ */

function hashString(str: string) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function seededRandom(key: string) {
  return mulberry32(hashString(key))()
}

const BASE_DATE_UTC = Date.UTC(2026, 11, 21)

export function dayToDate(dayIndex: number) {
  return new Date(BASE_DATE_UTC - (HISTORY_DAYS - 1 - dayIndex) * 86400000)
}

export function dayToIsoDate(dayIndex: number) {
  const d = dayToDate(dayIndex)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
    d.getUTCDate()
  ).padStart(2, '0')}`
}

/** Whole days between an observation timestamp and the price register reference date (21 Dec 2026). */
export function demoDaysAgo(iso: string) {
  const observed = new Date(`${iso.slice(0, 10)}T00:00:00Z`).getTime()
  const today = Date.UTC(2026, 11, 21)
  return Math.max(0, Math.round((today - observed) / 86400000))
}

const TODAY_INDEX = HISTORY_DAYS - 1

type Grid = Record<string, Record<string, Record<PriceType, PriceRecord[]>>>

function buildPriceData() {
  const grid: Grid = {}
  const all: PriceRecord[] = []
  const marketTier: Record<Market['type'], number> = { urban: 1.035, assembly: 0.955, border: 1.0 }

  for (const commodity of COMMODITIES) {
    grid[commodity.id] = {}
    for (const market of MARKETS) {
      if (!market.commodities.includes(commodity.id)) continue
      grid[commodity.id][market.id] = { wholesale: [], retail: [] }

      const marketOffset = (seededRandom(`${commodity.id}:${market.id}:offset`) - 0.5) * 0.07
      const hubBonus = market.id === 'kariakoo' ? 0.05 : 0
      const marketFactor = marketTier[market.type] + marketOffset + hubBonus
      const phase = seededRandom(`${commodity.id}:phase`) * 14
      const cycleLen = 11 + seededRandom(`${commodity.id}:cycleLen`) * 9

      for (let day = 0; day < HISTORY_DAYS; day++) {
        const date = dayToDate(day)
        const month = date.getUTCMonth()
        const seasonal = commodity.seasonality[month]
        const trend = 1 + 0.05 * ((day - HISTORY_DAYS / 2) / 365)
        const cycle = 1 + 0.028 * Math.sin((day + phase) / cycleLen)
        const driftWindow = Math.max(0, (day - (HISTORY_DAYS - 24)) / 23)
        const drift = 1 + commodity.recentDrift * driftWindow

        const noiseRand = mulberry32(hashString(`${commodity.id}:${market.id}:${day}`))
        const noise = 1 + (noiseRand() - 0.5) * commodity.volatility * 2
        const weekendDip =
          date.getUTCDay() === 0 && (commodity.id === 'tomatoes' || commodity.id === 'onions')
            ? 0.97
            : 1

        const wholesaleRaw =
          commodity.basePrice * seasonal * trend * cycle * drift * marketFactor * noise * weekendDip
        const wholesale = Math.round(wholesaleRaw / 100) * 100

        const retailFactor = 1.16 + noiseRand() * 0.09
        const retail = Math.round((wholesale * retailFactor) / 100) * 100

        const hour = 6 + Math.floor(noiseRand() * 4)
        const minute = Math.floor(noiseRand() * 60)
        const observedAt = `${dayToIsoDate(day)}T${String(hour).padStart(2, '0')}:${String(
          minute
        ).padStart(2, '0')}:00+03:00`

        const recRand = seededRandom(`${commodity.id}:${market.id}:${day}:status`)
        let status: RecordStatus = 'verified'
        if (day >= HISTORY_DAYS - 4 && recRand < 0.14) status = 'pending'
        else if (day < HISTORY_DAYS - 4 && day >= HISTORY_DAYS - 30 && recRand > 0.985)
          status = 'rejected'

        const sourceIdx = Math.floor(seededRandom(`${commodity.id}:${market.id}:${day}:src`) * 5)
        const source = PRICE_SOURCES[sourceIdx]

        const makeRecord = (priceType: PriceType, price: number): PriceRecord => {
          const record: PriceRecord = {
            id: `${commodity.id}-${market.id}-${priceType}-${day}`,
            commodityId: commodity.id,
            marketId: market.id,
            priceType,
            price,
            unit: commodity.unit,
            dayIndex: day,
            observedAt,
            status,
            source,
          }
          if (status !== 'pending') {
            record.verifiedAt = observedAt
            record.verifiedBy = status === 'verified' ? 'Grace Mushi' : 'Daniel Kessy'
          }
          if (status === 'rejected') record.note = 'Price outside expected range — flagged for re-survey.'
          if (status === 'pending' && priceType === 'wholesale' && recRand > 0.08) {
            record.note = 'Submitted by field officer, awaiting review.'
          }
          return record
        }

        const wholesaleRecord = makeRecord('wholesale', wholesale)
        const retailRecord = makeRecord('retail', retail)
        grid[commodity.id][market.id].wholesale.push(wholesaleRecord)
        grid[commodity.id][market.id].retail.push(retailRecord)
        all.push(wholesaleRecord, retailRecord)
      }
    }
  }

  all.sort((a, b) => b.dayIndex - a.dayIndex || a.id.localeCompare(b.id))
  return { grid, all }
}

const PRICE_DATA = buildPriceData()
const PRICE_GRID = PRICE_DATA.grid

export const ALL_RECORDS: PriceRecord[] = PRICE_DATA.all

function getSeriesRecords(commodityId: string, marketId: string, priceType: PriceType) {
  return PRICE_GRID[commodityId]?.[marketId]?.[priceType] ?? []
}

function findLatestVerified(
  commodityId: string,
  marketId: string,
  priceType: PriceType,
  endDay: number = TODAY_INDEX
) {
  const records = getSeriesRecords(commodityId, marketId, priceType)
  for (let day = endDay; day >= Math.max(0, endDay - 12); day--) {
    const record = records[day]
    if (record && record.status === 'verified') return record
  }
  return records[endDay]
}

function averageVerified(
  commodityId: string,
  marketId: string,
  priceType: PriceType,
  fromDay: number,
  toDay: number
) {
  const records = getSeriesRecords(commodityId, marketId, priceType)
  let sum = 0
  let count = 0
  for (let day = Math.max(0, fromDay); day <= Math.min(TODAY_INDEX, toDay); day++) {
    const record = records[day]
    if (record && record.status !== 'rejected') {
      sum += record.price
      count++
    }
  }
  return count ? sum / count : 0
}

export type Period = 'latest' | '7d' | '30d'

export type MarketQuote = {
  market: Market
  regionName: string
  price: number
  changePct: number
  observedAt: string
  verified: boolean
  status: RecordStatus
  source: string
  low30: number
  high30: number
}

export function getMarketQuotes(
  commodityId: string,
  priceType: PriceType = 'wholesale',
  period: Period = 'latest'
): MarketQuote[] {
  const commodity = COMMODITY_MAP.get(commodityId)
  if (!commodity) return []

  const quotes: MarketQuote[] = []
  for (const market of MARKETS) {
    if (!market.commodities.includes(commodityId)) continue
    const records = getSeriesRecords(commodityId, market.id, priceType)
    if (!records.length) continue

    let price = 0
    let previous = 0
    const latest = findLatestVerified(commodityId, market.id, priceType)
    if (period === 'latest') {
      price = latest.price
      const prior = findLatestVerified(
        commodityId,
        market.id,
        priceType,
        Math.max(0, TODAY_INDEX - 7)
      )
      previous = prior.price
    } else {
      const windowDays = period === '7d' ? 7 : 30
      price = averageVerified(
        commodityId,
        market.id,
        priceType,
        TODAY_INDEX - windowDays + 1,
        TODAY_INDEX
      )
      previous = averageVerified(
        commodityId,
        market.id,
        priceType,
        TODAY_INDEX - windowDays * 2 + 1,
        TODAY_INDEX - windowDays
      )
    }

    const changePct = previous ? ((price - previous) / previous) * 100 : 0
    let low = Infinity
    let high = -Infinity
    for (let day = TODAY_INDEX - 29; day <= TODAY_INDEX; day++) {
      const record = records[day]
      if (!record || record.status === 'rejected') continue
      low = Math.min(low, record.price)
      high = Math.max(high, record.price)
    }

    quotes.push({
      market,
      regionName: REGION_MAP.get(market.regionId)?.name ?? '',
      price: Math.round(price),
      changePct,
      observedAt: latest.observedAt,
      verified: latest.status === 'verified',
      status: latest.status,
      source: latest.source,
      low30: Math.round(low),
      high30: Math.round(high),
    })
  }

  return quotes.sort((a, b) => b.price - a.price)
}

export type CommoditySummary = {
  commodity: Commodity
  avg: number
  min: number
  max: number
  minMarket: Market
  maxMarket: Market
  changePct: number
  updatedAt: string
  marketCount: number
}

export function getCommoditySummary(
  commodityId: string,
  priceType: PriceType = 'wholesale'
): CommoditySummary | null {
  const commodity = COMMODITY_MAP.get(commodityId)
  if (!commodity) return null
  const quotes = getMarketQuotes(commodityId, priceType, 'latest')
  if (!quotes.length) return null

  const avg = quotes.reduce((sum, q) => sum + q.price, 0) / quotes.length
  const highest = quotes[0]
  const lowest = quotes[quotes.length - 1]

  // 7-day national change weighted by market coverage
  const nowAvg =
    quotes.reduce((sum, q) => {
      const latest = findLatestVerified(commodityId, q.market.id, priceType)
      return sum + latest.price
    }, 0) / quotes.length
  const prevAvg =
    quotes.reduce((sum, q) => {
      const prior = findLatestVerified(
        commodityId,
        q.market.id,
        priceType,
        Math.max(0, TODAY_INDEX - 7)
      )
      return sum + prior.price
    }, 0) / quotes.length

  return {
    commodity,
    avg: Math.round(avg),
    min: lowest.price,
    max: highest.price,
    minMarket: lowest.market,
    maxMarket: highest.market,
    changePct: prevAvg ? ((nowAvg - prevAvg) / prevAvg) * 100 : 0,
    updatedAt: highest.observedAt,
    marketCount: quotes.length,
  }
}

export function getAllCommoditySummaries(priceType: PriceType = 'wholesale') {
  return COMMODITIES.map((c) => getCommoditySummary(c.id, priceType)).filter(
    (s): s is CommoditySummary => Boolean(s)
  )
}

/* ------------------------------------------------------------------ */
/* Time series                                                         */
/* ------------------------------------------------------------------ */

export type SeriesPoint = { date: string; label: string; value: number }

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function shortDayLabel(dayIndex: number) {
  const d = dayToDate(dayIndex)
  return `${d.getUTCDate()} ${MONTH_SHORT[d.getUTCMonth()]}`
}

export function isoDateToDayIndex(iso: string) {
  const parsed = new Date(`${iso.slice(0, 10)}T00:00:00Z`).getTime()
  if (Number.isNaN(parsed)) return TODAY_INDEX
  const day = TODAY_INDEX - Math.round((Date.UTC(2026, 11, 21) - parsed) / 86400000)
  return Math.min(TODAY_INDEX, Math.max(0, day))
}

export const DATASET_FIRST_DATE = dayToIsoDate(0)
export const DATASET_LAST_DATE = dayToIsoDate(TODAY_INDEX)

function dailyValues(
  commodityId: string,
  marketIds: string[] | null,
  priceType: PriceType,
  days: number,
  endDay: number = TODAY_INDEX
) {
  const marketList = marketIds?.length
    ? marketIds
    : MARKETS.filter((m) => m.commodities.includes(commodityId)).map((m) => m.id)

  const clampedEnd = Math.min(TODAY_INDEX, Math.max(0, endDay))
  const raw: { day: number; value: number | null }[] = []
  for (let day = Math.max(0, clampedEnd - days + 1); day <= clampedEnd; day++) {
    let sum = 0
    let count = 0
    for (const marketId of marketList) {
      const record = getSeriesRecords(commodityId, marketId, priceType)[day]
      if (record && record.status !== 'rejected') {
        sum += record.price
        count++
      }
    }
    raw.push({ day, value: count ? sum / count : null })
  }

  // Forward-fill then back-fill missing or rejected days so every market series
  // keeps the same number of points and charts stay aligned.
  let last: number | null = null
  for (const point of raw) {
    if (point.value !== null) last = point.value
    else if (last !== null) point.value = last
  }
  let next: number | null = null
  for (let i = raw.length - 1; i >= 0; i--) {
    if (raw[i].value !== null) next = raw[i].value
    else if (next !== null) raw[i].value = next
  }

  return raw
    .filter((point): point is { day: number; value: number } => point.value !== null)
    .map((point) => ({ day: point.day, value: point.value }))
}

export function getSeries(
  commodityId: string,
  marketIds: string[] | null,
  priceType: PriceType,
  days: number,
  granularity: Granularity = 'daily',
  endDay: number = TODAY_INDEX
): SeriesPoint[] {
  const daily = dailyValues(commodityId, marketIds, priceType, days, endDay)
  if (granularity === 'daily') {
    return daily.map((d) => ({
      date: dayToIsoDate(d.day),
      label: shortDayLabel(d.day),
      value: Math.round(d.value),
    }))
  }

  if (granularity === 'weekly') {
    const points: SeriesPoint[] = []
    for (let end = daily.length - 1; end >= 0; end -= 7) {
      const start = Math.max(0, end - 6)
      const bucket = daily.slice(start, end + 1)
      const avg = bucket.reduce((sum, d) => sum + d.value, 0) / bucket.length
      const lastDay = bucket[bucket.length - 1].day
      points.unshift({
        date: dayToIsoDate(lastDay),
        label: shortDayLabel(lastDay),
        value: Math.round(avg),
      })
    }
    return points
  }

  // monthly
  const buckets = new Map<string, { total: number; count: number; lastDay: number }>()
  for (const d of daily) {
    const date = dayToDate(d.day)
    const key = `${date.getUTCFullYear()}-${date.getUTCMonth()}`
    const bucket = buckets.get(key) ?? { total: 0, count: 0, lastDay: d.day }
    bucket.total += d.value
    bucket.count++
    bucket.lastDay = d.day
    buckets.set(key, bucket)
  }
  return Array.from(buckets.entries()).map(([key, bucket]) => {
    const [, monthStr] = key.split('-')
    const month = Number(monthStr)
    return {
      date: dayToIsoDate(bucket.lastDay),
      label: MONTH_SHORT[month],
      value: Math.round(bucket.total / bucket.count),
    }
  })
}

export function getComparisonSeries(
  commodityId: string,
  marketIds: string[],
  priceType: PriceType,
  days: number,
  granularity: Granularity,
  endDay: number = TODAY_INDEX
) {
  const perMarket = marketIds.map((id) => ({
    id,
    name: MARKET_MAP.get(id)?.name ?? id,
    points: getSeries(commodityId, [id], priceType, days, granularity, endDay),
  }))
  const length = perMarket[0]?.points.length ?? 0
  const rows = Array.from({ length }, (_, i) => {
    const values: Record<string, number> = {}
    for (const series of perMarket) {
      const point = series.points[i]
      if (point) values[series.id] = point.value
    }
    const base = perMarket[0]?.points[i]
    return { date: base?.date ?? '', label: base?.label ?? '', values }
  })
  return { rows, series: perMarket.map(({ id, name }) => ({ id, name })) }
}

/* ------------------------------------------------------------------ */
/* Admin helpers                                                       */
/* ------------------------------------------------------------------ */

export function getRecentRecords(limit = 12) {
  return ALL_RECORDS.slice(0, limit).map((record) => ({
    ...record,
    commodity: COMMODITY_MAP.get(record.commodityId)!,
    market: MARKET_MAP.get(record.marketId)!,
    regionName: REGION_MAP.get(MARKET_MAP.get(record.marketId)!.regionId)?.name ?? '',
  }))
}

export function getPendingRecords() {
  return ALL_RECORDS.filter((r) => r.status === 'pending')
    .slice(0, 120)
    .map((record) => ({
      ...record,
      commodity: COMMODITY_MAP.get(record.commodityId)!,
      market: MARKET_MAP.get(record.marketId)!,
      regionName: REGION_MAP.get(MARKET_MAP.get(record.marketId)!.regionId)?.name ?? '',
    }))
}

export function getCollectionActivity(days = 14) {
  const points: { date: string; label: string; submitted: number; verified: number }[] = []
  for (let day = TODAY_INDEX - days + 1; day <= TODAY_INDEX; day++) {
    const date = dayToDate(day)
    const rand = mulberry32(hashString(`activity:${day}`))
    const base = date.getUTCDay() === 0 ? 96 : 138
    const submitted = Math.round(base - rand() * 16)
    const verified = Math.round(submitted * (0.86 + rand() * 0.08))
    points.push({
      date: dayToIsoDate(day),
      label: shortDayLabel(day),
      submitted,
      verified,
    })
  }
  return points
}

export function getMarketCoverage() {
  return REGIONS.map((region) => {
    const markets = MARKETS.filter((m) => m.regionId === region.id)
    const commodities = new Set(markets.flatMap((m) => m.commodities))
    return {
      region,
      marketCount: markets.length,
      commodityCount: commodities.size,
      volume: markets.reduce((sum, m) => sum + m.weeklyVolumeTons, 0),
    }
  })
    .filter((r) => r.marketCount > 0)
    .sort((a, b) => b.volume - a.volume)
}

/* ------------------------------------------------------------------ */
/* People & activity                                                   */
/* ------------------------------------------------------------------ */

export type Farmer = {
  id: string
  name: string
  phone: string
  email: string
  regionId: string
  district: string
  commodityIds: string[]
  joinedAt: string
  status: 'active' | 'suspended'
  role: 'Farmer' | 'Contributor'
  lastActiveAt: string
  submissions: number
  permissions: { priceAlerts: boolean; smsAlerts: boolean; submitPrices: boolean }
}

export const CURRENT_FARMER = {
  id: 'FRM-1001',
  name: 'Amina Mwakyusa',
  phone: '+255 754 218 640',
  email: 'amina.mwakyusa@example.co.tz',
  regionId: 'iringa',
  district: 'Mufindi',
  commodityIds: ['maize', 'beans', 'tomatoes'],
}

const FARMER_NAMES = [
  'Amina Mwakyusa',
  'Joseph Mwakalinga',
  'Neema Kimaro',
  'Hamisi Msuya',
  'Rehema Mwenda',
  'Baraka Mhando',
  'Zainabu Juma',
  'Emmanuel Massawe',
  'Fatuma Ally',
  'Peter Sanga',
  'Grace Mbise',
  'Issa Mkwawa',
  'Halima Mkony',
  'Daniel Kessy',
  'Upendo Mwinyi',
  'Rajabu Mwamba',
  'Esther Nkya',
  'Musa Lyimo',
  'Salma Rajabu',
  'Frank Mtega',
  'Happiness Mwita',
  'Ally Shabani',
  'Christina Mushi',
  'Iddi Mwenda',
]

function buildFarmers(): Farmer[] {
  return FARMER_NAMES.map((name, i) => {
    if (i === 0) {
      return {
        id: CURRENT_FARMER.id,
        name: CURRENT_FARMER.name,
        phone: CURRENT_FARMER.phone,
        email: CURRENT_FARMER.email,
        regionId: CURRENT_FARMER.regionId,
        district: CURRENT_FARMER.district,
        commodityIds: [...CURRENT_FARMER.commodityIds],
        joinedAt: '2026-03-14T09:00:00+03:00',
        status: 'active' as const,
        role: 'Farmer' as const,
        lastActiveAt: new Date(DEMO_NOW.getTime() - 3600000).toISOString(),
        submissions: 2,
        permissions: { priceAlerts: true, smsAlerts: true, submitPrices: false },
      }
    }
    const rand = mulberry32(hashString(`farmer:${name}`))
    const region = REGIONS[Math.floor(rand() * 10)]
    const district = region.districts[Math.floor(rand() * region.districts.length)]
    const firstCrop = Math.floor(rand() * COMMODITIES.length)
    const secondCrop = (firstCrop + 1 + Math.floor(rand() * 3)) % COMMODITIES.length
    const commodityIds = Array.from(
      new Set([COMMODITIES[firstCrop].id, COMMODITIES[secondCrop].id])
    )
    const joinedDaysAgo = 20 + Math.floor(rand() * 500)
    const lastActiveHoursAgo = Math.floor(rand() * 96)
    const suspended = i === 6 || i === 17
    const contributor = i % 5 === 2
    const slug = name.toLowerCase().replace(/[^a-z]+/g, '.')
    const phoneSuffix = String(100000 + Math.floor(rand() * 899999))
    return {
      id: `FRM-${String(1041 + i)}`,
      name,
      phone: `+255 7${Math.floor(rand() * 3) + 1} ${phoneSuffix.slice(0, 3)} ${phoneSuffix.slice(3)}`,
      email: `${slug}@example.co.tz`,
      regionId: region.id,
      district,
      commodityIds,
      joinedAt: new Date(DEMO_NOW.getTime() - joinedDaysAgo * 86400000).toISOString(),
      status: suspended ? 'suspended' : 'active',
      role: contributor ? 'Contributor' : 'Farmer',
      lastActiveAt: new Date(DEMO_NOW.getTime() - lastActiveHoursAgo * 3600000).toISOString(),
      submissions: contributor ? 4 + Math.floor(rand() * 40) : Math.floor(rand() * 3),
      permissions: {
        priceAlerts: rand() > 0.12,
        smsAlerts: rand() > 0.35,
        submitPrices: contributor,
      },
    }
  })
}

export const FARMERS: Farmer[] = buildFarmers()

export type ActivityItem = {
  id: string
  title: string
  detail: string
  time: string
  kind: 'price' | 'verification' | 'announcement' | 'account'
}

export const ADMIN_ACTIVITIES: ActivityItem[] = [
  {
    id: 'a1',
    title: 'Price record reviewed',
    detail: 'Kariakoo Market · Maize (wholesale) · 90 kg bag',
    time: '2026-12-21T07:55:00+03:00',
    kind: 'verification',
  },
  {
    id: 'a2',
    title: 'New price submission rejected',
    detail: 'Kirumba Market · Tomatoes · outside expected range',
    time: '2026-12-21T07:20:00+03:00',
    kind: 'verification',
  },
  {
    id: 'a3',
    title: 'Market profile updated',
    detail: 'Mafinga Market · weekly volume and handling fee revised',
    time: '2026-12-20T16:40:00+03:00',
    kind: 'announcement',
  },
  {
    id: 'a4',
    title: 'New commodity added',
    detail: 'Coffee (60 kg bag) published to 5 markets',
    time: '2026-12-20T11:05:00+03:00',
    kind: 'account',
  },
  {
    id: 'a5',
    title: 'Farmer account reactivated',
    detail: 'FRM-1054 · Zainabu Juma · Mwanza',
    time: '2026-12-19T15:10:00+03:00',
    kind: 'account',
  },
  {
    id: 'a6',
    title: 'Market announcement published',
    detail: 'Holiday trading hours for Dar es Salaam markets',
    time: '2026-12-19T09:30:00+03:00',
    kind: 'announcement',
  },
]

export type VerificationHistoryItem = {
  id: string
  commodityId: string
  marketId: string
  priceType: PriceType
  price: number
  action: 'verified' | 'rejected'
  by: string
  at: string
  note?: string
}

export const VERIFICATION_HISTORY: VerificationHistoryItem[] = [
  {
    id: 'v1',
    commodityId: 'maize',
    marketId: 'kariakoo',
    priceType: 'wholesale',
    price: 67800,
    action: 'verified',
    by: 'Grace Mushi',
    at: '2026-12-21T07:55:00+03:00',
  },
  {
    id: 'v2',
    commodityId: 'tomatoes',
    marketId: 'kirumba',
    priceType: 'wholesale',
    price: 29400,
    action: 'rejected',
    by: 'Daniel Kessy',
    at: '2026-12-21T07:20:00+03:00',
    note: 'Price 32% below the 30-day average — requested re-survey.',
  },
  {
    id: 'v3',
    commodityId: 'beans',
    marketId: 'mwanjelwa',
    priceType: 'retail',
    price: 198000,
    action: 'verified',
    by: 'Grace Mushi',
    at: '2026-12-20T17:42:00+03:00',
  },
  {
    id: 'v4',
    commodityId: 'onions',
    marketId: 'dodoma-central',
    priceType: 'wholesale',
    price: 46500,
    action: 'verified',
    by: 'Neema Kimaro',
    at: '2026-12-20T14:18:00+03:00',
  },
  {
    id: 'v5',
    commodityId: 'sesame',
    marketId: 'songea-central',
    priceType: 'wholesale',
    price: 248000,
    action: 'rejected',
    by: 'Daniel Kessy',
    at: '2026-12-20T10:05:00+03:00',
    note: 'Unit recorded as 90 kg bag instead of 100 kg bag.',
  },
  {
    id: 'v6',
    commodityId: 'sunflower',
    marketId: 'kilosa',
    priceType: 'wholesale',
    price: 93400,
    action: 'verified',
    by: 'Neema Kimaro',
    at: '2026-12-19T16:30:00+03:00',
  },
  {
    id: 'v7',
    commodityId: 'rice',
    marketId: 'morogoro-central',
    priceType: 'wholesale',
    price: 71800,
    action: 'verified',
    by: 'Grace Mushi',
    at: '2026-12-19T12:10:00+03:00',
  },
  {
    id: 'v8',
    commodityId: 'coffee',
    marketId: 'moshi-central',
    priceType: 'wholesale',
    price: 508000,
    action: 'verified',
    by: 'Daniel Kessy',
    at: '2026-12-18T15:25:00+03:00',
  },
]
