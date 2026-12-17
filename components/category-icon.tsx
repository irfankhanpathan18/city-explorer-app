import {
  BedDouble,
  Building2,
  GraduationCap,
  HeartPulse,
  Landmark,
  MapPin,
  ShieldAlert,
  ShoppingBag,
  TrainFront,
  Trees,
  UtensilsCrossed,
} from 'lucide-react'
import type { PlaceCategory } from '@/lib/types'

interface CategoryIconProps {
  category: PlaceCategory
  className?: string
}

export function CategoryIcon({ category, className = 'w-4 h-4' }: CategoryIconProps) {
  switch (category) {
    case 'attractions':
      return <Landmark className={className} />
    case 'restaurants':
      return <UtensilsCrossed className={className} />
    case 'hotels':
      return <BedDouble className={className} />
    case 'hospitals':
      return <HeartPulse className={className} />
    case 'education':
      return <GraduationCap className={className} />
    case 'shopping':
      return <ShoppingBag className={className} />
    case 'transport':
      return <TrainFront className={className} />
    case 'parks':
      return <Trees className={className} />
    case 'government':
      return <Building2 className={className} />
    case 'emergency':
      return <ShieldAlert className={className} />
    default:
      return <MapPin className={className} />
  }
}
