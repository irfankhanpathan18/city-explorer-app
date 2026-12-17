import type { BudgetTier, PlaceCategory } from './types'

export interface CategoryMeta {
  id: PlaceCategory
  label: string
  shortLabel: string
  description: string
  iconName: string
  colorHex: string
  badgeClass: string
  defaultBudget: BudgetTier
  overpassFilters: string[]
}

export const PLACE_CATEGORIES: CategoryMeta[] = [
  {
    id: 'attractions',
    label: 'Tourist Attractions',
    shortLabel: 'Attractions',
    description: 'Landmarks, museums, viewpoints, heritage monuments, and cultural sites',
    iconName: 'Landmark',
    colorHex: '#0284c7',
    badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25',
    defaultBudget: 'budget',
    overpassFilters: [
      '["tourism"~"^(attraction|museum|viewpoint|gallery|artwork|theme_park)$"]',
      '["historic"~"^(monument|memorial|castle|fort|palace|ruins|archaeological_site)$"]',
    ],
  },
  {
    id: 'restaurants',
    label: 'Restaurants & Cafes',
    shortLabel: 'Dining',
    description: 'Local dining, specialty coffee shops, street food hubs, and bistros',
    iconName: 'UtensilsCrossed',
    colorHex: '#ea580c',
    badgeClass: 'bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/25',
    defaultBudget: 'moderate',
    overpassFilters: [
      '["amenity"~"^(restaurant|cafe|fast_food|food_court|ice_cream)$"]',
    ],
  },
  {
    id: 'hotels',
    label: 'Hotels & Stays',
    shortLabel: 'Hotels',
    description: 'Hotels, boutique stays, hostels, guest houses, and resorts',
    iconName: 'BedDouble',
    colorHex: '#7c3aed',
    badgeClass: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25',
    defaultBudget: 'moderate',
    overpassFilters: [
      '["tourism"~"^(hotel|hostel|guest_house|motel|resort|apartment)$"]',
    ],
  },
  {
    id: 'hospitals',
    label: 'Hospitals & Healthcare',
    shortLabel: 'Healthcare',
    description: 'Hospitals, medical clinics, urgent care centers, and pharmacies',
    iconName: 'HeartPulse',
    colorHex: '#dc2626',
    badgeClass: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25',
    defaultBudget: 'moderate',
    overpassFilters: [
      '["amenity"~"^(hospital|clinic|doctors|pharmacy)$"]',
    ],
  },
  {
    id: 'education',
    label: 'Educational Institutions',
    shortLabel: 'Education',
    description: 'Universities, colleges, schools, research campuses, and public libraries',
    iconName: 'GraduationCap',
    colorHex: '#2563eb',
    badgeClass: 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/25',
    defaultBudget: 'free',
    overpassFilters: [
      '["amenity"~"^(university|college|school|library)$"]',
    ],
  },
  {
    id: 'shopping',
    label: 'Shopping Malls & Markets',
    shortLabel: 'Shopping',
    description: 'Shopping centers, traditional bazaars, local markets, and department stores',
    iconName: 'ShoppingBag',
    colorHex: '#db2777',
    badgeClass: 'bg-pink-500/12 text-pink-700 dark:text-pink-300 border-pink-500/25',
    defaultBudget: 'moderate',
    overpassFilters: [
      '["shop"~"^(mall|department_store|supermarket)$"]',
      '["amenity"="marketplace"]',
    ],
  },
  {
    id: 'transport',
    label: 'Public Transportation',
    shortLabel: 'Transit',
    description: 'Metro & rail stations, bus terminals, ferry piers, and airport hubs',
    iconName: 'TrainFront',
    colorHex: '#0d9488',
    badgeClass: 'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/25',
    defaultBudget: 'budget',
    overpassFilters: [
      '["railway"~"^(station|subway_entrance|tram_stop)$"]',
      '["amenity"~"^(bus_station|ferry_terminal)$"]',
      '["aeroway"="aerodrome"]',
    ],
  },
  {
    id: 'parks',
    label: 'Parks & Recreation',
    shortLabel: 'Parks',
    description: 'City parks, botanical gardens, lakeside promenades, and sports centers',
    iconName: 'Trees',
    colorHex: '#16a34a',
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
    defaultBudget: 'free',
    overpassFilters: [
      '["leisure"~"^(park|garden|nature_reserve|sports_centre|stadium)$"]',
    ],
  },
  {
    id: 'government',
    label: 'Government Offices',
    shortLabel: 'Civic',
    description: 'City halls, municipal corporations, embassies, courthouses, and post offices',
    iconName: 'Building2',
    colorHex: '#475569',
    badgeClass: 'bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/25',
    defaultBudget: 'free',
    overpassFilters: [
      '["office"="government"]',
      '["amenity"~"^(townhall|courthouse|post_office|embassy)$"]',
    ],
  },
  {
    id: 'emergency',
    label: 'Emergency Services',
    shortLabel: 'Emergency',
    description: 'Police stations, fire brigades, and ambulance emergency dispatch hubs',
    iconName: 'ShieldAlert',
    colorHex: '#b91c1c',
    badgeClass: 'bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/25',
    defaultBudget: 'free',
    overpassFilters: [
      '["amenity"~"^(police|fire_station)$"]',
      '["emergency"~"^(ambulance_station|disaster_response)$"]',
    ],
  },
]

export const CATEGORY_MAP: Record<PlaceCategory, CategoryMeta> = Object.fromEntries(
  PLACE_CATEGORIES.map((c) => [c.id, c])
) as Record<PlaceCategory, CategoryMeta>

export function normalizeCategory(raw?: string): PlaceCategory {
  const val = (raw || '').toLowerCase().trim()
  if (val in CATEGORY_MAP) return val as PlaceCategory
  if (/(restaurant|cafe|food|dining|bistro|bakery|coffee)/.test(val)) return 'restaurants'
  if (/(hotel|hostel|resort|stay|lodge|accommodation|motel)/.test(val)) return 'hotels'
  if (/(hospital|clinic|medical|health|pharmacy|doctor)/.test(val)) return 'hospitals'
  if (/(university|college|school|education|library|campus|institute)/.test(val)) return 'education'
  if (/(shop|mall|market|bazaar|store|retail)/.test(val)) return 'shopping'
  if (/(transit|transport|metro|train|rail|bus|airport|station)/.test(val)) return 'transport'
  if (/(park|garden|lake|beach|mountain|nature|recreation|zoo)/.test(val)) return 'parks'
  if (/(government|civic|townhall|municipal|court|post|embassy)/.test(val)) return 'government'
  if (/(emergency|police|fire|ambulance|rescue)/.test(val)) return 'emergency'
  return 'attractions'
}

export const BUDGET_LABELS: Record<BudgetTier, { label: string; symbol: string; description: string }> = {
  free: { label: 'Free Entry', symbol: 'Free', description: 'No admission fee' },
  budget: { label: 'Budget-Friendly', symbol: '$', description: 'Affordable local options' },
  moderate: { label: 'Moderate', symbol: '$$', description: 'Mid-range pricing' },
  premium: { label: 'Premium', symbol: '$$$', description: 'Upscale & luxury' },
}
