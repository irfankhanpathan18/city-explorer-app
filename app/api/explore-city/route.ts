import { NextRequest, NextResponse } from 'next/server'
import { CATEGORY_MAP, normalizeCategory } from '@/lib/categories'
import { queryOverpassPlaces, searchCityNominatim } from '@/lib/osm'
import type { PlaceItem } from '@/lib/types'

interface LamaticRawPlace {
  name?: string
  title?: string
  place_name?: string
  description?: string
  desc?: string
  category?: string
  type?: string
}

function parseLamaticOutput(
  output: unknown,
  city: string,
  centerLat: number,
  centerLon: number
): PlaceItem[] {
  let parsed: unknown = output
  if (typeof output === 'string') {
    try {
      parsed = JSON.parse(output)
    } catch {
      return []
    }
  }

  const rawList = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' && parsed !== null && 'places' in parsed
      ? (parsed as { places?: unknown }).places
      : null

  if (!Array.isArray(rawList)) return []

  return rawList
    .map((item, idx): PlaceItem | null => {
      if (typeof item !== 'object' || item === null) return null
      const raw = item as LamaticRawPlace
      const name = raw.name || raw.title || raw.place_name
      const description = raw.description || raw.desc
      if (!name || !description) return null
      const category = normalizeCategory(raw.category || raw.type)
      return {
        id: `lamatic-${city.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${idx}`,
        name: String(name),
        description: String(description),
        category,
        subCategory: CATEGORY_MAP[category].shortLabel,
        city,
        lat: centerLat,
        lon: centerLon,
        budget: CATEGORY_MAP[category].defaultBudget,
        popularityScore: 80 - idx,
        dataSource: 'lamatic',
      }
    })
    .filter((p): p is PlaceItem => p !== null)
}

async function tryLamaticFlow(
  city: string,
  centerLat: number,
  centerLon: number
): Promise<PlaceItem[]> {
  const apiUrl = process.env.LAMATIC_API_URL
  const apiKey = process.env.LAMATIC_API_KEY
  const flowId = process.env.LAMATIC_FLOW_ID
  const projectId = process.env.LAMATIC_PROJECT_ID

  if (!apiUrl || !apiKey || !flowId || !projectId) {
    return []
  }

  const query = `
    query ExecuteFlow($input: FlowInput!) {
      executeFlow(input: $input) {
        output
      }
    }
  `

  try {
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        query,
        variables: {
          input: {
            flow_id: flowId,
            project_id: projectId,
            data: { city_name: city },
          },
        },
      }),
      signal: AbortSignal.timeout(8000),
    })

    if (!res.ok) return []
    const json = (await res.json()) as {
      errors?: unknown
      data?: { executeFlow?: { output?: unknown } }
    }
    if (json.errors || !json.data?.executeFlow?.output) return []
    return parseLamaticOutput(json.data.executeFlow.output, city, centerLat, centerLon)
  } catch (err) {
    console.warn('Lamatic API error:', err)
    return []
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { city?: string }
    const city = body.city?.trim()

    if (!city) {
      return NextResponse.json({ error: 'City name is required' }, { status: 400 })
    }

    const geo = await searchCityNominatim(city, 1)
    const centerLat = geo[0]?.lat ?? 18.5204
    const centerLon = geo[0]?.lon ?? 73.8567
    const resolvedCity = geo[0]?.name ?? city

    const [lamaticPlaces, osmResult] = await Promise.all([
      tryLamaticFlow(resolvedCity, centerLat, centerLon),
      queryOverpassPlaces({
        lat: centerLat,
        lon: centerLon,
        city: resolvedCity,
        country: geo[0]?.country,
        limit: 24,
      }),
    ])

    const places = lamaticPlaces.length > 0 ? lamaticPlaces : osmResult.places

    return NextResponse.json({
      city: resolvedCity,
      country: geo[0]?.country,
      center: { lat: centerLat, lon: centerLon },
      usedDemoFallback: lamaticPlaces.length === 0 && osmResult.usedDemoFallback,
      places,
    })
  } catch (error) {
    console.error('Error in explore-city route:', error)
    return NextResponse.json({ error: 'Failed to explore city' }, { status: 500 })
  }
}
