'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface CitySearchFormProps {
  onSearch: (city: string) => void
  isLoading: boolean
}

export function CitySearchForm({ onSearch, isLoading }: CitySearchFormProps) {
  const [city, setCity] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (city.trim()) {
      onSearch(city.trim())
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto">
      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          type="text"
          placeholder="Enter a city name... (e.g., Paris, Tokyo, New York)"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          disabled={isLoading}
          className="flex-1 h-12 text-base"
        />
        <Button
          type="submit"
          disabled={isLoading || !city.trim()}
          className="h-12 px-8 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-semibold"
        >
          {isLoading ? (
            <span className="flex items-center gap-2">
              <span className="animate-spin">⚙️</span>
              Exploring...
            </span>
          ) : (
            'Show Places'
          )}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground mt-4 text-center">
        Discover top attractions, museums, restaurants, and hidden gems
      </p>
    </form>
  )
}
