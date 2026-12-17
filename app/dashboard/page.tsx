'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Bookmark,
  Calendar,
  Compass,
  Heart,
  History,
  LogIn,
  MapPin,
  Route,
  Settings,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { PlacesGrid } from '@/components/places-grid'
import { CategoryIcon } from '@/components/category-icon'
import { useAuth } from '@/components/auth-provider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { BUDGET_LABELS, PLACE_CATEGORIES } from '@/lib/categories'
import type { BudgetTier, PlaceCategory, PlaceItem } from '@/lib/types'
import { toast } from 'sonner'

type TabKey = 'saved' | 'favorites' | 'itineraries' | 'history' | 'recommendations' | 'profile'

export default function DashboardPage() {
  const { user, workspace, updateProfile, deleteItinerary } = useAuth()

  const [activeTab, setActiveTab] = useState<TabKey>('saved')
  const [recommendations, setRecommendations] = useState<PlaceItem[]>([])
  const [loadingRecs, setLoadingRecs] = useState(false)

  // Profile form state
  const [profileName, setProfileName] = useState(user?.name || '')
  const [homeCity, setHomeCity] = useState(user?.homeCity || 'Pune')
  const [prefBudget, setPrefBudget] = useState<BudgetTier>(user?.preferredBudget || 'moderate')
  const [prefInterests, setPrefInterests] = useState<PlaceCategory[]>(
    user?.preferredInterests || ['attractions', 'restaurants', 'parks']
  )

  useEffect(() => {
    if (user) {
      setProfileName(user.name)
      setHomeCity(user.homeCity || 'Pune')
      setPrefBudget(user.preferredBudget)
      setPrefInterests(user.preferredInterests)
    }
  }, [user])

  useEffect(() => {
    let active = true
    async function loadRecommendations() {
      setLoadingRecs(true)
      const targetCity =
        user?.homeCity || workspace.recentSearches[0]?.city || 'Pune'
      const cats = (
        user?.preferredInterests?.length
          ? user.preferredInterests
          : ['attractions', 'restaurants', 'parks']
      ).join(',')

      try {
        const res = await fetch(
          `/api/places?city=${encodeURIComponent(targetCity)}&categories=${encodeURIComponent(cats)}&limit=9`
        )
        if (res.ok && active) {
          const data = (await res.json()) as { places?: PlaceItem[] }
          setRecommendations(data.places || [])
        }
      } catch {
        // ignore network error
      } finally {
        if (active) setLoadingRecs(false)
      }
    }
    loadRecommendations()
    return () => {
      active = false
    }
  }, [user?.homeCity, user?.preferredInterests, workspace.recentSearches])

  const favoritePlaces = workspace.savedPlaces.filter((p) =>
    workspace.favoriteIds.includes(p.id)
  )

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      toast.error('Please sign in to save profile settings')
      return
    }
    const res = await updateProfile({
      name: profileName,
      homeCity,
      preferredBudget: prefBudget,
      preferredInterests: prefInterests,
    })
    if (res.ok) {
      toast.success('Profile preferences updated')
    } else {
      toast.error(res.error || 'Could not update profile')
    }
  }

  const togglePrefInterest = (cat: PlaceCategory) => {
    setPrefInterests((prev) =>
      prev.includes(cat)
        ? prev.length > 1
          ? prev.filter((c) => c !== cat)
          : prev
        : [...prev, cat]
    )
  }

  const tabs: Array<{ id: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'saved', label: `Saved (${workspace.savedPlaces.length})`, icon: Bookmark },
    { id: 'favorites', label: `Favorites (${favoritePlaces.length})`, icon: Heart },
    { id: 'itineraries', label: `Itineraries (${workspace.itineraries.length})`, icon: Route },
    { id: 'history', label: 'Recent Activity', icon: History },
    { id: 'recommendations', label: 'For You', icon: Sparkles },
    { id: 'profile', label: 'Preferences', icon: Settings },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
        {/* Top Banner */}
        <div className="p-6 rounded-2xl border border-border/70 bg-gradient-to-r from-sky-500/10 via-card to-teal-500/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shrink-0">
              <User className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-foreground">
                  {user ? `Welcome, ${user.name}` : 'Explorer Workspace (Guest)'}
                </h1>
                {user && <Badge variant="outline">{user.homeCity || 'Global Explorer'}</Badge>}
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                {user
                  ? user.email
                  : 'Your saved places and trips are stored locally. Sign in to manage a personal profile.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!user && (
              <Button asChild size="sm">
                <Link href="/auth">
                  <LogIn className="w-4 h-4" />
                  Sign In / Sign Up
                </Link>
              </Button>
            )}
            <Button asChild variant="outline" size="sm">
              <Link href="/explore">Explore Map</Link>
            </Button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Saved Places</p>
              <p className="text-2xl font-bold mt-1">{workspace.savedPlaces.length}</p>
            </div>
            <Bookmark className="w-6 h-6 text-primary opacity-80" />
          </Card>
          <Card className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Favorites</p>
              <p className="text-2xl font-bold mt-1">{favoritePlaces.length}</p>
            </div>
            <Heart className="w-6 h-6 text-rose-500 opacity-80" />
          </Card>
          <Card className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Travel Plans</p>
              <p className="text-2xl font-bold mt-1">{workspace.itineraries.length}</p>
            </div>
            <Route className="w-6 h-6 text-teal-500 opacity-80" />
          </Card>
          <Card className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Recent Searches</p>
              <p className="text-2xl font-bold mt-1">{workspace.recentSearches.length}</p>
            </div>
            <History className="w-6 h-6 text-amber-500 opacity-80" />
          </Card>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-border/60">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Tab Panels */}
        {activeTab === 'saved' && (
          <section className="space-y-4">
            {workspace.savedPlaces.length > 0 ? (
              <PlacesGrid places={workspace.savedPlaces} />
            ) : (
              <Card className="p-10 text-center space-y-3">
                <Compass className="w-8 h-8 text-muted-foreground mx-auto" />
                <h2 className="font-semibold text-lg">No saved places yet</h2>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Bookmark any attraction, café, hotel, or park while exploring to keep it ready
                  for your next trip.
                </p>
                <Button asChild size="sm">
                  <Link href="/explore">Start Exploring</Link>
                </Button>
              </Card>
            )}
          </section>
        )}

        {activeTab === 'favorites' && (
          <section className="space-y-4">
            {favoritePlaces.length > 0 ? (
              <PlacesGrid places={favoritePlaces} />
            ) : (
              <Card className="p-10 text-center space-y-3">
                <Heart className="w-8 h-8 text-muted-foreground mx-auto" />
                <h2 className="font-semibold text-lg">No favorites yet</h2>
                <p className="text-sm text-muted-foreground">
                  Tap the heart icon on any destination card to mark it as a favorite.
                </p>
                <Button asChild size="sm">
                  <Link href="/explore">Discover Places</Link>
                </Button>
              </Card>
            )}
          </section>
        )}

        {activeTab === 'itineraries' && (
          <section className="space-y-4">
            {workspace.itineraries.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {workspace.itineraries.map((plan) => (
                  <Card key={plan.id} className="p-5 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-bold text-foreground">
                          {plan.city} ({plan.days.length} Day{plan.days.length > 1 ? 's' : ''})
                        </h3>
                        <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {plan.startDate} to {plan.endDate} · {BUDGET_LABELS[plan.budget].label}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Delete itinerary"
                        onClick={() => {
                          deleteItinerary(plan.id)
                          toast.success('Itinerary removed')
                        }}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>

                    <div className="space-y-2 text-xs">
                      {plan.days.map((d) => (
                        <div key={d.day} className="p-2.5 rounded-lg bg-muted/50">
                          <p className="font-semibold text-foreground">
                            Day {d.day}: {d.theme}
                          </p>
                          <p className="text-muted-foreground mt-0.5 line-clamp-1">
                            {d.stops.map((s) => s.place.name).join(' → ')}
                          </p>
                        </div>
                      ))}
                    </div>

                    <Button asChild size="sm" variant="outline" className="w-full">
                      <Link href={`/itinerary?city=${encodeURIComponent(plan.city)}`}>
                        Open in Itinerary Planner
                      </Link>
                    </Button>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-10 text-center space-y-3">
                <Route className="w-8 h-8 text-muted-foreground mx-auto" />
                <h2 className="font-semibold text-lg">No saved travel plans</h2>
                <p className="text-sm text-muted-foreground">
                  Create a custom chronological travel itinerary and save it here.
                </p>
                <Button asChild size="sm">
                  <Link href="/itinerary">Plan a Trip</Link>
                </Button>
              </Card>
            )}
          </section>
        )}

        {activeTab === 'history' && (
          <section className="space-y-8">
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-foreground">Recent Searches</h2>
              {workspace.recentSearches.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {workspace.recentSearches.map((s) => (
                    <Link
                      key={s.id}
                      href={`/explore?city=${encodeURIComponent(s.city)}${s.category && s.category !== 'all' ? `&category=${s.category}` : ''}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-card hover:border-primary/50 text-xs font-medium"
                    >
                      <MapPin className="w-3.5 h-3.5 text-primary" />
                      {s.city}
                      {s.category && s.category !== 'all' ? ` · ${s.category}` : ''}
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No recent searches recorded yet.</p>
              )}
            </div>

            <div className="space-y-3">
              <h2 className="text-lg font-bold text-foreground">Recently Explored Locations</h2>
              {workspace.recentPlaces.length > 0 ? (
                <PlacesGrid places={workspace.recentPlaces} maxItems={6} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Open any place detail page to keep a quick history here.
                </p>
              )}
            </div>
          </section>
        )}

        {activeTab === 'recommendations' && (
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-foreground">
                Personalized Recommendations for {homeCity || 'Pune'}
              </h2>
              <p className="text-xs text-muted-foreground">
                Curated dynamically from your preferred categories and home city.
              </p>
            </div>
            {loadingRecs ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-64 rounded-xl bg-muted/60 animate-pulse" />
                ))}
              </div>
            ) : (
              <PlacesGrid places={recommendations} />
            )}
          </section>
        )}

        {activeTab === 'profile' && (
          <Card className="p-6 max-w-2xl space-y-5">
            <div>
              <h2 className="text-lg font-bold text-foreground">Explorer Profile &amp; Preferences</h2>
              <p className="text-xs text-muted-foreground">
                Customize your home city, preferred categories, and default travel budget.
              </p>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">Display Name</label>
                  <Input
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Your name"
                    disabled={!user}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">Home City</label>
                  <Input
                    value={homeCity}
                    onChange={(e) => setHomeCity(e.target.value)}
                    placeholder="e.g., Pune"
                    disabled={!user}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Preferred Budget</label>
                <select
                  value={prefBudget}
                  onChange={(e) => setPrefBudget(e.target.value as BudgetTier)}
                  disabled={!user}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {Object.entries(BUDGET_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label} ({v.symbol})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-muted-foreground">
                  Preferred Categories
                </label>
                <div className="flex flex-wrap gap-2">
                  {PLACE_CATEGORIES.map((cat) => {
                    const active = prefInterests.includes(cat.id)
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        disabled={!user}
                        onClick={() => togglePrefInterest(cat.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          active
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-card text-muted-foreground border-border'
                        }`}
                      >
                        <CategoryIcon category={cat.id} className="w-3.5 h-3.5" />
                        {cat.shortLabel}
                      </button>
                    )
                  })}
                </div>
              </div>

              {user ? (
                <Button type="submit">Save Preferences</Button>
              ) : (
                <Button asChild>
                  <Link href="/auth">Sign In to Save Preferences</Link>
                </Button>
              )}
            </form>
          </Card>
        )}
      </main>

      <Footer />
    </div>
  )
}
