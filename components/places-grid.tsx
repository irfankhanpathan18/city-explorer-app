'use client'

import { PlaceCard } from '@/components/place-card'
import { normalizeCategory } from '@/lib/categories'
import type { PlaceItem } from '@/lib/types'

interface LegacyPlaceInput {
  id?: string
  name: string
  description: string
  category: string
  rating?: number
  city?: string
  lat?: number
  lon?: number
}

interface PlacesGridProps {
  places: Array<PlaceItem | LegacyPlaceInput>
  selectedPlaceId?: string | null
  onSelectPlace?: (place: PlaceItem) => void
  maxItems?: number
}

function toPlaceItem(input: PlaceItem | LegacyPlaceInput, index: number): PlaceItem {
  if ('lat' in input && 'lon' in input && 'dataSource' in input) {
    return input as PlaceItem
  }
  const category = normalizeCategory(input.category)
  return {
    id: input.id || `place-${index}-${input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: input.name,
    description: input.description,
    category,
    city: input.city || 'Selected City',
    lat: input.lat ?? 18.5204,
    lon: input.lon ?? 73.8567,
    budget: 'moderate',
    rating: input.rating,
    popularityScore: 70,
    dataSource: 'demo',
  }
}

export function PlacesGrid({
  places,
  selectedPlaceId,
  onSelectPlace,
  maxItems,
}: PlacesGridProps) {
  const list = maxItems ? places.slice(0, maxItems) : places

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {list.map((raw, index) => {
        const place = toPlaceItem(raw, index)
        return (
          <PlaceCard
            key={place.id}
            place={place}
            isSelected={selectedPlaceId === place.id}
            onSelect={onSelectPlace}
          />
        )
      })}
    </div>
  )
}
