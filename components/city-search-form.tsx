'use client'

import { useEffect, useState } from 'react'
import { Loader2, LocateFixed, MapPin, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { CityResult } from '@/lib/types'

interface CitySearchFormProps {
  onSearch: (city: string, coords?: { lat: number; lon: number }) => void
  onUseMyLocation?: () => void
  isLoading: boolean
  initialValue?: string
  placeholder?: string
  showNearMe?: boolean
}

export function CitySearchForm({
  onSearch,
  onUseMyLocation,
  isLoading,
  initialValue = '',
  placeholder = 'Search any city... (e.g., Pune, Paris, Tokyo, London)',
  showNearMe = true,
}: CitySearchFormProps) {
  const [city, setCity] = useState(initialValue)
  const [suggestions, setSuggestions] = useState<CityResult[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)

  useEffect(() => {
    setCity(initialValue)
  }, [initialValue])

  useEffect(() => {
    const trimmed = city.trim()
    if (trimmed.length < 2) {
      setSuggestions([])
      return
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}&limit=5`)
        if (res.ok) {
          const data = (await res.json()) as { results?: CityResult[] }
          setSuggestions(data.results || [])
        }
      } catch {
        // ignore autocomplete errors
      }
    }, 350)
    return () => clearTimeout(timer)
  }, [city])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (city.trim()) {
      setShowSuggestions(false)
      onSearch(city.trim())
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-3xl mx-auto relative">
      <div className="flex flex-col sm:flex-row gap-2.5 p-2 rounded-2xl bg-card/95 backdrop-blur-md border border-border/80 shadow-xl shadow-sky-500/5">
        <div className="relative flex-1 flex items-center">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 pointer-events-none" />
          <Input
            type="text"
            placeholder={placeholder}
            value={city}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
            onChange={(e) => {
              setCity(e.target.value)
              setShowSuggestions(true)
            }}
            disabled={isLoading}
            className="pl-10 h-11 border-0 bg-transparent shadow-none focus-visible:ring-0 text-base"
          />
        </div>

        <div className="flex items-center gap-2">
          {showNearMe && onUseMyLocation && (
            <Button
              type="button"
              variant="outline"
              disabled={isLoading}
              onClick={onUseMyLocation}
              className="h-11 rounded-xl gap-1.5"
              title="Discover places near your current location"
            >
              <LocateFixed className="w-4 h-4 text-primary" />
              <span className="hidden sm:inline">Near Me</span>
            </Button>
          )}
          <Button
            type="submit"
            disabled={isLoading || !city.trim()}
            className="h-11 px-6 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 text-white font-semibold flex-1 sm:flex-initial"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Exploring...
              </span>
            ) : (
              'Explore City'
            )}
          </Button>
        </div>
      </div>

      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 mt-2 z-40 rounded-xl border border-border bg-popover shadow-xl overflow-hidden">
          {suggestions.map((item, idx) => (
            <button
              key={`${item.name}-${idx}`}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault()
                setCity(item.name)
                setShowSuggestions(false)
                onSearch(item.name, { lat: item.lat, lon: item.lon })
              }}
              className="w-full px-4 py-2.5 text-left hover:bg-muted/70 flex items-start gap-2.5 transition-colors border-b last:border-b-0 border-border/50"
            >
              <MapPin className="w-4 h-4 text-primary mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
                <p className="text-xs text-muted-foreground truncate">{item.displayName}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </form>
  )
}
