import { NextRequest, NextResponse } from 'next/server'
import { getPlaceById, queryOverpassPlaces } from '@/lib/osm'

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const decodedId = decodeURIComponent(id)

    const place = await getPlaceById(decodedId)
    if (!place) {
      return NextResponse.json(
        { error: 'Place not found or no longer cached.' },
        { status: 404 }
      )
    }

    const nearbyResult = await queryOverpassPlaces({
      lat: place.lat,
      lon: place.lon,
      city: place.city,
      country: place.country,
      radiusMeters: 2500,
      limit: 12,
    })

    const nearby = nearbyResult.places.filter((p) => p.id !== place.id).slice(0, 6)

    return NextResponse.json({
      place,
      nearby,
    })
  } catch (error) {
    console.error('Place detail API error:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve place details' },
      { status: 500 }
    )
  }
}
