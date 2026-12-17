export type PlaceCategory =
  | 'attractions'
  | 'restaurants'
  | 'hotels'
  | 'hospitals'
  | 'education'
  | 'shopping'
  | 'transport'
  | 'parks'
  | 'government'
  | 'emergency'

export type BudgetTier = 'free' | 'budget' | 'moderate' | 'premium'

export type DataSource = 'openstreetmap' | 'lamatic' | 'demo'

export type TravelMode = 'foot-walking' | 'cycling-regular' | 'driving-car'

export type SortOption = 'popularity' | 'distance' | 'rating' | 'name'

export interface PlaceItem {
  id: string
  osmType?: 'node' | 'way' | 'relation'
  osmId?: number
  name: string
  description: string
  category: PlaceCategory
  subCategory?: string
  city: string
  country?: string
  address?: string
  lat: number
  lon: number
  distanceKm?: number
  budget: BudgetTier
  /** Only populated from verified user/source ratings — never fabricated */
  rating?: number
  reviewCount?: number
  openingHours?: string
  phone?: string
  website?: string
  wikipedia?: string
  imageUrl?: string
  wheelchair?: string
  cuisine?: string
  tags?: string[]
  popularityScore: number
  dataSource: DataSource
}

export interface CityResult {
  name: string
  displayName: string
  country?: string
  lat: number
  lon: number
  boundingBox?: [number, number, number, number]
  dataSource: 'nominatim' | 'demo'
}

export interface FeaturedDestination {
  slug: string
  city: string
  country: string
  tagline: string
  description: string
  lat: number
  lon: number
  bestTime: string
  budgetLevel: BudgetTier
  trendingRank?: number
  highlights: string[]
  gradient: string
  imageUrl: string
}

export interface DirectionStep {
  instruction: string
  distanceMeters: number
  durationSeconds: number
}

export interface DirectionResult {
  mode: TravelMode
  distanceKm: number
  durationMinutes: number
  coordinates: [number, number][] // [lat, lon]
  steps: DirectionStep[]
  provider: 'openrouteservice' | 'osrm' | 'estimated'
}

export interface ItineraryStop {
  order: number
  timeSlot: 'Morning' | 'Midday' | 'Afternoon' | 'Evening'
  estimatedTime: string
  durationLabel: string
  distanceFromPrevKm?: number
  notes: string
  place: PlaceItem
}

export interface ItineraryDay {
  day: number
  date: string
  theme: string
  stops: ItineraryStop[]
}

export interface ItineraryPlan {
  id: string
  city: string
  startDate: string
  endDate: string
  budget: BudgetTier
  interests: PlaceCategory[]
  pace: 'relaxed' | 'balanced' | 'packed'
  center: { lat: number; lon: number }
  days: ItineraryDay[]
  createdAt: string
  dataSourceSummary: string
}

export interface UserProfile {
  id: string
  name: string
  email: string
  homeCity?: string
  preferredInterests: PlaceCategory[]
  preferredBudget: BudgetTier
  createdAt: string
}

export interface UserReview {
  id: string
  placeId: string
  placeName: string
  authorName: string
  rating: number
  comment: string
  createdAt: string
}

export interface RecentSearch {
  id: string
  query: string
  city: string
  category?: PlaceCategory | 'all'
  timestamp: string
}

export interface UserWorkspace {
  savedPlaces: PlaceItem[]
  favoriteIds: string[]
  recentSearches: RecentSearch[]
  recentPlaces: PlaceItem[]
  itineraries: ItineraryPlan[]
  reviews: UserReview[]
}
