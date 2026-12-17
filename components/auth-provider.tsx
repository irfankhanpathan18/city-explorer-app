'use client'

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type {
  BudgetTier,
  ItineraryPlan,
  PlaceCategory,
  PlaceItem,
  RecentSearch,
  UserProfile,
  UserReview,
  UserWorkspace,
} from '@/lib/types'

const EMPTY_WORKSPACE: UserWorkspace = {
  savedPlaces: [],
  favoriteIds: [],
  recentSearches: [],
  recentPlaces: [],
  itineraries: [],
  reviews: [],
}

interface AuthContextValue {
  user: UserProfile | null
  isLoading: boolean
  workspace: UserWorkspace
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>
  signup: (input: {
    name: string
    email: string
    password: string
    homeCity?: string
  }) => Promise<{ ok: boolean; error?: string }>
  loginDemo: () => Promise<{ ok: boolean; error?: string }>
  logout: () => Promise<void>
  updateProfile: (updates: {
    name?: string
    homeCity?: string
    preferredInterests?: PlaceCategory[]
    preferredBudget?: BudgetTier
  }) => Promise<{ ok: boolean; error?: string }>
  toggleSavedPlace: (place: PlaceItem) => void
  toggleFavorite: (place: PlaceItem) => void
  isSaved: (placeId: string) => boolean
  isFavorite: (placeId: string) => boolean
  recordRecentSearch: (search: Omit<RecentSearch, 'id' | 'timestamp'>) => void
  recordRecentPlace: (place: PlaceItem) => void
  saveItinerary: (plan: ItineraryPlan) => void
  deleteItinerary: (id: string) => void
  addReview: (place: PlaceItem, rating: number, comment: string) => void
  getReviewsForPlace: (placeId: string) => UserReview[]
  cachePlaceForDetail: (place: PlaceItem) => void
  getCachedPlace: (placeId: string) => PlaceItem | null
}

const AuthContext = createContext<AuthContextValue | null>(null)

function getWorkspaceKey(userId?: string | null): string {
  return `smartcity_workspace_${userId || 'guest'}`
}

