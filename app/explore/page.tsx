'use client'

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Filter,
  LayoutGrid,
  Map as MapIcon,
  RotateCcw,
  SlidersHorizontal,
  SplitSquareHorizontal,
} from 'lucide-react'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { CitySearchForm } from '@/components/city-search-form'
import { InteractiveMap } from '@/components/interactive-map'
import { PlaceCard } from '@/components/place-card'
import { PlacesGrid } from '@/components/places-grid'
import { CategoryIcon } from '@/components/category-icon'
import { useAuth } from '@/components/auth-provider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { BUDGET_LABELS, PLACE_CATEGORIES, normalizeCategory } from '@/lib/categories'
import type { BudgetTier, PlaceCategory, PlaceItem, SortOption } from '@/lib/types'
import { toast } from 'sonner'

function ExploreContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { recordRecentSearch, cachePlaceForDetail, getReviewsForPlace } = useAuth()

  const initialCity = searchParams.get('city') || 'Pune'
  const initialCatParam = searchParams.get('category')
  const initialCategory: PlaceCategory | 'all' =
    initialCatParam && initialCatParam !== 'all' ? normalizeCategory(initialCatParam) : 'all'

  const [city, setCity] = useState(initialCity)
  const [center, setCenter] = useState<{ lat: number; lon: number }>({
    lat: 18.5204,
    lon: 73.8567,
  })
  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null)
  const [places, setPlaces] = useState<PlaceItem[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [usedDemoFallback, setUsedDemoFallback] = useState(false)
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null)

  // Filters & sorting
  const [selectedCategory, setSelectedCategory] = useState<PlaceCategory | 'all'>(initialCategory)
  const [budgetFilter, setBudgetFilter] = useState<BudgetTier | 'all'>('all')
  const [radiusKm, setRadiusKm] = useState<number>(8)
  const [minRating, setMinRating] = useState<number>(0)
  const [keyword, setKeyword] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('popularity')
  const [viewMode, setViewMode] = useState<'split' | 'map' | 'grid'>('split')

  const fetchCityPlaces = useCallback(
    async (opts: {
      cityQuery?: string
      coords?: { lat: number; lon: number }
      radius?: number
      category?: PlaceCategory | 'all'
    }) => {
      setIsLoading(true)
      try {
        const url = new URL('/api/places', window.location.origin)
        if (opts.cityQuery) url.searchParams.set('city', opts.cityQuery)
        if (opts.coords) {
          url.searchParams.set('lat', String(opts.coords.lat))
          url.searchParams.set('lon', String(opts.coords.lon))
        }
        url.searchParams.set('radiusKm', String(opts.radius ?? radiusKm))
        url.searchParams.set('limit', '75')
        if (opts.category && opts.category !== 'all') {
          url.searchParams.set('categories', opts.category)
        }

        const res = await fetch(url.toString())
        const data = await res.json()
        if (!res.ok) {
          toast.error(data.error || 'Could not load city locations')
          setPlaces([])
          return
        }

        setPlaces(data.places || [])
        if (data.center) setCenter(data.center)
        if (data.city) setCity(data.city)
        setUsedDemoFallback(Boolean(data.usedDemoFallback))
        recordRecentSearch({
          query: opts.cityQuery || 'Nearby Location',
          city: data.city || opts.cityQuery || 'Selected City',
          category: opts.category || 'all',
        })
      } catch (err) {
        console.error(err)
        toast.error('Failed to fetch places')
      } finally {
        setIsLoading(false)
      }
    },
    [radiusKm, recordRecentSearch]
  )

  useEffect(() => {
    fetchCityPlaces({
      cityQuery: initialCity,
      category: initialCategory,
      radius: 8,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported in your browser')
      return
    }
    setIsLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lon: pos.coords.longitude }
        setUserLocation(coords)
        fetchCityPlaces({ coords, radius: radiusKm, category: selectedCategory })
      },
      () => {
        setIsLoading(false)
        toast.error('Location permission denied')
      }
    )
  }

  const filteredPlaces = useMemo(() => {
    const kw = keyword.toLowerCase().trim()

    const list = places.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false
      if (budgetFilter !== 'all' && p.budget !== budgetFilter) return false
      if (p.distanceKm !== undefined && p.distanceKm > radiusKm) return false

      if (minRating > 0) {
        const localRevs = getReviewsForPlace(p.id)
        const effectiveRating =
          localRevs.length > 0
            ? localRevs.reduce((acc, r) => acc + r.rating, 0) / localRevs.length
            : p.rating || 0
        if (effectiveRating < minRating) return false
      }

      if (kw) {
        const hay = `${p.name} ${p.description} ${p.address || ''} ${p.subCategory || ''}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'distance') {
        return (a.distanceKm ?? 999) - (b.distanceKm ?? 999)
      }
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name)
      }
      if (sortBy === 'rating') {
        return (b.rating ?? 0) - (a.rating ?? 0) || b.popularityScore - a.popularityScore
      }
      return b.popularityScore - a.popularityScore
    })
  }, [
    places,
    selectedCategory,
    budgetFilter,
    radiusKm,
    minRating,
    keyword,
    sortBy,
    getReviewsForPlace,
  ])

  const resetFilters = () => {
    setSelectedCategory('all')
    setBudgetFilter('all')
    setRadiusKm(8)
    setMinRating(0)
    setKeyword('')
    setSortBy('popularity')
  }

  return (
    <main className="flex-1 container mx-auto px-4 py-8 space-y-6">
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                Explore {city}
              </h1>
              <Badge variant={usedDemoFallback ? 'secondary' : 'outline'}>
                {usedDemoFallback
                  ? 'Sample / Demo Dataset'
                  : 'Verified OpenStreetMap Data'}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Filter by category, budget, distance radius, and explore live locations on the
              interactive OpenStreetMap view.
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-muted/70 p-1 rounded-xl w-fit">
            <Button
              type="button"
              size="sm"
              variant={viewMode === 'split' ? 'default' : 'ghost'}
              onClick={() => setViewMode('split')}
              className="rounded-lg gap-1.5"
            >
              <SplitSquareHorizontal className="w-4 h-4" />
              Split
            </Button>
            <Button
              type="button"
              size="sm"
              variant={viewMode === 'map' ? 'default' : 'ghost'}
              onClick={() => setViewMode('map')}
              className="rounded-lg gap-1.5"
            >
              <MapIcon className="w-4 h-4" />
              Map
            </Button>
            <Button
              type="button"
              size="sm"
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              onClick={() => setViewMode('grid')}
              className="rounded-lg gap-1.5"
            >
              <LayoutGrid className="w-4 h-4" />
              Cards
            </Button>
          </div>
        </div>

        <CitySearchForm
          initialValue={city}
          onSearch={(newCity, coords) =>
            fetchCityPlaces({
              cityQuery: newCity,
              coords,
              radius: radiusKm,
              category: selectedCategory,
            })
          }
          onUseMyLocation={handleUseLocation}
          isLoading={isLoading}
        />
      </div>

      {/* Category Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => {
            setSelectedCategory('all')
            fetchCityPlaces({ cityQuery: city, category: 'all', radius: radiusKm })
          }}
          className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
            selectedCategory === 'all'
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-card text-muted-foreground border-border hover:text-foreground'
          }`}
        >
          All Categories
        </button>
        {PLACE_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setSelectedCategory(cat.id)
              fetchCityPlaces({ cityQuery: city, category: cat.id, radius: radiusKm })
            }}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
              selectedCategory === cat.id
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-card text-muted-foreground border-border hover:text-foreground'
            }`}
          >
            <CategoryIcon category={cat.id} className="w-3.5 h-3.5" />
            {cat.shortLabel}
          </button>
        ))}
      </div>

      {/* Smart Filters Bar */}
      <div className="p-4 rounded-2xl border border-border/70 bg-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Filter by keyword
          </label>
          <Input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Name, street, cuisine..."
            className="h-9"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Budget Tier</label>
          <select
            value={budgetFilter}
            onChange={(e) => setBudgetFilter(e.target.value as BudgetTier | 'all')}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="all">All Budgets</option>
            {Object.entries(BUDGET_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label} ({v.symbol})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Distance Radius: {radiusKm} km
          </label>
          <input
            type="range"
            min={2}
            max={25}
            step={1}
            value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            onMouseUp={() =>
              fetchCityPlaces({
                cityQuery: city,
                radius: radiusKm,
                category: selectedCategory,
              })
            }
            className="w-full accent-sky-600 cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
            <SlidersHorizontal className="w-3.5 h-3.5" /> Sort &amp; Rating
          </label>
          <div className="flex gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-9 flex-1 rounded-md border border-input bg-background px-2.5 text-sm"
            >
              <option value="popularity">Most Popular</option>
              <option value="distance">Nearest First</option>
              <option value="rating">Highest Rated</option>
              <option value="name">Name (A–Z)</option>
            </select>
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="h-9 w-24 rounded-md border border-input bg-background px-2 text-sm"
              title="Minimum user rating"
            >
              <option value={0}>Any ★</option>
              <option value={3}>3.0+ ★</option>
              <option value={4}>4.0+ ★</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-muted-foreground">
            {filteredPlaces.length} results
          </span>
          <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* Results Area */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-[460px] rounded-2xl bg-muted/60 animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-52 rounded-xl bg-muted/60 animate-pulse" />
            ))}
          </div>
        </div>
      ) : filteredPlaces.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-border bg-card/50 space-y-3">
          <p className="text-lg font-semibold text-foreground">
            No places matched your current filters in {city}
          </p>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Try increasing your distance radius, switching to All Categories, or clearing the
            keyword filter.
          </p>
          <Button type="button" variant="outline" onClick={resetFilters}>
            Reset All Filters
          </Button>
        </div>
      ) : viewMode === 'map' ? (
        <InteractiveMap
          center={center}
          places={filteredPlaces}
          selectedPlaceId={selectedPlaceId}
          userLocation={userLocation}
          radiusKm={radiusKm}
          heightClass="h-[620px]"
          onSelectPlace={(p) => setSelectedPlaceId(p.id)}
          onOpenPlaceDetail={(p) => {
            cachePlaceForDetail(p)
            router.push(`/places/${encodeURIComponent(p.id)}`)
          }}
        />
      ) : viewMode === 'grid' ? (
        <PlacesGrid
          places={filteredPlaces}
          selectedPlaceId={selectedPlaceId}
          onSelectPlace={(p) => setSelectedPlaceId(p.id)}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <InteractiveMap
              center={center}
              places={filteredPlaces}
              selectedPlaceId={selectedPlaceId}
              userLocation={userLocation}
              radiusKm={radiusKm}
              heightClass="h-[540px]"
              onSelectPlace={(p) => setSelectedPlaceId(p.id)}
              onOpenPlaceDetail={(p) => {
                cachePlaceForDetail(p)
                router.push(`/places/${encodeURIComponent(p.id)}`)
              }}
            />
          </div>
          <div className="lg:col-span-7">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredPlaces.map((place) => (
                <PlaceCard
                  key={place.id}
                  place={place}
                  isSelected={selectedPlaceId === place.id}
                  onSelect={(p) => setSelectedPlaceId(p.id)}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

export default function ExplorePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <Suspense
        fallback={
          <div className="flex-1 container mx-auto px-4 py-12">
            <div className="h-96 rounded-2xl bg-muted/50 animate-pulse" />
          </div>
        }
      >
        <ExploreContent />
      </Suspense>
      <Footer />
    </div>
  )
}
