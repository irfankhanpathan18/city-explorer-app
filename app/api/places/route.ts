import { NextRequest, NextResponse } from 'next/server'
import { normalizeCategory } from '@/lib/categories'
import { isValidCoordinate } from '@/lib/geo'
import { queryOverpassPlaces, reverseGeocodeNominatim, searchCityNominatim } from '@/lib/osm'
import type { PlaceCategory } from '@/lib/types'

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams
    const cityQuery = sp.get('city')?.trim()
    const latParam = sp.get('lat')
    const lonParam = sp.get('lon')
    const categoriesParam = sp.get('categories') || sp.get('category')
    const radiusKm = Math.min(30, Math.max(1, Number(sp.get('radiusKm') || 6)))
    const limit = Math.min(100, Math.max(6, Number(sp.get('limit') || 60)))

    let lat = latParam ? Number.parseFloat(latParam) : NaN
    let lon = lonParam ? Number.parseFloat(lonParam) : NaN
    let resolvedCity = cityQuery || ''
    let resolvedCountry: string | undefined
    let geocodeSource: 'nominatim' | 'coordinates' | 'demo' = 'coordinates'

    if (isValidCoordinate(lat, lon)) {
      if (!resolvedCity) {
        const rev = await reverseGeocodeNominatim(lat, lon)
        resolvedCity = rev.city
        resolvedCountry = rev.country
      }
      geocodeSource = 'coordinates'
    } else if (cityQuery) {
      const geoResults = await searchCityNominatim(cityQuery, 1)
      if (geoResults.length === 0) {
        return NextResponse.json(
          {
            error: `Could not locate "${cityQuery}". Try including the country name (e.g. "Pune, India").`,
          },
          { status: 404 }
        )
      }
      lat = geoResults[0].lat
      lon = geoResults[0].lon
      resolvedCity = geoResults[0].name
      resolvedCountry = geoResults[0].country
      geocodeSource = geoResults[0].dataSource
    } else {
      return NextResponse.json(
        { error: 'Either city or valid lat/lon coordinates are required.' },
        { status: 400 }
      )
    }

    let categories: PlaceCategory[] | undefined
    if (categoriesParam && categoriesParam !== 'all') {
      categories = categoriesParam
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean)
        .map((c) => normalizeCategory(c))
    }

    const { places, usedDemoFallback } = await queryOverpassPlaces({
      lat,
      lon,
      city: resolvedCity,
      country: resolvedCountry,
      categories,
      radiusMeters: Math.round(radiusKm * 1000),
      limit,
    })

    return NextResponse.json({
      city: resolvedCity,
      country: resolvedCountry,
      center: { lat, lon },
      geocodeSource,
      usedDemoFallback,
      total: places.length,
      places,
    })
  } catch (error) {
    console.error('Places API error:', error)
    return NextResponse.json({ error: 'Failed to load city places' }, { status: 500 })
  }
}