const PLACE_CACHE_KEY = 'smartcity_place_cache_v1'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [workspace, setWorkspace] = useState<UserWorkspace>(EMPTY_WORKSPACE)

  const loadWorkspace = useCallback((userId?: string | null) => {
    try {
      const raw = localStorage.getItem(getWorkspaceKey(userId))
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<UserWorkspace>
        setWorkspace({
          savedPlaces: parsed.savedPlaces || [],
          favoriteIds: parsed.favoriteIds || [],
          recentSearches: parsed.recentSearches || [],
          recentPlaces: parsed.recentPlaces || [],
          itineraries: parsed.itineraries || [],
          reviews: parsed.reviews || [],
        })
        return
      }
    } catch {
      // ignore malformed storage
    }
    setWorkspace(EMPTY_WORKSPACE)
  }, [])

  const persistWorkspace = useCallback(
    (next: UserWorkspace, targetUserId?: string | null) => {
      setWorkspace(next)
      try {
        const key = getWorkspaceKey(targetUserId !== undefined ? targetUserId : user?.id)
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        // ignore quota errors
      }
    },
    [user?.id]
  )

  useEffect(() => {
    let active = true
    async function hydrateSession() {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' })
        if (res.ok) {
          const data = (await res.json()) as { user: UserProfile | null }
          if (active) {
            setUser(data.user)
            loadWorkspace(data.user?.id)
          }
        } else if (active) {
          loadWorkspace(null)
        }
      } catch {
        if (active) loadWorkspace(null)
      } finally {
        if (active) setIsLoading(false)
      }
    }
    hydrateSession()
    return () => {
      active = false
    }
  }, [loadWorkspace])

  const login = async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json()
    if (!res.ok) return { ok: false, error: data.error || 'Login failed' }
    setUser(data.user)
    loadWorkspace(data.user?.id)
    return { ok: true }
  }

  const signup = async (input: {
    name: string
    email: string
    password: string
    homeCity?: string
  }) => {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    const data = await res.json()
    if (!res.ok) return { ok: false, error: data.error || 'Sign up failed' }
    setUser(data.user)
    loadWorkspace(data.user?.id)
    return { ok: true }
  }

  const loginDemo = async () => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ demo: true }),
    })
    const data = await res.json()
    if (!res.ok) return { ok: false, error: data.error || 'Demo login failed' }
    setUser(data.user)
    loadWorkspace(data.user?.id)
    return { ok: true }
  }

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    setUser(null)
    loadWorkspace(null)
  }

  const updateProfile = async (updates: {
    name?: string
    homeCity?: string
    preferredInterests?: PlaceCategory[]
    preferredBudget?: BudgetTier
  }) => {
    const res = await fetch('/api/auth/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    })
    const data = await res.json()
    if (!res.ok) return { ok: false, error: data.error || 'Update failed' }
    setUser(data.user)
    return { ok: true }
  }

  const cachePlaceForDetail = useCallback((place: PlaceItem) => {
    try {
      const raw = localStorage.getItem(PLACE_CACHE_KEY)
      const map: Record<string, PlaceItem> = raw ? JSON.parse(raw) : {}
      map[place.id] = place
      const keys = Object.keys(map)
      if (keys.length > 80) {
        delete map[keys[0]]
      }
      localStorage.setItem(PLACE_CACHE_KEY, JSON.stringify(map))
    } catch {
      // ignore storage errors
    }
  }, [])

  const getCachedPlace = useCallback((placeId: string): PlaceItem | null => {
    try {
      const raw = localStorage.getItem(PLACE_CACHE_KEY)
      if (!raw) return null
      const map = JSON.parse(raw) as Record<string, PlaceItem>
      return map[placeId] || null
    } catch {
      return null
    }
  }, [])

  const toggleSavedPlace = useCallback(
    (place: PlaceItem) => {
      cachePlaceForDetail(place)
      const exists = workspace.savedPlaces.some((p) => p.id === place.id)
      const savedPlaces = exists
        ? workspace.savedPlaces.filter((p) => p.id !== place.id)
        : [place, ...workspace.savedPlaces]
      persistWorkspace({ ...workspace, savedPlaces })
    },
    [workspace, persistWorkspace, cachePlaceForDetail]
  )

  const toggleFavorite = useCallback(
    (place: PlaceItem) => {
      cachePlaceForDetail(place)
      const isFav = workspace.favoriteIds.includes(place.id)
      const favoriteIds = isFav
        ? workspace.favoriteIds.filter((id) => id !== place.id)
        : [place.id, ...workspace.favoriteIds]
      const savedPlaces =
        !isFav && !workspace.savedPlaces.some((p) => p.id === place.id)
          ? [place, ...workspace.savedPlaces]
          : workspace.savedPlaces
      persistWorkspace({ ...workspace, favoriteIds, savedPlaces })
    },
    [workspace, persistWorkspace, cachePlaceForDetail]
  )

  const isSaved = useCallback(
    (placeId: string) => workspace.savedPlaces.some((p) => p.id === placeId),
    [workspace.savedPlaces]
  )

  const isFavorite = useCallback(
    (placeId: string) => workspace.favoriteIds.includes(placeId),
    [workspace.favoriteIds]
  )

  const recordRecentSearch = useCallback(
    (search: Omit<RecentSearch, 'id' | 'timestamp'>) => {
      const entry: RecentSearch = {
        ...search,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
      }
      const deduped = workspace.recentSearches.filter(
        (item) =>
          !(
            item.city.toLowerCase() === search.city.toLowerCase() &&
            item.category === search.category &&
            item.query === search.query
          )
      )
      persistWorkspace({
        ...workspace,
        recentSearches: [entry, ...deduped].slice(0, 12),
      })
    },
    [workspace, persistWorkspace]
  )

  const recordRecentPlace = useCallback(
    (place: PlaceItem) => {
      cachePlaceForDetail(place)
      const deduped = workspace.recentPlaces.filter((p) => p.id !== place.id)
      persistWorkspace({
        ...workspace,
        recentPlaces: [place, ...deduped].slice(0, 15),
      })
    },
    [workspace, persistWorkspace, cachePlaceForDetail]
  )

  const saveItinerary = useCallback(
    (plan: ItineraryPlan) => {
      const deduped = workspace.itineraries.filter((it) => it.id !== plan.id)
      persistWorkspace({
        ...workspace,
        itineraries: [plan, ...deduped].slice(0, 20),
      })
    },
    [workspace, persistWorkspace]
  )

  const deleteItinerary = useCallback(
    (id: string) => {
      persistWorkspace({
        ...workspace,
        itineraries: workspace.itineraries.filter((it) => it.id !== id),
      })
    },
    [workspace, persistWorkspace]
  )

  const addReview = useCallback(
    (place: PlaceItem, rating: number, comment: string) => {
      const review: UserReview = {
        id: `rev-${Date.now()}`,
        placeId: place.id,
        placeName: place.name,
        authorName: user?.name || 'Guest Explorer',
        rating,
        comment: comment.trim(),
        createdAt: new Date().toISOString(),
      }
      persistWorkspace({
        ...workspace,
        reviews: [review, ...workspace.reviews],
      })
    },
    [workspace, persistWorkspace, user?.name]
  )

  const getReviewsForPlace = useCallback(
    (placeId: string) => workspace.reviews.filter((r) => r.placeId === placeId),
    [workspace.reviews]
  )

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        workspace,
        login,
        signup,
        loginDemo,
        logout,
        updateProfile,
        toggleSavedPlace,
        toggleFavorite,
        isSaved,
        isFavorite,
        recordRecentSearch,
        recordRecentPlace,
        saveItinerary,
        deleteItinerary,
        addReview,
        getReviewsForPlace,
        cachePlaceForDetail,
        getCachedPlace,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
