import { CATEGORY_MAP, PLACE_CATEGORIES } from './categories'
import { buildGenericDemoPlaces, getDemoCityBundle } from './curated-data'
import { TtlCache, haversineDistanceKm } from './geo'
import type { BudgetTier, CityResult, PlaceCategory, PlaceItem } from './types'

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org'
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
]

const geocodeCache = new TtlCache<CityResult[]>(250)
const placesCache = new TtlCache<PlaceItem[]>(200)
const placeDetailCache = new TtlCache<PlaceItem>(300)
const wikiCache = new TtlCache<{ summary?: string; imageUrl?: string }>(300)

function getUserAgent(): string {
  const email = process.env.NEXT_PUBLIC_NOMINATIM_EMAIL
  return email
    ? `SmartCityExplorer/2.0 (${email})`
    : 'SmartCityExplorer/2.0 (https://github.com/irfankhanpathan18/city-explorer-app)'
}

export async function searchCityNominatim(query: string, limit = 5): Promise<CityResult[]> {
  const trimmed = query.trim()
  if (!trimmed) return []

  const cacheKey = `geo:${trimmed.toLowerCase()}:${limit}`
  const cached = geocodeCache.get(cacheKey)
  if (cached) return cached

  try {
    const url = new URL(`${NOMINATIM_BASE}/search`)
    url.searchParams.set('q', trimmed)
    url.searchParams.set('format', 'jsonv2')
    url.searchParams.set('addressdetails', '1')
    url.searchParams.set('limit', String(limit))

    const res = await fetch(url.toString(), {
      headers: {
        'User-Agent': getUserAgent(),
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(7000),
    })

    if (!res.ok) {
      throw new Error(`Nominatim HTTP ${res.status}`)
    }

    const raw = (await res.json()) as Array<{
      display_name: string
      name?: string
      lat: string
      lon: string
      boundingbox?: [string, string, string, string]
      address?: {
        city?: string
        town?: string
        village?: string
        state?: string
        country?: string
      }
    }>

    const results: CityResult[] = raw
      .map((item): CityResult | null => {
        const lat = Number.parseFloat(item.lat)
        const lon = Number.parseFloat(item.lon)
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
        const cityName =
          item.address?.city ||
          item.address?.town ||
          item.address?.village ||
          item.name ||
          item.display_name.split(',')[0].trim()

        const bbox =
          item.boundingbox?.length === 4
            ? ([
                Number.parseFloat(item.boundingbox[0]),
                Number.parseFloat(item.boundingbox[1]),
                Number.parseFloat(item.boundingbox[2]),
                Number.parseFloat(item.boundingbox[3]),
              ] as [number, number, number, number])
            : undefined

        return {
          name: cityName,
          displayName: item.display_name,
          country: item.address?.country,
          lat,
          lon,
          boundingBox: bbox,
          dataSource: 'nominatim' as const,
        }
      })
      .filter((x): x is CityResult => x !== null)

    if (results.length > 0) {
      geocodeCache.set(cacheKey, results, 1000 * 60 * 30)
      return results
    }
  } catch (err) {
    console.warn('Nominatim search failed, checking demo fallback:', err)
  }

  const demo = getDemoCityBundle(trimmed)
  if (demo) {
    return [
      {
        name: demo.city,
        displayName: demo.country ? `${demo.city}, ${demo.country}` : demo.city,
        country: demo.country,
        lat: demo.lat,
        lon: demo.lon,
        dataSource: 'demo',
      },
    ]
  }

  return []
}

export async function reverseGeocodeNominatim(
  lat: number,
  lon: number
): Promise<{ city: string; country?: string; address?: string }> {
  try {
    const url = new URL(`${NOMINATIM_BASE}/reverse`)
    url.searchParams.set('lat', String(lat))
    url.searchParams.set('lon', String(lon))
    url.searchParams.set('format', 'jsonv2')
    url.searchParams.set('addressdetails', '1')

    const res = await fetch(url.toString(), {
      headers: {
        'User-Agent': getUserAgent(),
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(6000),
    })

    if (!res.ok) throw new Error(`Reverse geocode HTTP ${res.status}`)

    const data = (await res.json()) as {
      display_name?: string
      address?: {
        city?: string
        town?: string
        village?: string
        suburb?: string
        country?: string
      }
    }

    const city =
      data.address?.city ||
      data.address?.town ||
      data.address?.village ||
      data.address?.suburb ||
      'Current Area'

    return {
      city,
      country: data.address?.country,
      address: data.display_name,
    }
  } catch {
    return { city: 'Selected Location' }
  }
}

interface OverpassElement {
  type: 'node' | 'way' | 'relation'
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

function inferCategoryFromOsmTags(tags: Record<string, string>): PlaceCategory {
  if (tags.tourism && /^(hotel|hostel|guest_house|motel|resort|apartment)$/.test(tags.tourism)) {
    return 'hotels'
  }
  if (tags.tourism || tags.historic) return 'attractions'
  if (tags.amenity && /^(restaurant|cafe|fast_food|food_court|ice_cream)$/.test(tags.amenity)) {
    return 'restaurants'
  }
  if (tags.amenity && /^(hospital|clinic|doctors|pharmacy)$/.test(tags.amenity)) {
    return 'hospitals'
  }
  if (tags.amenity && /^(university|college|school|library)$/.test(tags.amenity)) {
    return 'education'
  }
  if (tags.shop || tags.amenity === 'marketplace') return 'shopping'
  if (
    tags.railway ||
    tags.aeroway ||
    (tags.amenity && /^(bus_station|ferry_terminal)$/.test(tags.amenity))
  ) {
    return 'transport'
  }
  if (tags.leisure) return 'parks'
  if (tags.office === 'government' || (tags.amenity && /^(townhall|courthouse|post_office|embassy)$/.test(tags.amenity))) {
    return 'government'
  }
  if (tags.emergency || (tags.amenity && /^(police|fire_station)$/.test(tags.amenity))) {
    return 'emergency'
  }
  return 'attractions'
}

function inferBudgetFromTags(category: PlaceCategory, tags: Record<string, string>): BudgetTier {
  if (tags.fee === 'no' || tags.access === 'yes') {
    if (category === 'parks' || category === 'attractions') return 'free'
  }
  if (tags.fee === 'yes') return 'moderate'
  if (tags.tourism === 'hostel' || tags.amenity === 'fast_food') return 'budget'
  if (tags.stars && Number(tags.stars) >= 4) return 'premium'
  return CATEGORY_MAP[category].defaultBudget
}

function formatOsmAddress(tags: Record<string, string>, fallbackCity: string): string | undefined {
  const parts = [
    [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ').trim(),
    tags['addr:suburb'] || tags['addr:neighbourhood'],
    tags['addr:city'] || fallbackCity,
    tags['addr:postcode'],
  ].filter((p) => Boolean(p && p.trim()))

  if (parts.length === 0) return undefined
  return parts.join(', ')
}

function buildDescriptionFromOsmTags(
  name: string,
  category: PlaceCategory,
  tags: Record<string, string>,
  city: string
): string {
  if (tags.description) return tags.description
  const sub =
    tags.tourism ||
    tags.historic ||
    tags.amenity ||
    tags.leisure ||
    tags.shop ||
    tags.railway ||
    CATEGORY_MAP[category].shortLabel
  const cleanSub = sub.replace(/_/g, ' ')
  const bits = [`${cleanSub.charAt(0).toUpperCase() + cleanSub.slice(1)} in ${city}`]
  if (tags.cuisine) bits.push(`Cuisine: ${tags.cuisine.replace(/;/g, ', ')}`)
  if (tags.operator) bits.push(`Operated by ${tags.operator}`)
  if (tags.wheelchair === 'yes') bits.push('Wheelchair accessible')
  return `${bits.join(' · ')}. Verified via OpenStreetMap.`
}

function mapOverpassElementToPlace(
  el: OverpassElement,
  city: string,
  country: string | undefined,
  centerLat: number,
  centerLon: number
): PlaceItem | null {
  const tags = el.tags || {}
  const name = tags['name:en'] || tags.name
  const lat = el.lat ?? el.center?.lat
  const lon = el.lon ?? el.center?.lon

  if (!name || lat === undefined || lon === undefined) return null

  const category = inferCategoryFromOsmTags(tags)
  const subCategoryRaw =
    tags.tourism ||
    tags.historic ||
    tags.amenity ||
    tags.leisure ||
    tags.shop ||
    tags.railway ||
    tags.office ||
    tags.emergency ||
    category

  const subCategory = subCategoryRaw
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (m) => m.toUpperCase())

  const distanceKm = haversineDistanceKm(centerLat, centerLon, lat, lon)

  // Score completeness/notability without inventing fake user ratings
  let popularityScore = 50
  if (tags.wikipedia || tags.wikidata) popularityScore += 28
  if (tags.website || tags['contact:website']) popularityScore += 8
  if (tags.opening_hours) popularityScore += 7
  if (tags['addr:street']) popularityScore += 5
  if (tags.phone || tags['contact:phone']) popularityScore += 4
  if (distanceKm < 2) popularityScore += 6

  return {
    id: `osm-${el.type}-${el.id}`,
    osmType: el.type,
    osmId: el.id,
    name,
    description: buildDescriptionFromOsmTags(name, category, tags, city),
    category,
    subCategory,
    city: tags['addr:city'] || city,
    country,
    address: formatOsmAddress(tags, city),
    lat,
    lon,
    distanceKm,
    budget: inferBudgetFromTags(category, tags),
    // Never fabricate ratings — only keep undefined until user/source ratings exist
    openingHours: tags.opening_hours,
    phone: tags.phone || tags['contact:phone'],
    website: tags.website || tags['contact:website'] || tags.url,
    wikipedia: tags.wikipedia,
    wheelchair: tags.wheelchair,
    cuisine: tags.cuisine,
    tags: [subCategory, tags.cuisine, tags.wheelchair === 'yes' ? 'Accessible' : undefined].filter(
      (t): t is string => Boolean(t)
    ),
    popularityScore: Math.min(99, popularityScore),
    dataSource: 'openstreetmap',
  }
}

export async function queryOverpassPlaces(params: {
  lat: number
  lon: number
  city: string
  country?: string
  categories?: PlaceCategory[]
  radiusMeters?: number
  limit?: number
}): Promise<{ places: PlaceItem[]; usedDemoFallback: boolean }> {
  const {
    lat,
    lon,
    city,
    country,
    categories,
    radiusMeters = 6000,
    limit = 60,
  } = params

  const activeCategories =
    categories && categories.length > 0
      ? categories
      : (PLACE_CATEGORIES.map((c) => c.id) as PlaceCategory[])

  const cacheKey = `osm:${lat.toFixed(3)},${lon.toFixed(3)}:${activeCategories.sort().join(',')}:${radiusMeters}`
  const cached = placesCache.get(cacheKey)
  if (cached) {
    return { places: cached.slice(0, limit), usedDemoFallback: false }
  }

  const filterClauses = activeCategories.flatMap((cat) =>
    CATEGORY_MAP[cat].overpassFilters.map(
      (filter) => `  nwr(around:${radiusMeters},${lat},${lon})${filter}["name"];`
    )
  )

  const query = `[out:json][timeout:14];
(
${filterClauses.join('\n')}
);
out center ${Math.min(180, limit * 2)};`

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': getUserAgent(),
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(13000),
      })

      if (!res.ok) continue

      const json = (await res.json()) as { elements?: OverpassElement[] }
      const elements = json.elements || []

      const seenNames = new Set<string>()
      const mapped: PlaceItem[] = []

      for (const el of elements) {
        const place = mapOverpassElementToPlace(el, city, country, lat, lon)
        if (!place) continue
        const dedupKey = `${place.name.toLowerCase()}::${place.category}`
        if (seenNames.has(dedupKey)) continue
        seenNames.add(dedupKey)
        mapped.push(place)
        placeDetailCache.set(place.id, place, 1000 * 60 * 30)
      }

      mapped.sort((a, b) => b.popularityScore - a.popularityScore)

      if (mapped.length > 0) {
        placesCache.set(cacheKey, mapped, 1000 * 60 * 15)
        return { places: mapped.slice(0, limit), usedDemoFallback: false }
      }
    } catch (err) {
      console.warn(`Overpass endpoint ${endpoint} failed:`, err)
    }
  }

  // Graceful sample/demo fallback when Overpass is unavailable or empty
  const demo = getDemoCityBundle(city)
  const fallbackList = demo
    ? demo.places
    : buildGenericDemoPlaces(city, lat, lon, country)

  const filteredDemo = fallbackList
    .filter((p) => activeCategories.includes(p.category))
    .map((p) => ({
      ...p,
      distanceKm: haversineDistanceKm(lat, lon, p.lat, p.lon),
    }))

  return {
    places: filteredDemo.slice(0, limit),
    usedDemoFallback: true,
  }
}

