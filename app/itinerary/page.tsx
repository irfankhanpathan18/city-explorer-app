'use client'

import { Suspense, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  BookmarkCheck,
  Calendar,
  Clock,
  Loader2,
  MapPin,
  Route,
  Sparkles,
} from 'lucide-react'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { InteractiveMap } from '@/components/interactive-map'
import { CategoryIcon } from '@/components/category-icon'
import { useAuth } from '@/components/auth-provider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { BUDGET_LABELS, CATEGORY_MAP, PLACE_CATEGORIES } from '@/lib/categories'
import type { BudgetTier, ItineraryPlan, PlaceCategory } from '@/lib/types'
import { toast } from 'sonner'

function ItineraryBuilderContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { saveItinerary, cachePlaceForDetail } = useAuth()

  const today = new Date().toISOString().split('T')[0]
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0]

  const [city, setCity] = useState(searchParams.get('city') || 'Pune')
  const [startDate, setStartDate] = useState(today)
  const [endDate, setEndDate] = useState(tomorrow)
  const [budget, setBudget] = useState<BudgetTier>('moderate')
  const [pace, setPace] = useState<'relaxed' | 'balanced' | 'packed'>('balanced')
  const [interests, setInterests] = useState<PlaceCategory[]>([
    'attractions',
    'restaurants',
    'parks',
  ])

  const [plan, setPlan] = useState<ItineraryPlan | null>(null)
  const [activeDay, setActiveDay] = useState(1)
  const [isGenerating, setIsGenerating] = useState(false)

  const toggleInterest = (cat: PlaceCategory) => {
    setInterests((prev) =>
      prev.includes(cat)
        ? prev.length > 1
          ? prev.filter((c) => c !== cat)
          : prev
        : [...prev, cat]
    )
  }

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!city.trim()) {
      toast.error('Please enter a destination city')
      return
    }
    setIsGenerating(true)
    try {
      const res = await fetch('/api/itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city: city.trim(),
          startDate,
          endDate,
          interests,
          budget,
          pace,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Could not generate itinerary')
        return
      }
      setPlan(data.plan)
      setActiveDay(1)
      toast.success(`Generated ${data.plan.days.length}-day itinerary for ${data.plan.city}`)
    } catch {
      toast.error('Failed to generate itinerary')
    } finally {
      setIsGenerating(false)
    }
  }

  const currentDayObj = useMemo(() => {
    if (!plan) return null
    return plan.days.find((d) => d.day === activeDay) || plan.days[0] || null
  }, [plan, activeDay])

  const dayPlaces = useMemo(
    () => currentDayObj?.stops.map((s) => s.place) || [],
    [currentDayObj]
  )

  const routeCoordinates = useMemo(
    () => dayPlaces.map((p) => [p.lat, p.lon] as [number, number]),
    [dayPlaces]
  )

  return (
    <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary mb-1">
          <Route className="w-3.5 h-3.5" />
          Route-Optimized Trip Planning
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
          Travel Itinerary Planner
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Build a day-by-day city schedule based on your travel dates, interests, and budget,
          visualized on an interactive route map.
        </p>
      </div>

      <Card className="p-5 sm:p-6">
        <form onSubmit={handleGenerate} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Destination City</label>
              <Input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g., Pune, Paris, Tokyo"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Start Date</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">End Date</label>
              <Input
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Budget Tier</label>
              <select
                value={budget}
                onChange={(e) => setBudget(e.target.value as BudgetTier)}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {Object.entries(BUDGET_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label} ({v.symbol})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Daily Pace</label>
              <select
                value={pace}
                onChange={(e) => setPace(e.target.value as 'relaxed' | 'balanced' | 'packed')}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="relaxed">Relaxed (3 stops/day)</option>
                <option value="balanced">Balanced (4 stops/day)</option>
                <option value="packed">Packed (5 stops/day)</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-muted-foreground">
              Select Your Interests
            </label>
            <div className="flex flex-wrap gap-2">
              {PLACE_CATEGORIES.map((cat) => {
                const selected = interests.includes(cat.id)
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleInterest(cat.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      selected
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-card text-muted-foreground border-border hover:text-foreground'
                    }`}
                  >
                    <CategoryIcon category={cat.id} className="w-3.5 h-3.5" />
                    {cat.shortLabel}
                  </button>
                )
              })}
            </div>
          </div>

          <Button type="submit" disabled={isGenerating} className="gap-2">
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating Optimized Itinerary...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate Custom Itinerary
              </>
            )}
          </Button>
        </form>
      </Card>

      {plan && currentDayObj && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-2xl font-bold text-foreground">
                  {plan.city} — {plan.days.length}-Day Plan
                </h2>
                <Badge variant="outline">{plan.dataSourceSummary}</Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5" />
                {plan.startDate} to {plan.endDate} · Budget: {BUDGET_LABELS[plan.budget].label}
              </p>
            </div>

            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                saveItinerary(plan)
                toast.success('Itinerary saved to your Dashboard')
              }}
            >
              <BookmarkCheck className="w-4 h-4" />
              Save Itinerary
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {plan.days.map((d) => (
              <button
                key={d.day}
                type="button"
                onClick={() => setActiveDay(d.day)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                  activeDay === d.day
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-card text-muted-foreground border-border hover:text-foreground'
                }`}
              >
                Day {d.day} · {d.date}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 space-y-4">
              <h3 className="font-bold text-lg text-foreground">{currentDayObj.theme}</h3>
              {currentDayObj.stops.map((stop) => {
                const catMeta = CATEGORY_MAP[stop.place.category]
                return (
                  <Card key={`${currentDayObj.day}-${stop.order}`} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                          style={{ backgroundColor: catMeta.colorHex }}
                        >
                          {stop.order}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span className="font-semibold text-primary">{stop.timeSlot}</span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {stop.estimatedTime} ({stop.durationLabel})
                            </span>
                          </div>
                          <h4 className="font-bold text-foreground text-base mt-0.5">
                            {stop.place.name}
                          </h4>
                        </div>
                      </div>

                      <Badge variant="outline" className="text-[11px]">
                        {catMeta.shortLabel}
                      </Badge>
                    </div>

                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {stop.place.description}
                    </p>

                    <div className="flex items-center justify-between pt-2 border-t border-border/50 text-xs">
                      <span className="text-muted-foreground flex items-center gap-1 truncate max-w-[70%]">
                        <MapPin className="w-3 h-3 shrink-0" />
                        {stop.place.address || stop.place.city}
                        {stop.distanceFromPrevKm !== undefined &&
                          ` · ${stop.distanceFromPrevKm.toFixed(1)} km from prev`}
                      </span>
                      <Link
                        href={`/places/${encodeURIComponent(stop.place.id)}`}
                        onClick={() => cachePlaceForDetail(stop.place)}
                        className="font-semibold text-primary hover:underline shrink-0"
                      >
                        Details →
                      </Link>
                    </div>
                  </Card>
                )
              })}
            </div>

            <div className="lg:col-span-6 lg:sticky lg:top-20">
              <InteractiveMap
                center={plan.center}
                places={dayPlaces}
                routeCoordinates={routeCoordinates}
                numberedMarkers
                heightClass="h-[520px]"
                onOpenPlaceDetail={(p) => {
                  cachePlaceForDetail(p)
                  router.push(`/places/${encodeURIComponent(p.id)}`)
                }}
              />
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

export default function ItineraryPage() {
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
        <ItineraryBuilderContent />
      </Suspense>
      <Footer />
    </div>
  )
}
