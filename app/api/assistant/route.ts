import { NextRequest, NextResponse } from 'next/server'
import { CATEGORY_MAP } from '@/lib/categories'
import { isValidCoordinate } from '@/lib/geo'
import { queryOverpassPlaces, reverseGeocodeNominatim, searchCityNominatim } from '@/lib/osm'
import type { PlaceCategory, PlaceItem } from '@/lib/types'

function detectCategoriesFromPrompt(prompt: string): PlaceCategory[] {
  const lower = prompt.toLowerCase()
  const detected: PlaceCategory[] = []

  if (/(restaurant|eat|food|cafe|coffee|dinner|lunch|breakfast|cheap food|affordable)/.test(lower)) {
    detected.push('restaurants')
  }
  if (/(hotel|stay|hostel|accommodation|sleep|resort)/.test(lower)) detected.push('hotels')
  if (/(hospital|clinic|doctor|medical|pharmacy|health|sick)/.test(lower)) {
    detected.push('hospitals')
  }
  if (/(school|college|university|library|study|education)/.test(lower)) {
    detected.push('education')
  }
  if (/(shop|mall|market|bazaar|souvenir|buy)/.test(lower)) detected.push('shopping')
  if (/(bus|train|metro|station|airport|transit|transport)/.test(lower)) {
    detected.push('transport')
  }
  if (/(park|garden|nature|walk|outdoor|lake|recreation)/.test(lower)) detected.push('parks')
  if (/(government|municipal|embassy|city hall|office|post office)/.test(lower)) {
    detected.push('government')
  }
  if (/(police|fire|emergency|help|urgent)/.test(lower)) detected.push('emergency')
  if (/(visit|attraction|landmark|museum|sight|fort|temple|tourist|itinerary|day)/.test(lower)) {
    detected.push('attractions')
  }

  return detected.length > 0 ? detected : ['attractions', 'restaurants', 'parks']
}

function extractCityFromPrompt(prompt: string, fallbackCity?: string): string {
  const match = prompt.match(
    /(?:\bin\b|\bvisit\b|\baround\b|\bfor\b|\bexplore\b)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,2})/
  )
  if (match?.[1]) {
    const candidate = match[1].trim()
    if (!/^(The|My|One|Day|Best|Near|Affordable|Cheap|Top)$/i.test(candidate)) {
      return candidate
    }
  }
  return fallbackCity?.trim() || 'Pune'
}

function buildDemoAssistantReply(
  prompt: string,
  city: string,
  places: PlaceItem[],
  categories: PlaceCategory[],
  usedDemoFallback: boolean
): string {
  const lower = prompt.toLowerCase()
  const budgetOnly = /(affordable|cheap|budget|free)/.test(lower)
  const isItinerary = /(itinerary|one-day|one day|plan|schedule)/.test(lower)

  const filtered = budgetOnly
    ? places.filter((p) => p.budget === 'free' || p.budget === 'budget')
    : places
  const selection = (filtered.length > 0 ? filtered : places).slice(0, 6)

  const sourceNote = usedDemoFallback
    ? 'Sample/demo city data (live OpenStreetMap Overpass was unavailable)'
    : 'Verified OpenStreetMap places'

  if (selection.length === 0) {
    return `I looked for ${categories.map((c) => CATEGORY_MAP[c].label).join(', ')} around **${city}**, but didn't find matching places within this radius. Try broadening your category or exploring **${city}** on the Explore Map.`
  }

  if (isItinerary) {
    const morning = selection.find((p) => p.category === 'attractions') || selection[0]
    const lunch = selection.find((p) => p.category === 'restaurants') || selection[1] || selection[0]
    const afternoon = selection.find((p) => p.category === 'parks' || p.category === 'shopping') || selection[2] || selection[0]
    const evening = selection[3] || selection[0]

    return [
      `Here is a suggested **1-Day Explorer Plan for ${city}** grounded in ${sourceNote}:`,
      '',
      `- **Morning (09:00 AM):** Start at **${morning.name}** (${CATEGORY_MAP[morning.category].shortLabel}) — ${morning.description}`,
      `- **Midday (01:00 PM):** Stop by **${lunch.name}** — ${lunch.description}`,
      `- **Afternoon (03:30 PM):** Unwind at **${afternoon.name}** — ${afternoon.description}`,
      `- **Evening (06:30 PM):** Wrap up around **${evening.name}** — ${evening.description}`,
      '',
      `Want custom dates and an interactive route map? Open the **Itinerary Planner** for ${city}, or click any place card below for full details and directions.`,
    ].join('\n')
  }

  const lines = selection.map((p) => {
    const details = [
      CATEGORY_MAP[p.category].shortLabel,
      p.budget === 'free' ? 'Free entry' : p.budget === 'budget' ? 'Budget-friendly' : null,
      p.distanceKm !== undefined ? `${p.distanceKm.toFixed(1)} km from center` : null,
      p.address || null,
    ]
      .filter(Boolean)
      .join(' · ')
    return `- **${p.name}** (${details}) — ${p.description}`
  })

  return [
    `Here are top recommendations in **${city}** (${sourceNote}):`,
    '',
    ...lines,
    '',
    `Click any place card below to inspect verified map coordinates, nearby spots, and directions.`,
  ].join('\n')
}

