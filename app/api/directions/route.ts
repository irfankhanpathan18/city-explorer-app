import { NextRequest, NextResponse } from 'next/server'
import { estimateDurationMinutes, haversineDistanceKm, isValidCoordinate } from '@/lib/geo'
import type { DirectionResult, DirectionStep, TravelMode } from '@/lib/types'

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      fromLat?: number
      fromLon?: number
      toLat?: number
      toLon?: number
      mode?: TravelMode
    }

    const { fromLat, fromLon, toLat, toLon, mode = 'foot-walking' } = body

    if (
      !isValidCoordinate(fromLat, fromLon) ||
      !isValidCoordinate(toLat, toLon) ||
      fromLat === undefined ||
      fromLon === undefined ||
      toLat === undefined ||
      toLon === undefined
    ) {
      return NextResponse.json(
        { error: 'Valid origin and destination coordinates are required.' },
        { status: 400 }
      )
    }

    const orsKey = process.env.OPENROUTESERVICE_API_KEY
    if (orsKey) {
      try {
        const orsUrl = `https://api.openrouteservice.org/v2/directions/${mode}/geojson`
        const orsRes = await fetch(orsUrl, {
          method: 'POST',
          headers: {
            Authorization: orsKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            coordinates: [
              [fromLon, fromLat],
              [toLon, toLat],
            ],
          }),
          signal: AbortSignal.timeout(8000),
        })

        if (orsRes.ok) {
          const geo = (await orsRes.json()) as {
            features?: Array<{
              geometry?: { coordinates?: [number, number][] }
              properties?: {
                summary?: { distance?: number; duration?: number }
                segments?: Array<{
                  steps?: Array<{
                    instruction: string
                    distance: number
                    duration: number
                  }>
                }>
              }
            }>
          }

          const feature = geo.features?.[0]
          const summary = feature?.properties?.summary
          const coords = feature?.geometry?.coordinates || []
          const rawSteps = feature?.properties?.segments?.[0]?.steps || []

          if (summary && coords.length > 0) {
            const result: DirectionResult = {
              mode,
              distanceKm: Math.round((summary.distance || 0) / 10) / 100,
              durationMinutes: Math.max(1, Math.round((summary.duration || 0) / 60)),
              coordinates: coords.map(([lon, lat]) => [lat, lon]),
              steps: rawSteps.map((s) => ({
                instruction: s.instruction,
                distanceMeters: Math.round(s.distance),
                durationSeconds: Math.round(s.duration),
              })),
              provider: 'openrouteservice',
            }
            return NextResponse.json(result)
          }
        }
      } catch (err) {
        console.warn('OpenRouteService failed, falling back to OSRM:', err)
      }
    }

    // Try public OSRM routing server
    try {
      const osrmProfile =
        mode === 'foot-walking' ? 'foot' : mode === 'cycling-regular' ? 'bike' : 'driving'
      const osrmUrl = `https://router.project-osrm.org/route/v1/${osrmProfile}/${fromLon},${fromLat};${toLon},${toLat}?overview=full&geometries=geojson&steps=true`
      const osrmRes = await fetch(osrmUrl, {
        signal: AbortSignal.timeout(7000),
      })
      if (osrmRes.ok) {
        const osrmData = (await osrmRes.json()) as {
          routes?: Array<{
            distance: number
            duration: number
            geometry?: { coordinates?: [number, number][] }
            legs?: Array<{
              steps?: Array<{
                name?: string
                distance: number
                duration: number
                maneuver?: { type?: string; modifier?: string }
              }>
            }>
          }>
        }
        const route = osrmData.routes?.[0]
        const coords = route?.geometry?.coordinates || []
        if (route && coords.length > 0) {
          const steps: DirectionStep[] = (route.legs?.[0]?.steps || []).map((st) => {
            const action = st.maneuver?.type || 'Continue'
            const mod = st.maneuver?.modifier ? ` ${st.maneuver.modifier}` : ''
            const road = st.name ? ` onto ${st.name}` : ''
            return {
              instruction: `${action.charAt(0).toUpperCase() + action.slice(1)}${mod}${road}`,
              distanceMeters: Math.round(st.distance),
              durationSeconds: Math.round(st.duration),
            }
          })

          const result: DirectionResult = {
            mode,
            distanceKm: Math.round((route.distance / 1000) * 100) / 100,
            durationMinutes: Math.max(1, Math.round(route.duration / 60)),
            coordinates: coords.map(([lon, lat]) => [lat, lon]),
            steps,
            provider: 'osrm',
          }
          return NextResponse.json(result)
        }
      }
    } catch (err) {
      console.warn('OSRM routing failed, falling back to estimated route:', err)
    }

    // Haversine straight-line estimation fallback
    const distanceKm = haversineDistanceKm(fromLat, fromLon, toLat, toLon)
    const durationMinutes = estimateDurationMinutes(distanceKm, mode)
    const result: DirectionResult = {
      mode,
      distanceKm,
      durationMinutes,
      coordinates: [
        [fromLat, fromLon],
        [toLat, toLon],
      ],
      steps: [
        {
          instruction: `Head directly toward destination (${distanceKm.toFixed(2)} km straight-line distance)`,
          distanceMeters: Math.round(distanceKm * 1000),
          durationSeconds: durationMinutes * 60,
        },
      ],
      provider: 'estimated',
    }
    return NextResponse.json(result)
  } catch (error) {
    console.error('Directions API error:', error)
    return NextResponse.json({ error: 'Failed to calculate directions' }, { status: 500 })
  }
}
