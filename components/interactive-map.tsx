'use client'

import dynamic from 'next/dynamic'
import type { CityMapProps } from './city-map'

export const InteractiveMap = dynamic<CityMapProps>(
  () => import('./city-map').then((m) => m.CityMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[460px] rounded-xl border border-border/70 bg-muted/50 animate-pulse flex items-center justify-center text-sm text-muted-foreground">
        Loading interactive city map...
      </div>
    ),
  }
)
