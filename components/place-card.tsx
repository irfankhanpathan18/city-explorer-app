'use client'

import Link from 'next/link'
import { Bookmark, Clock, Heart, MapPin, Star, ArrowUpRight } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CategoryIcon } from '@/components/category-icon'
import { useAuth } from '@/components/auth-provider'
import { BUDGET_LABELS, CATEGORY_MAP, normalizeCategory } from '@/lib/categories'
import { formatDistance } from '@/lib/geo'
import { cn } from '@/lib/utils'
import type { PlaceItem } from '@/lib/types'

interface PlaceCardProps {
  place: PlaceItem
  isSelected?: boolean
  onSelect?: (place: PlaceItem) => void
}

export function PlaceCard({ place, isSelected, onSelect }: PlaceCardProps) {
  const {
    isSaved,
    isFavorite,
    toggleSavedPlace,
    toggleFavorite,
    cachePlaceForDetail,
    getReviewsForPlace,
  } = useAuth()

  const category = normalizeCategory(place.category)
  const meta = CATEGORY_MAP[category]
  const saved = isSaved(place.id)
  const favorite = isFavorite(place.id)
  const localReviews = getReviewsForPlace(place.id)

  const avgRating =
    localReviews.length > 0
      ? (
          localReviews.reduce((acc, r) => acc + r.rating, 0) / localReviews.length
        ).toFixed(1)
      : place.rating
        ? place.rating.toFixed(1)
        : null

  const wikiThumb =
    place.imageUrl ||
    (place.wikipedia
      ? `/api/wiki-image?title=${encodeURIComponent(place.wikipedia)}&city=${encodeURIComponent(place.name)}`
      : null)

  return (
    <Card
      onClick={() => onSelect?.(place)}
      className={cn(
        'group relative overflow-hidden p-0 gap-0 bg-card border-border/70 hover:border-primary/50 transition-all duration-200 hover:shadow-lg hover:shadow-primary/5 flex flex-col justify-between',
        isSelected && 'ring-2 ring-primary border-primary',
        onSelect && 'cursor-pointer'
      )}
    >
      <div>
        <div className="relative h-36 w-full overflow-hidden bg-gradient-to-br from-slate-900 via-sky-950 to-teal-950">
          {wikiThumb ? (
            <img
              src={wikiThumb}
              alt={place.name}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center relative">
              <div
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 20% 20%, rgba(56,189,248,0.45), transparent 50%), radial-gradient(circle at 80% 80%, rgba(20,184,166,0.35), transparent 50%)',
                }}
              />
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg"
                style={{ backgroundColor: meta.colorHex }}
              >
                <CategoryIcon category={category} className="w-7 h-7" />
              </div>
            </div>
          )}

          <div className="absolute inset-x-0 top-0 p-3 flex items-start justify-between gap-2 bg-gradient-to-b from-black/55 to-transparent">
            <Badge
              variant="outline"
              className="bg-background/90 backdrop-blur-sm text-foreground border-border/60 text-[11px] font-semibold gap-1"
            >
              <CategoryIcon category={category} className="w-3 h-3" />
              {meta.shortLabel}
            </Badge>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="icon-sm"
                variant="secondary"
                aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
                className="h-7 w-7 rounded-full bg-background/85 backdrop-blur-sm hover:bg-background"
                onClick={(e) => {
                  e.stopPropagation()
                  toggleFavorite(place)
                }}
              >
                <Heart
                  className={cn(
                    'w-3.5 h-3.5',
                    favorite ? 'fill-rose-500 text-rose-500' : 'text-foreground'
                  )}
                />
              </Button>
              <Button
                type="button"
                size="icon-sm"
                variant="secondary"
                aria-label={saved ? 'Remove from saved places' : 'Save place'}
                className="h-7 w-7 rounded-full bg-background/85 backdrop-blur-sm hover:bg-background"
                onClick={(e) => {
                  e.stopPropagation()
                  toggleSavedPlace(place)
                }}
              >
                <Bookmark
                  className={cn(
                    'w-3.5 h-3.5',
                    saved ? 'fill-primary text-primary' : 'text-foreground'
                  )}
                />
              </Button>
            </div>
          </div>

          <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
            <span
              className={cn(
                'px-2 py-0.5 rounded-md text-[10px] font-semibold backdrop-blur-sm',
                place.dataSource === 'openstreetmap'
                  ? 'bg-emerald-950/80 text-emerald-200 border border-emerald-400/30'
                  : place.dataSource === 'lamatic'
                    ? 'bg-sky-950/80 text-sky-200 border border-sky-400/30'
                    : 'bg-amber-950/80 text-amber-200 border border-amber-400/30'
              )}
            >
              {place.dataSource === 'openstreetmap'
                ? 'Verified OSM'
                : place.dataSource === 'lamatic'
                  ? 'Lamatic AI'
                  : 'Sample / Demo'}
            </span>

            {avgRating && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/65 text-amber-300 text-xs font-semibold backdrop-blur-sm">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                {avgRating}
              </span>
            )}
          </div>
        </div>

        <div className="p-4 space-y-2.5">
          <div>
            <h3 className="font-bold text-base text-foreground line-clamp-1 group-hover:text-primary transition-colors">
              {place.name}
            </h3>
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1 line-clamp-1">
              <MapPin className="w-3 h-3 shrink-0 text-primary" />
              <span>{place.address || place.city}</span>
            </p>
          </div>

          <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
            {place.description}
          </p>

          {place.openingHours && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1 line-clamp-1">
              <Clock className="w-3 h-3 shrink-0" />
              <span>{place.openingHours}</span>
            </p>
          )}
        </div>
      </div>

      <div className="px-4 pb-4 pt-2 border-t border-border/50 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-muted-foreground">
          <span className="font-medium text-foreground">
            {BUDGET_LABELS[place.budget]?.symbol || '$$'}
          </span>
          {place.distanceKm !== undefined && (
            <>
              <span>·</span>
              <span>{formatDistance(place.distanceKm)}</span>
            </>
          )}
        </div>

        <Link
          href={`/places/${encodeURIComponent(place.id)}`}
          onClick={(e) => {
            e.stopPropagation()
            cachePlaceForDetail(place)
          }}
          className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
        >
          Details
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </Card>
  )
}
