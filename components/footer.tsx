import Link from 'next/link'
import { Compass } from 'lucide-react'

export function Footer() {
  return (
    <footer className="border-t border-border/60 bg-card/40 mt-20">
      <div className="container mx-auto px-4 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-teal-500 flex items-center justify-center">
                <Compass className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-foreground">Smart City Explorer</span>
            </div>
            <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
              An intelligent urban discovery platform combining live OpenStreetMap geospatial
              data, interactive Leaflet mapping, AI-guided city assistance, and custom travel
              itineraries.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-3">Platform</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/explore" className="hover:text-primary transition-colors">
                  Explore City Map
                </Link>
              </li>
              <li>
                <Link href="/assistant" className="hover:text-primary transition-colors">
                  AI City Assistant
                </Link>
              </li>
              <li>
                <Link href="/itinerary" className="hover:text-primary transition-colors">
                  Itinerary Planner
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-primary transition-colors">
                  Explorer Dashboard
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-3">Data Transparency</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Map tiles &amp; places powered by OpenStreetMap contributors, Nominatim, and
              Overpass API. Demo datasets are clearly labeled when external APIs are offline.
            </p>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-border/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} Smart City Explorer. Built for modern urban discovery.</p>
          <p>OpenStreetMap · Leaflet · Next.js</p>
        </div>
      </div>
    </footer>
  )
}
