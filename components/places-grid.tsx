'use client'

import { Card } from '@/components/ui/card'

interface Place {
  name: string
  description: string
  category: string
  rating?: number
}

interface PlacesGridProps {
  places: Place[]
}

export function PlacesGrid({ places }: PlacesGridProps) {
  const categoryIcons: Record<string, string> = {
    museum: '🏛️',
    restaurant: '🍽️',
    park: '🌳',
    landmark: '🗿',
    temple: '🏮',
    market: '🛍️',
    beach: '🏖️',
    mountain: '⛰️',
    historical: '📜',
    cultural: '🎭',
    default: '📍',
  }

  const getCategoryIcon = (category: string) => {
    const normalizedCategory = category.toLowerCase()
    return (
      categoryIcons[normalizedCategory] || categoryIcons['default']
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {places.slice(0, 6).map((place, index) => (
        <Card
          key={index}
          className="group relative overflow-hidden bg-card/50 backdrop-blur-sm border-border/40 hover:border-cyan-500/50 transition-all duration-300 hover:shadow-lg hover:shadow-cyan-500/10"
        >
          <div className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="text-4xl">{getCategoryIcon(place.category)}</div>
              {place.rating && (
                <div className="flex items-center gap-1 bg-yellow-500/10 px-2 py-1 rounded-lg">
                  <span className="text-yellow-500">⭐</span>
                  <span className="text-sm font-semibold text-yellow-600">
                    {place.rating}
                  </span>
                </div>
              )}
            </div>
            <h3 className="text-lg font-bold text-foreground mb-2 group-hover:text-cyan-500 transition-colors">
              {place.name}
            </h3>
            <p className="text-sm text-muted-foreground mb-4 line-clamp-3">
              {place.description}
            </p>
            <div className="flex items-center justify-between">
              <span className="inline-block px-3 py-1 bg-cyan-500/10 text-cyan-600 text-xs font-semibold rounded-full capitalize">
                {place.category}
              </span>
              <span className="text-cyan-500 group-hover:translate-x-1 transition-transform">
                →
              </span>
            </div>
          </div>
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/0 to-blue-600/0 group-hover:from-cyan-500/5 group-hover:to-blue-600/5 transition-all duration-300 pointer-events-none" />
        </Card>
      ))}
    </div>
  )
}
