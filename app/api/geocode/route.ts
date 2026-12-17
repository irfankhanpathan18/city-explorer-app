import { NextRequest, NextResponse } from 'next/server'
import { reverseGeocodeNominatim, searchCityNominatim } from '@/lib/osm'

export async function GET(request: NextRequest) {
  try {
    const q = request.nextUrl.searchParams.get('q')
    const latStr = request.nextUrl.searchParams.get('lat')
    const lonStr = request.nextUrl.searchParams.get('lon')

    if (latStr && lonStr) {
      const lat = Number.parseFloat(latStr)
      const lon = Number.parseFloat(lonStr)
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
        return NextResponse.json({ error: 'Invalid coordinates' }, { status: 400 })
      }
      const location = await reverseGeocodeNominatim(lat, lon)
      return NextResponse.json({ location })
    }

    if (!q || !q.trim()) {
      return NextResponse.json({ error: 'Query parameter q is required' }, { status: 400 })
    }

    const limit = Math.min(10, Math.max(1, Number(request.nextUrl.searchParams.get('limit') || 5)))
    const results = await searchCityNominatim(q, limit)
    return NextResponse.json({ results })
  } catch (error) {
    console.error('Geocode API error:', error)
    return NextResponse.json({ error: 'Failed to geocode query' }, { status: 500 })
  }
}
