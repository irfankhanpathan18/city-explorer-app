'use client'

import { useState } from 'react'
import { CitySearchForm } from '@/components/city-search-form'
import { PlacesGrid } from '@/components/places-grid'
import { Header } from '@/components/header'

export default function Page() {
  const [places, setPlaces] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [cityName, setCityName] = useState('')

  const handleSearch = async (city: string) => {
    setCityName(city)
    setIsLoading(true)
    try {
      const response = await fetch('/api/explore-city', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ city }),
      })
      const data = await response.json()
      setPlaces(data.places || [])
    } catch (error) {
      console.error('Error fetching places:', error)
      setPlaces([])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5">
      <Header />
      <div className="container mx-auto px-4 py-12">
        <CitySearchForm onSearch={handleSearch} isLoading={isLoading} />
        {places.length > 0 && (
          <div className="mt-16">
            <h2 className="text-3xl font-bold text-center mb-2 text-foreground">
              Discover {cityName}
            </h2>
            <p className="text-center text-muted-foreground mb-12">
              AI-curated attractions and hidden gems
            </p>
            <PlacesGrid places={places} />
          </div>
        )}
        {!isLoading && places.length === 0 && cityName && (
          <div className="text-center py-16">
            <p className="text-muted-foreground text-lg">
              No places found. Try another city!
            </p>
          </div>
        )}
      </div>
    </main>
  )
}
