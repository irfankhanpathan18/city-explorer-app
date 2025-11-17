import { NextRequest, NextResponse } from 'next/server'

const LAMATIC_API_URL = 'https://irfansorganization682-irfansproject889.lamatic.dev/graphql'
const LAMATIC_API_KEY = 'lt-647d646f5c76f7fbdf15c23f43d46cf1'
const FLOW_ID = '0402163d-f68d-4115-8b18-5be55add8c41'
const PROJECT_ID = '9797b354-4769-4c94-a91e-f69f8c6a6f9f'

interface Place {
  name: string
  description: string
  category: string
  rating?: number
}

interface LlamaticPlace {
  name?: string
  title?: string
  place_name?: string
  description?: string
  desc?: string
  category?: string
  type?: string
  rating?: number
  score?: number
}

async function exploreCityWithLamatic(city: string): Promise<Place[]> {
  const query = `
    query ExecuteFlow($input: FlowInput!) {
      executeFlow(input: $input) {
        output
      }
    }
  `

  const variables = {
    input: {
      flow_id: FLOW_ID,
      project_id: PROJECT_ID,
      data: {
        city_name: city,
      },
    },
  }

  try {
    const response = await fetch(LAMATIC_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${LAMATIC_API_KEY}`,
      },
      body: JSON.stringify({
        query,
        variables,
      }),
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const data = await response.json()

    if (data.errors) {
      console.error('GraphQL errors:', data.errors)
      return generateFallbackPlaces(city)
    }

    const output = data.data?.executeFlow?.output
    if (!output) {
      return generateFallbackPlaces(city)
    }

    const places = parsePlacesFromOutput(output)
    return places.length > 0 ? places : generateFallbackPlaces(city)
  } catch (error) {
    console.error('Error calling Lamatic API:', error)
    return generateFallbackPlaces(city)
  }
}

function parsePlacesFromOutput(output: unknown): Place[] {
  try {
    let parsedOutput: unknown

    if (typeof output === 'string') {
      try {
        parsedOutput = JSON.parse(output)
      } catch {
        return []
      }
    } else {
      parsedOutput = output
    }

    if (Array.isArray(parsedOutput)) {
      return parsedOutput
        .map((item) => parsePlace(item))
        .filter((place): place is Place => place !== null)
    } else if (
      typeof parsedOutput === 'object' &&
      parsedOutput !== null &&
      'places' in parsedOutput
    ) {
      const placesArray = (parsedOutput as { places?: unknown }).places
      if (Array.isArray(placesArray)) {
        return placesArray
          .map((item) => parsePlace(item))
          .filter((place): place is Place => place !== null)
      }
    }

    return []
  } catch (error) {
    console.error('Error parsing output:', error)
    return []
  }
}

function parsePlace(item: unknown): Place | null {
  if (typeof item !== 'object' || item === null) {
    return null
  }

  const place = item as LlamaticPlace

  const name = place.name || place.title || place.place_name
  const description = place.description || place.desc
  const category = place.category || place.type || 'landmark'

  if (!name || !description) {
    return null
  }

  return {
    name: String(name),
    description: String(description),
    category: String(category),
    rating: place.rating || place.score,
  }
}

function generateFallbackPlaces(city: string): Place[] {
  const fallbackData: Record<string, Place[]> = {
    paris: [
      {
        name: 'Eiffel Tower',
        description: 'Iconic iron lattice tower offering panoramic views of the city',
        category: 'landmark',
        rating: 4.8,
      },
      {
        name: 'Louvre Museum',
        description: 'World-renowned art museum housing the Mona Lisa and thousands of masterpieces',
        category: 'museum',
        rating: 4.7,
      },
      {
        name: 'Arc de Triomphe',
        description: 'Monumental arch celebrating military victories with stunning vistas',
        category: 'historical',
        rating: 4.6,
      },
      {
        name: 'Notre-Dame Cathedral',
        description: 'Magnificent Gothic cathedral with remarkable architectural details',
        category: 'historical',
        rating: 4.7,
      },
      {
        name: 'Sacré-Cœur Basilica',
        description: 'White-domed basilica perched on Montmartre hill with spiritual ambiance',
        category: 'temple',
        rating: 4.6,
      },
      {
        name: 'Versailles Palace',
        description: 'Opulent royal residence with magnificent gardens and halls of mirrors',
        category: 'historical',
        rating: 4.7,
      },
    ],
    tokyo: [
      {
        name: 'Senso-ji Temple',
        description: 'Ancient Buddhist temple with iconic red lantern and traditional atmosphere',
        category: 'temple',
        rating: 4.6,
      },
      {
        name: 'Tokyo Skytree',
        description: 'Tallest structure offering 360-degree views of the metropolitan landscape',
        category: 'landmark',
        rating: 4.5,
      },
      {
        name: 'Meiji Shrine',
        description: 'Serene Shinto shrine surrounded by lush forest in the city center',
        category: 'temple',
        rating: 4.7,
      },
      {
        name: 'Shibuya Crossing',
        description: 'World-famous pedestrian crossing known for organized chaos and energy',
        category: 'cultural',
        rating: 4.5,
      },
      {
        name: 'Tsukiji Outer Market',
        description: 'Bustling seafood market offering fresh sushi and authentic Japanese street food',
        category: 'market',
        rating: 4.6,
      },
      {
        name: 'Imperial Palace East Gardens',
        description: 'Beautiful traditional Japanese gardens with historic significance',
        category: 'park',
        rating: 4.5,
      },
    ],
    default: [
      {
        name: 'City Center',
        description: 'Explore the vibrant heart of the city with shops, restaurants, and culture',
        category: 'cultural',
        rating: 4.4,
      },
      {
        name: 'Local Markets',
        description: 'Discover authentic local goods, food, and traditions at bustling markets',
        category: 'market',
        rating: 4.3,
      },
      {
        name: 'Historic District',
        description: 'Walk through historic streets and discover architectural heritage',
        category: 'historical',
        rating: 4.5,
      },
      {
        name: 'City Museum',
        description: 'Learn about local history, art, and culture in this comprehensive museum',
        category: 'museum',
        rating: 4.4,
      },
      {
        name: 'Parks & Recreation',
        description: 'Relax in beautiful parks and green spaces perfect for outdoor activities',
        category: 'park',
        rating: 4.3,
      },
      {
        name: 'Local Cuisine Hotspot',
        description: 'Experience authentic local flavors at popular dining establishments',
        category: 'restaurant',
        rating: 4.4,
      },
    ],
  }

  const normalizedCity = city.toLowerCase().trim()
  return fallbackData[normalizedCity] || fallbackData.default
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { city } = body

    if (!city || typeof city !== 'string') {
      return NextResponse.json(
        { error: 'City name is required' },
        { status: 400 }
      )
    }

    const places = await exploreCityWithLamatic(city)

    return NextResponse.json({ places })
  } catch (error) {
    console.error('Error in explore-city route:', error)
    return NextResponse.json(
      { error: 'Failed to explore city' },
      { status: 500 }
    )
  }
}
