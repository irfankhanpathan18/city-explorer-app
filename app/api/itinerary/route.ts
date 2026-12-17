import { NextRequest, NextResponse } from 'next/server'
import { CATEGORY_MAP, normalizeCategory } from '@/lib/categories'
import { haversineDistanceKm } from '@/lib/geo'
import { queryOverpassPlaces, searchCityNominatim } from '@/lib/osm'
import type {
  BudgetTier,
  ItineraryDay,
  ItineraryPlan,
  ItineraryStop,
  PlaceCategory,
  PlaceItem,
} from '@/lib/types'

const BUDGET_ORDER: Record<BudgetTier, number> = {
  free: 0,
  budget: 1,
  moderate: 2,
  premium: 3,
}

function orderNearestNeighbor(places: PlaceItem[], startLat: number, startLon: number): PlaceItem[] {
  const remaining = [...places]
  const ordered: PlaceItem[] = []
  let curLat = startLat
  let curLon = startLon

  while (remaining.length > 0) {
    let bestIdx = 0
    let bestDist = Infinity
    for (let i = 0; i < remaining.length; i++) {
      const d = haversineDistanceKm(curLat, curLon, remaining[i].lat, remaining[i].lon)
      if (d < bestDist) {
        bestDist = d
        bestIdx = i
      }
    }
    const [picked] = remaining.splice(bestIdx, 1)
    ordered.push(picked)
    curLat = picked.lat
    curLon = picked.lon
  }
  return ordered
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      city?: string
      startDate?: string
      endDate?: string
      interests?: string[]
      budget?: BudgetTier
      pace?: 'relaxed' | 'balanced' | 'packed'
    }

    const cityInput = body.city?.trim()
    if (!cityInput) {
      return NextResponse.json({ error: 'City is required' }, { status: 400 })
    }

    const start = body.startDate ? new Date(body.startDate) : new Date()
    const end = body.endDate ? new Date(body.endDate) : start
    const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
    const totalDays = Math.min(7, Math.max(1, Number.isFinite(diffDays) ? diffDays : 1))

    const budget: BudgetTier = body.budget || 'moderate'
    const pace = body.pace || 'balanced'
    const stopsPerDay = pace === 'relaxed' ? 3 : pace === 'packed' ? 5 : 4

    const rawInterests =
      body.interests && body.interests.length > 0
        ? body.interests.map((i) => normalizeCategory(i))
        : (['attractions', 'restaurants', 'parks'] as PlaceCategory[])

    // Ensure restaurants are included for meal stops unless strictly excluded
    const fetchCategories = Array.from(new Set<PlaceCategory>([...rawInterests, 'restaurants']))

    const geo = await searchCityNominatim(cityInput, 1)
    if (geo.length === 0) {
      return NextResponse.json(
        { error: `Could not locate "${cityInput}". Try adding the country name.` },
        { status: 404 }
      )
    }

    const city = geo[0].name
    const center = { lat: geo[0].lat, lon: geo[0].lon }

    const { places, usedDemoFallback } = await queryOverpassPlaces({
      lat: center.lat,
      lon: center.lon,
      city,
      country: geo[0].country,
      categories: fetchCategories,
      radiusMeters: 9000,
      limit: 80,
    })

    const budgetFiltered = places.filter((p) => BUDGET_ORDER[p.budget] <= BUDGET_ORDER[budget])
    const pool = budgetFiltered.length >= totalDays * 2 ? budgetFiltered : places

    const diningPool = pool.filter((p) => p.category === 'restaurants')
    const activityPool = pool.filter((p) => p.category !== 'restaurants')

    const slotMeta: Array<{
      timeSlot: ItineraryStop['timeSlot']
      estimatedTime: string
      durationLabel: string
    }> = [
      { timeSlot: 'Morning', estimatedTime: '09:30 AM', durationLabel: '2 hrs' },
      { timeSlot: 'Midday', estimatedTime: '12:30 PM', durationLabel: '1.5 hrs' },
      { timeSlot: 'Afternoon', estimatedTime: '02:30 PM', durationLabel: '2 hrs' },
      { timeSlot: 'Evening', estimatedTime: '06:00 PM', durationLabel: '2 hrs' },
      { timeSlot: 'Evening', estimatedTime: '08:15 PM', durationLabel: '1.5 hrs' },
    ]

    const usedIds = new Set<string>()
    const days: ItineraryDay[] = []

    const pickUnused = (list: PlaceItem[], preferredCategories?: PlaceCategory[]): PlaceItem | null => {
      if (preferredCategories) {
        const match = list.find(
          (p) => !usedIds.has(p.id) && preferredCategories.includes(p.category)
        )
        if (match) {
          usedIds.add(match.id)
          return match
        }
      }
      const fallback = list.find((p) => !usedIds.has(p.id))
      if (fallback) {
        usedIds.add(fallback.id)
        return fallback
      }
      return list[0] || null
    }

    for (let d = 0; d < totalDays; d++) {
      const dayDate = new Date(start)
      dayDate.setDate(start.getDate() + d)
      const isoDate = dayDate.toISOString().split('T')[0]

      const dayRawPlaces: PlaceItem[] = []
      for (let s = 0; s < stopsPerDay; s++) {
        const wantDining = s === 1 || (stopsPerDay >= 5 && s === 4)
        const picked = wantDining
          ? pickUnused(diningPool) || pickUnused(activityPool)
          : pickUnused(activityPool, rawInterests) || pickUnused(pool)
        if (picked) dayRawPlaces.push(picked)
      }

      const orderedPlaces = orderNearestNeighbor(dayRawPlaces, center.lat, center.lon)
      const stops: ItineraryStop[] = orderedPlaces.map((place, idx) => {
        const meta = slotMeta[Math.min(idx, slotMeta.length - 1)]
        const prev = idx > 0 ? orderedPlaces[idx - 1] : null
        const distanceFromPrevKm = prev
          ? haversineDistanceKm(prev.lat, prev.lon, place.lat, place.lon)
          : undefined

        return {
          order: idx + 1,
          timeSlot: meta.timeSlot,
          estimatedTime: meta.estimatedTime,
          durationLabel: meta.durationLabel,
          distanceFromPrevKm,
          notes: `${CATEGORY_MAP[place.category].shortLabel} stop${place.openingHours ? ` · Hours: ${place.openingHours}` : ''}`,
          place,
        }
      })

      const primaryCat = orderedPlaces[0]?.category || 'attractions'
      days.push({
        day: d + 1,
        date: isoDate,
        theme:
          d === 0
            ? `${city} Highlights & ${CATEGORY_MAP[primaryCat].shortLabel}`
            : `Day ${d + 1}: Exploring ${CATEGORY_MAP[primaryCat].shortLabel} & Local Culture`,
        stops,
      })
    }

    const plan: ItineraryPlan = {
      id: `itin-${Date.now()}`,
      city,
      startDate: start.toISOString().split('T')[0],
      endDate: end.toISOString().split('T')[0],
      budget,
      interests: rawInterests,
      pace,
      center,
      days,
      createdAt: new Date().toISOString(),
      dataSourceSummary: usedDemoFallback
        ? 'Sample / Demo City Data (Overpass fallback)'
        : 'Verified OpenStreetMap Places',
    }

    return NextResponse.json({ plan, usedDemoFallback })
  } catch (error) {
    console.error('Itinerary API error:', error)
    return NextResponse.json({ error: 'Failed to generate itinerary' }, { status: 500 })
  }
}
