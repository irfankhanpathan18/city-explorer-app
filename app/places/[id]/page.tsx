'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Bike,
  Bookmark,
  Car,
  Clock,
  ExternalLink,
  Footprints,
  Globe,
  Heart,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  Star,
} from 'lucide-react'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { InteractiveMap } from '@/components/interactive-map'
import { PlacesGrid } from '@/components/places-grid'
import { CategoryIcon } from '@/components/category-icon'
import { useAuth } from '@/components/auth-provider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { BUDGET_LABELS, CATEGORY_MAP } from '@/lib/categories'
import type { DirectionResult, PlaceItem, TravelMode } from '@/lib/types'
import { toast } from 'sonner'

export default function PlaceDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const placeId = decodeURIComponent(params.id)

  const {
    getCachedPlace,
    recordRecentPlace,
    isSaved,
    isFavorite,
    toggleSavedPlace,
    toggleFavorite,
    addReview,
    getReviewsForPlace,
  } = useAuth()

  const [place, setPlace] = useState<PlaceItem | null>(null)
  const [nearby, setNearby] = useState<PlaceItem[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Directions state
  const [travelMode, setTravelMode] = useState<TravelMode>('foot-walking')
  const [directions, setDirections] = useState<DirectionResult | null>(null)
  const [isRouting, setIsRouting] = useState(false)
  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null)

  // User review state
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      setIsLoading(true)
      const cached = getCachedPlace(placeId)
      if (cached && active) {
        setPlace(cached)
      }

      try {
        const res = await fetch(`/api/places/${encodeURIComponent(placeId)}`)
        if (res.ok) {
          const data = (await res.json()) as { place: PlaceItem; nearby: PlaceItem[] }
          if (active && data.place) {
            setPlace(data.place)
            setNearby(data.nearby || [])
            recordRecentPlace(data.place)
          }
        } else if (cached && active) {
          recordRecentPlace(cached)
          const nearRes = await fetch(
            `/api/places?lat=${cached.lat}&lon=${cached.lon}&radiusKm=3&limit=8`
          )
          if (nearRes.ok) {
            const nearData = (await nearRes.json()) as { places: PlaceItem[] }
            if (active) {
              setNearby((nearData.places || []).filter((p) => p.id !== cached.id).slice(0, 6))
            }
          }
        }
      } catch (err) {
        console.error('Failed to load place detail:', err)
      } finally {
        if (active) setIsLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeId])

  const handleCalculateDirections = async (modeOverride?: TravelMode) => {
    if (!place) return
    const activeMode = modeOverride || travelMode

    const computeRoute = async (originLat: number, originLon: number) => {
      setIsRouting(true)
      try {
        const res = await fetch('/api/directions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fromLat: originLat,
            fromLon: originLon,
            toLat: place.lat,
            toLon: place.lon,
            mode: activeMode,
          }),
        })
        if (res.ok) {
          const data = (await res.json()) as DirectionResult
          setDirections(data)
        } else {
          toast.error('Could not compute route')
        }
      } catch {
        toast.error('Failed to fetch directions')
      } finally {
        setIsRouting(false)
      }
    }

    if (userLocation) {
      await computeRoute(userLocation.lat, userLocation.lon)
      return
    }

    if (navigator.geolocation) {
      setIsRouting(true)
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const coords = { lat: pos.coords.latitude, lon: pos.coords.longitude }
          setUserLocation(coords)
          await computeRoute(coords.lat, coords.lon)
        },
        async () => {
          // Fallback to a ~1.5km city-center offset if user declines GPS
          const fallbackOrigin = { lat: place.lat - 0.012, lon: place.lon - 0.012 }
          setUserLocation(fallbackOrigin)
          toast.info('GPS unavailable — showing route from nearby central point')
          await computeRoute(fallbackOrigin.lat, fallbackOrigin.lon)
        },
        { timeout: 5000 }
      )
    } else {
      const fallbackOrigin = { lat: place.lat - 0.012, lon: place.lon - 0.012 }
      setUserLocation(fallbackOrigin)
      await computeRoute(fallbackOrigin.lat, fallbackOrigin.lon)
    }
  }

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!place) return
    if (!reviewComment.trim()) {
      toast.error('Please write a brief note for your review')
      return
    }
    addReview(place, reviewRating, reviewComment)
    setReviewComment('')
    toast.success('Review saved to your Explorer profile')
  }

  if (isLoading && !place) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-12 space-y-6">
          <div className="h-64 rounded-2xl bg-muted/60 animate-pulse" />
          <div className="h-96 rounded-2xl bg-muted/60 animate-pulse" />
        </main>
        <Footer />
      </div>
    )
  }

  if (!place) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-20 text-center space-y-4">
          <h1 className="text-2xl font-bold text-foreground">Place Not Found</h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            This location could not be retrieved from OpenStreetMap or local cache.
          </p>
          <Button asChild>
            <Link href="/explore">Return to City Explorer</Link>
          </Button>
        </main>
        <Footer />
      </div>
    )
  }

  const meta = CATEGORY_MAP[place.category]
  const saved = isSaved(place.id)
  const favorite = isFavorite(place.id)
  const localReviews = getReviewsForPlace(place.id)
  const avgUserRating =
    localReviews.length > 0
      ? (localReviews.reduce((s, r) => s + r.rating, 0) / localReviews.length).toFixed(1)
      : null

  const heroImage =
    place.imageUrl ||
    `/api/wiki-image?title=${encodeURIComponent(place.wikipedia || '')}&city=${encodeURIComponent(place.name)}`

  const osmUrl =
    place.osmType && place.osmId
      ? `https://www.openstreetmap.org/${place.osmType}/${place.osmId}`
      : `https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lon}#map=16/${place.lat}/${place.lon}`

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8 space-y-10">
        <div className="flex items-center justify-between gap-4">
          <Button variant="ghost" size="sm" onClick={() => router.back()} className="gap-1.5">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={favorite ? 'default' : 'outline'}
              size="sm"
              onClick={() => toggleFavorite(place)}
            >
              <Heart className={`w-4 h-4 ${favorite ? 'fill-current' : ''}`} />
              {favorite ? 'Favorited' : 'Favorite'}
            </Button>
            <Button
              type="button"
              variant={saved ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => toggleSavedPlace(place)}
            >
              <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
              {saved ? 'Saved' : 'Save'}
            </Button>
          </div>
        </div>

        {/* Hero Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="relative h-64 sm:h-80 rounded-2xl overflow-hidden border border-border/70 bg-slate-900">
              <img
                src={heroImage}
                alt={place.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-white/15 text-white border-white/25 backdrop-blur-sm">
                    <CategoryIcon category={place.category} className="w-3.5 h-3.5" />
                    {meta.label}
                  </Badge>
                  <Badge className="bg-black/50 text-sky-200 border-white/20 backdrop-blur-sm">
                    {place.dataSource === 'openstreetmap'
                      ? 'Verified OpenStreetMap Data'
                      : place.dataSource === 'lamatic'
                        ? 'Lamatic AI Curated'
                        : 'Sample / Demo Data'}
                  </Badge>
                </div>
                <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">{place.name}</h1>
                <p className="text-sm text-slate-200 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-sky-300 shrink-0" />
                  <span>{place.address || `${place.city}${place.country ? `, ${place.country}` : ''}`}</span>
                </p>
              </div>
            </div>

            <Card className="p-6 space-y-4">
              <h2 className="text-lg font-bold text-foreground">Overview &amp; Verified Details</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{place.description}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/60 text-sm">
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-foreground">Opening Hours</p>
                    <p className="text-xs text-muted-foreground">
                      {place.openingHours || 'Not listed in OpenStreetMap'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-foreground">Contact Phone</p>
                    <p className="text-xs text-muted-foreground">
                      {place.phone || 'Not listed in OpenStreetMap'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Globe className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-foreground">Official Website &amp; Map</p>
                    <div className="flex flex-wrap gap-3 mt-0.5 text-xs">
                      {place.website ? (
                        <a
                          href={place.website}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary hover:underline inline-flex items-center gap-1"
                        >
                          Visit Website <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground">Website not listed</span>
                      )}
                      <a
                        href={osmUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary hover:underline inline-flex items-center gap-1"
                      >
                        View on OpenStreetMap <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Star className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-foreground">Budget &amp; Ratings</p>
                    <p className="text-xs text-muted-foreground">
                      {BUDGET_LABELS[place.budget].label} ·{' '}
                      {avgUserRating
                        ? `${avgUserRating}/5 (${localReviews.length} user review${localReviews.length > 1 ? 's' : ''})`
                        : 'No user reviews yet'}
                    </p>
                  </div>
                </div>
              </div>
            </Card>

            {/* User Reviews */}
            <Card className="p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-foreground">Explorer Reviews &amp; Notes</h2>
                <span className="text-xs text-muted-foreground">
                  Community notes (no synthetic ratings)
                </span>
              </div>

              <form onSubmit={handleReviewSubmit} className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground">Your Rating:</span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setReviewRating(n)}
                      className="p-1"
                      aria-label={`Rate ${n} stars`}
                    >
                      <Star
                        className={`w-4 h-4 ${
                          n <= reviewRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-muted-foreground'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <Textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share tips, accessibility notes, or your visit experience..."
                />
                <Button type="submit" size="sm">
                  Post Review
                </Button>
              </form>

              {localReviews.length > 0 ? (
                <div className="space-y-3 pt-3 border-t border-border/60">
                  {localReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-3 rounded-xl bg-muted/40 border border-border/50 space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground">{rev.authorName}</span>
                        <span className="text-amber-500 font-semibold">{rev.rating} ★</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Be the first to record a review or personal note for {place.name}.
                </p>
              )}
            </Card>
          </div>

          {/* Right Column: Interactive Map & Directions */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-20">
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-foreground">Location &amp; Directions</h2>
                <span className="text-xs font-mono text-muted-foreground">
                  {place.lat.toFixed(4)}, {place.lon.toFixed(4)}
                </span>
              </div>

              <InteractiveMap
                center={{ lat: place.lat, lon: place.lon }}
                places={[place, ...nearby.slice(0, 4)]}
                selectedPlaceId={place.id}
                userLocation={userLocation}
                routeCoordinates={directions?.coordinates}
                heightClass="h-[320px]"
              />

              <div className="space-y-3 pt-2">
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'foot-walking', label: 'Walk', icon: Footprints },
                      { id: 'cycling-regular', label: 'Cycle', icon: Bike },
                      { id: 'driving-car', label: 'Drive', icon: Car },
                    ] as const
                  ).map((m) => {
                    const Icon = m.icon
                    return (
                      <Button
                        key={m.id}
                        type="button"
                        size="sm"
                        variant={travelMode === m.id ? 'default' : 'outline'}
                        onClick={() => {
                          setTravelMode(m.id)
                          handleCalculateDirections(m.id)
                        }}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {m.label}
                      </Button>
                    )
                  })}
                </div>

                <Button
                  type="button"
                  onClick={() => handleCalculateDirections()}
                  disabled={isRouting}
                  className="w-full"
                >
                  {isRouting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Calculating Route...
                    </>
                  ) : (
                    <>
                      <Navigation className="w-4 h-4" />
                      Get Directions From My Location
                    </>
                  )}
                </Button>

                {directions && (
                  <div className="p-4 rounded-xl bg-muted/50 border border-border/60 space-y-2.5">
                    <div className="flex items-center justify-between text-sm font-semibold">
                      <span>
                        {directions.distanceKm.toFixed(2)} km · {directions.durationMinutes} min
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        {directions.provider === 'openrouteservice'
                          ? 'OpenRouteService'
                          : directions.provider === 'osrm'
                            ? 'OSRM Routing'
                            : 'Estimated Distance'}
                      </Badge>
                    </div>
                    <ul className="space-y-1.5 max-h-44 overflow-y-auto text-xs text-muted-foreground">
                      {directions.steps.slice(0, 8).map((step, i) => (
                        <li key={i} className="flex justify-between gap-2">
                          <span>
                            {i + 1}. {step.instruction}
                          </span>
                          <span className="shrink-0 font-mono">{step.distanceMeters}m</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>

        {/* Nearby Places */}
        {nearby.length > 0 && (
          <section className="space-y-4 pt-4 border-t border-border/60">
            <h2 className="text-2xl font-bold text-foreground">
              Nearby Attractions &amp; Essentials
            </h2>
            <PlacesGrid places={nearby} />
          </section>
        )}
      </main>

      <Footer />
    </div>
  )
}