export async function fetchWikipediaSummary(
  wikipediaTagOrTitle: string
): Promise<{ summary?: string; imageUrl?: string }> {
  const cached = wikiCache.get(wikipediaTagOrTitle)
  if (cached) return cached

  try {
    let lang = 'en'
    let title = wikipediaTagOrTitle
    if (wikipediaTagOrTitle.includes(':')) {
      const [prefix, ...rest] = wikipediaTagOrTitle.split(':')
      if (prefix.length === 2) {
        lang = prefix
        title = rest.join(':')
      }
    }
    const encodedTitle = encodeURIComponent(title.replace(/\s+/g, '_'))
    const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodedTitle}`

    const res = await fetch(url, {
      headers: { 'User-Agent': getUserAgent() },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return {}

    const json = (await res.json()) as {
      extract?: string
      thumbnail?: { source?: string }
      originalimage?: { source?: string }
    }

    const result = {
      summary: json.extract,
      imageUrl: json.originalimage?.source || json.thumbnail?.source,
    }
    wikiCache.set(wikipediaTagOrTitle, result, 1000 * 60 * 60)
    return result
  } catch {
    return {}
  }
}

export async function getPlaceById(id: string): Promise<PlaceItem | null> {
  const cached = placeDetailCache.get(id)
  if (cached) {
    if (cached.wikipedia && !cached.imageUrl) {
      const wiki = await fetchWikipediaSummary(cached.wikipedia)
      const enriched = {
        ...cached,
        imageUrl: wiki.imageUrl,
        description: wiki.summary || cached.description,
      }
      placeDetailCache.set(id, enriched, 1000 * 60 * 30)
      return enriched
    }
    return cached
  }

  // Check demo datasets
  if (id.startsWith('demo-')) {
    const [, citySlug] = id.split('-')
    const bundle = getDemoCityBundle(citySlug)
    if (bundle) {
      const found = bundle.places.find((p) => p.id === id)
      if (found) {
        if (found.wikipedia && !found.imageUrl) {
          const wiki = await fetchWikipediaSummary(found.wikipedia)
          return {
            ...found,
            imageUrl: wiki.imageUrl,
            description: wiki.summary || found.description,
          }
        }
        return found
      }
    }
    return null
  }

  // Check OSM element by ID: osm-{node|way|relation}-{id}
  const match = id.match(/^osm-(node|way|relation)-(\d+)$/)
  if (!match) return null

  const [, osmType, osmIdStr] = match
  const query = `[out:json][timeout:10];${osmType}(${osmIdStr});out center;`

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': getUserAgent(),
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(9000),
      })
      if (!res.ok) continue

      const json = (await res.json()) as { elements?: OverpassElement[] }
      const el = json.elements?.[0]
      if (!el) continue

      const lat = el.lat ?? el.center?.lat
      const lon = el.lon ?? el.center?.lon
      if (lat === undefined || lon === undefined) continue

      const rev = await reverseGeocodeNominatim(lat, lon)
      const mapped = mapOverpassElementToPlace(el, rev.city, rev.country, lat, lon)
      if (!mapped) continue

      if (!mapped.address && rev.address) {
        mapped.address = rev.address
      }

      if (mapped.wikipedia) {
        const wiki = await fetchWikipediaSummary(mapped.wikipedia)
        if (wiki.imageUrl) mapped.imageUrl = wiki.imageUrl
        if (wiki.summary) mapped.description = wiki.summary
      }

      placeDetailCache.set(id, mapped, 1000 * 60 * 30)
      return mapped
    } catch {
      continue
    }
  }

  return null
}
