'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  Compass,
  Flame,
  MapPin,
  Route,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { CitySearchForm } from '@/components/city-search-form'
import { PlacesGrid } from '@/components/places-grid'
import { InteractiveMap } from '@/components/interactive-map'
import { CategoryIcon } from '@/components/category-icon'
import { useAuth } from '@/components/auth-provider'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { BUDGET_LABELS, PLACE_CATEGORIES } from '@/lib/categories'
import { DEMO_CITY_DATA, FEATURED_DESTINATIONS } from '@/lib/curated-data'
import type { PlaceCategory, PlaceItem } from '@/lib/types'
import { toast } from 'sonner'

const QUICK_CITIES = ['Pune', 'Paris', 'Tokyo', 'Singapore', 'London', 'New York']

export default function HomePage() {
  const router = useRouter()
  const { user, workspace, recordRecentSearch, cachePlaceForDetail } = useAuth()

  const [places, setPlaces] = useState<PlaceItem[]>([])
  const [cityName, setCityName] = useState('')
  const [center, setCenter] = useState<{ lat: number; lon: number }>({
    lat: 18.5204,
    lon: 73.8567,
  })
  const [activeCategory, setActiveCategory] = useState<PlaceCategory | 'all'>('all')
  const [usedDemoFallback, setUsedDemoFallback] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null)

  const handleSearch = async (city: string, coords?: { lat: number; lon: number }) => {
    setCityName(city)
    setIsLoading(true)
    setActiveCategory('all')

    try {
      const url = new URL('/api/places', window.location.origin)
      url.searchParams.set('city', city)
      if (coords) {
        url.searchParams.set('lat', String(coords.lat))
        url.searchParams.set('lon', String(coords.lon))
      }
      url.searchParams.set('limit', '36')

      const res = await fetch(url.toString())
      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || 'Could not find city')
        setPlaces([])
        return
      }

      setPlaces(data.places || [])
      if (data.center) setCenter(data.center)
      setCityName(data.city || city)
      setUsedDemoFallback(Boolean(data.usedDemoFallback))
      recordRecentSearch({ query: city, city: data.city || city, category: 'all' })
    } catch (error) {
      console.error('Error exploring city:', error)
      toast.error('Failed to fetch city locations')
      setPlaces([])
    } finally {
      setIsLoading(false)
    }
  }

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser')
      return
    }
    setIsLoading(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const url = `/api/places?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&limit=36`
          const res = await fetch(url)
          const data = await res.json()
          if (res.ok) {
            setPlaces(data.places || [])
            setCenter(data.center)
            setCityName(data.city || 'Your Area')
            setUsedDemoFallback(Boolean(data.usedDemoFallback))
            recordRecentSearch({
              query: 'Current GPS Location',
              city: data.city || 'Your Area',
              category: 'all',
            })
          }
        } catch {
          toast.error('Unable to load places near your location')
        } finally {
          setIsLoading(false)
        }
      },
      () => {
        setIsLoading(false)
        toast.error('Location access denied. Please enter a city name.')
      }
    )
  }

  const visiblePlaces = useMemo(() => {
    if (activeCategory === 'all') return places
    return places.filter((p) => p.category === activeCategory)
  }, [places, activeCategory])

  // Personalized recommendations from user's homeCity / preferredInterests / curated data
  const recommendedPlaces = useMemo(() => {
    const preferredCats = user?.preferredInterests?.length
      ? user.preferredInterests
      : (['attractions', 'parks', 'restaurants'] as PlaceCategory[])
    const homeKey = (user?.homeCity || workspace.recentSearches[0]?.city || 'pune')
      .toLowerCase()
      .trim()
    const seed = DEMO_CITY_DATA[homeKey] || DEMO_CITY_DATA.pune

    const allSeed: PlaceItem[] = seed.places.map((p) => ({
      ...p,
      city: homeKey.charAt(0).toUpperCase() + homeKey.slice(1),
      country: seed.country,
      dataSource: 'demo',
    }))

    const matched = allSeed.filter((p) => preferredCats.includes(p.category))
    return (matched.length >= 3 ? matched : allSeed).slice(0, 3)
  }, [user?.homeCity, user?.preferredInterests, workspace.recentSearches])

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-sky-500/8 via-teal-500/5 to-background">
          <div
            className="absolute inset-0 pointer-events-none opacity-40 dark:opacity-25"
            style={{
              backgroundImage:
                'radial-gradient(circle at 15% 20%, rgba(14,165,233,0.22), transparent 38%), radial-gradient(circle at 85% 25%, rgba(20,184,166,0.2), transparent 40%)',
            }}
          />

          <div className="container mx-auto px-4 py-14 md:py-20 relative">
            <div className="max-w-4xl mx-auto text-center space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Live OpenStreetMap + AI Urban Intelligence
              </div>

              <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-foreground leading-[1.1]">
                Explore every city with{' '}
                <span className="bg-gradient-to-r from-sky-600 via-cyan-500 to-teal-500 bg-clip-text text-transparent">
                  smart precision
                </span>
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                Discover verified attractions, restaurants, healthcare, transit hubs, parks, and
                emergency services—complete with interactive maps, turn-by-turn directions, AI
                assistance, and custom itineraries.
              </p>

              <div className="pt-2">
                <CitySearchForm
                  onSearch={handleSearch}
                  onUseMyLocation={handleUseLocation}
                  isLoading={isLoading}
                />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <span className="text-xs text-muted-foreground mr-1">Popular cities:</span>
                {QUICK_CITIES.map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => handleSearch(city)}
                    className="px-3 py-1 rounded-full text-xs font-medium bg-card hover:bg-primary/10 hover:text-primary border border-border/70 transition-colors"
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Live Search Results (appears immediately after searching on homepage) */}
        {(places.length > 0 || isLoading) && (
          <section className="container mx-auto px-4 py-12 border-b border-border/60">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                    Discover {cityName}
                  </h2>
                  <Badge variant={usedDemoFallback ? 'secondary' : 'outline'}>
                    {usedDemoFallback ? 'Sample / Demo Fallback' : 'Verified OpenStreetMap'}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Showing {visiblePlaces.length} places around {cityName}. Click any card or
                  marker for full details.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/explore?city=${encodeURIComponent(cityName)}`}>
                    Open Full Map &amp; Filters
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
                <Button asChild size="sm">
                  <Link href={`/itinerary?city=${encodeURIComponent(cityName)}`}>
                    <Route className="w-4 h-4" />
                    Plan Trip
                  </Link>
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-6">
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  activeCategory === 'all'
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-card text-muted-foreground border-border hover:text-foreground'
                }`}
              >
                All ({places.length})
              </button>
              {PLACE_CATEGORIES.map((cat) => {
                const count = places.filter((p) => p.category === cat.id).length
                if (count === 0) return null
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      activeCategory === cat.id
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-card text-muted-foreground border-border hover:text-foreground'
                    }`}
                  >
                    <CategoryIcon category={cat.id} className="w-3.5 h-3.5" />
                    {cat.shortLabel} ({count})
                  </button>
                )
              })}
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-72 rounded-xl bg-muted/60 animate-pulse border border-border/50"
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-8">
                <InteractiveMap
                  center={center}
                  places={visiblePlaces.slice(0, 30)}
                  selectedPlaceId={selectedPlaceId}
                  heightClass="h-[360px]"
                  onSelectPlace={(p) => setSelectedPlaceId(p.id)}
                  onOpenPlaceDetail={(p) => {
                    cachePlaceForDetail(p)
                    router.push(`/places/${encodeURIComponent(p.id)}`)
                  }}
                />
                <PlacesGrid
                  places={visiblePlaces}
                  selectedPlaceId={selectedPlaceId}
                  onSelectPlace={(p) => setSelectedPlaceId(p.id)}
                  maxItems={9}
                />
              </div>
            )}
          </section>
        )}

        {/* 10 Smart City Categories */}
        <section className="container mx-auto px-4 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-1">
                Complete Urban Coverage
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                Explore by City Essential
              </h2>
            </div>
            <Link
              href="/explore"
              className="text-sm font-semibold text-primary inline-flex items-center gap-1 hover:underline"
            >
              Launch Interactive Explorer <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {PLACE_CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                href={`/explore?category=${cat.id}&city=${encodeURIComponent(cityName || 'Pune')}`}
                className="group p-4 rounded-xl border border-border/70 bg-card hover:border-primary/50 hover:shadow-md transition-all flex flex-col justify-between gap-3"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform"
                  style={{ backgroundColor: cat.colorHex }}
                >
                  <CategoryIcon category={cat.id} className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                    {cat.label}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    {cat.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Featured & Trending Destinations */}
        <section className="container mx-auto px-4 py-12 bg-muted/30 rounded-3xl border border-border/50">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1">
                <Flame className="w-3.5 h-3.5" />
                Trending Destinations
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                Featured Cities to Explore
              </h2>
            </div>
            <p className="text-sm text-muted-foreground max-w-md">
              Jump directly into curated destinations with live OpenStreetMap places and smart
              itineraries.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURED_DESTINATIONS.map((dest) => (
              <Card
                key={dest.slug}
                className="overflow-hidden p-0 gap-0 border-border/70 hover:border-primary/50 transition-all group flex flex-col justify-between"
              >
                <div>
                  <div className={`relative h-48 overflow-hidden bg-gradient-to-br ${dest.gradient}`}>
                    <img
                      src={dest.imageUrl}
                      alt={`${dest.city}, ${dest.country}`}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <Badge className="bg-black/60 text-white border-white/20 backdrop-blur-sm">
                        <TrendingUp className="w-3 h-3 text-amber-400" />
                        #{dest.trendingRank} Trending
                      </Badge>
                    </div>
                    <div className="absolute bottom-3 left-4 right-4 text-white">
                      <p className="text-xs font-medium text-sky-200 flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {dest.country} · Best: {dest.bestTime}
                      </p>
                      <h3 className="text-xl font-bold mt-0.5">{dest.city}</h3>
                    </div>
                  </div>

                  <div className="p-5 space-y-3">
                    <p className="text-sm font-medium text-foreground">{dest.tagline}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                      {dest.description}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {dest.highlights.slice(0, 3).map((hl) => (
                        <span
                          key={hl}
                          className="text-[11px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground"
                        >
                          {hl}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2 flex items-center justify-between border-t border-border/50">
                  <span className="text-xs font-medium text-muted-foreground">
                    Budget: {BUDGET_LABELS[dest.budgetLevel].label}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/itinerary?city=${encodeURIComponent(dest.city)}`}>
                        Plan Trip
                      </Link>
                    </Button>
                    <Button asChild size="sm">
                      <Link href={`/explore?city=${encodeURIComponent(dest.city)}`}>
                        Explore
                      </Link>
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Personalized Recommendations */}
        <section className="container mx-auto px-4 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-1">
                Tailored For You
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                {user
                  ? `Recommended for ${user.name.split(' ')[0]}`
                  : 'Popular & Budget-Friendly Picks'}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                {user
                  ? `Based on your interests (${user.preferredInterests.join(', ')}) and ${user.homeCity || 'Pune'} highlights.`
                  : 'Sample highlights from our curated dataset. Sign in or search any city for live OpenStreetMap recommendations.'}
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href={user ? '/dashboard' : '/auth'}>
                {user ? 'Customize Preferences' : 'Personalize Feed'}
              </Link>
            </Button>
          </div>

          <PlacesGrid places={recommendedPlaces} />
        </section>

        {/* AI Assistant & Itinerary Feature Band */}
        <section className="container mx-auto px-4 pb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-6 md:p-8 bg-gradient-to-br from-sky-500/10 via-card to-card border-border/70 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-foreground">AI-Powered City Assistant</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Ask natural-language questions like &ldquo;What are the best places to visit in
                  Pune?&rdquo; or &ldquo;Find hospitals near my location&rdquo;. Grounded in live
                  city data with graceful Demo AI Mode when no key is set.
                </p>
              </div>
              <Button asChild className="w-fit">
                <Link href="/assistant">
                  Ask City Assistant
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </Card>

            <Card className="p-6 md:p-8 bg-gradient-to-br from-teal-500/10 via-card to-card border-border/70 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                  <Compass className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-foreground">
                  Smart Travel Itinerary Planner
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Pick a city, travel dates, interests, and budget to auto-generate a chronological
                  multi-day schedule plotted on an interactive route map.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Button asChild variant="secondary" className="w-fit">
                  <Link href="/itinerary">
                    Build Itinerary
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
                <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  Save plans to Dashboard
                </span>
              </div>
            </Card>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