async function callGemini(prompt: string, systemContext: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) return null
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemContext }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            temperature: 0.5,
            maxOutputTokens: 700,
          },
        }),
        signal: AbortSignal.timeout(15000),
      }
    )

    if (!res.ok) return null
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
    }
    return json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null
  } catch (err) {
    console.warn('Gemini API error:', err)
    return null
  }
}

async function callOpenAI(prompt: string, systemContext: string): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) return null
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini'

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.5,
        max_tokens: 700,
        messages: [
          { role: 'system', content: systemContext },
          { role: 'user', content: prompt },
        ],
      }),
      signal: AbortSignal.timeout(15000),
    })

    if (!res.ok) return null
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    return json.choices?.[0]?.message?.content?.trim() || null
  } catch (err) {
    console.warn('OpenAI API error:', err)
    return null
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      message?: string
      city?: string
      lat?: number
      lon?: number
    }

    const message = body.message?.trim()
    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 })
    }

    const categories = detectCategoriesFromPrompt(message)
    const nearMe = /(near me|nearby|my location|around me|closest)/.test(message.toLowerCase())

    let lat: number
    let lon: number
    let resolvedCity: string
    let resolvedCountry: string | undefined

    if (nearMe && isValidCoordinate(body.lat, body.lon) && body.lat !== undefined && body.lon !== undefined) {
      lat = body.lat
      lon = body.lon
      const rev = await reverseGeocodeNominatim(lat, lon)
      resolvedCity = rev.city
      resolvedCountry = rev.country
    } else {
      const targetCity = extractCityFromPrompt(message, body.city)
      const geo = await searchCityNominatim(targetCity, 1)
      lat = geo[0]?.lat ?? 18.5204
      lon = geo[0]?.lon ?? 73.8567
      resolvedCity = geo[0]?.name ?? targetCity
      resolvedCountry = geo[0]?.country
    }

    const { places, usedDemoFallback } = await queryOverpassPlaces({
      lat,
      lon,
      city: resolvedCity,
      country: resolvedCountry,
      categories,
      radiusMeters: nearMe ? 3500 : 7000,
      limit: 18,
    })

    const groundedList = places
      .slice(0, 10)
      .map(
        (p) =>
          `- ${p.name} [${CATEGORY_MAP[p.category].label}] (${p.budget}, ${p.distanceKm?.toFixed(1) ?? '?'} km, source: ${p.dataSource}${p.address ? `, address: ${p.address}` : ''}${p.openingHours ? `, hours: ${p.openingHours}` : ''})`
      )
      .join('\n')

    const systemContext = [
      'You are Smart City Explorer AI, a helpful urban travel & civic discovery assistant.',
      `Current target city: ${resolvedCity}${resolvedCountry ? `, ${resolvedCountry}` : ''}.`,
      'Ground your answer in the verified place data below. Never invent fake ratings, phone numbers, prices, or opening hours that are not provided.',
      'Be concise, practical, and structure suggestions clearly with bullet points.',
      '',
      'Available places data:',
      groundedList || 'No specific POIs retrieved for this query.',
    ].join('\n')

    let reply: string | null = null
    let mode: 'gemini' | 'openai' | 'demo' = 'demo'

    reply = await callGemini(message, systemContext)
    if (reply) {
      mode = 'gemini'
    } else {
      reply = await callOpenAI(message, systemContext)
      if (reply) {
        mode = 'openai'
      }
    }

    if (!reply) {
      mode = 'demo'
      reply = buildDemoAssistantReply(message, resolvedCity, places, categories, usedDemoFallback)
    }

    return NextResponse.json({
      reply,
      mode,
      city: resolvedCity,
      usedDemoFallback,
      places: places.slice(0, 6),
    })
  } catch (error) {
    console.error('Assistant API error:', error)
    return NextResponse.json(
      { error: 'Assistant could not process your request' },
      { status: 500 }
    )
  }
}
