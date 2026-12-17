# Smart City Explorer

An intelligent, full-stack **Smart City Explorer** web platform built with **Next.js 16**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **OpenStreetMap + Leaflet**, and **AI City Assistance**.

Explore any city's attractions, restaurants, hotels, hospitals, educational institutions, shopping hubs, public transportation, parks, civic offices, and emergency services on a live interactive map—complete with smart filtering, route directions, an AI travel assistant, custom multi-day itinerary planning, and a personal explorer dashboard.

---

## Core Features

- **Modern Landing Page (`/`)**: Responsive hero city search with Nominatim autocomplete and GPS "Near Me" support, 10-category city essential explorer, featured & trending destinations, and personalized recommendations.
- **Interactive City Map & Smart Search (`/explore`)**:
  - Live **OpenStreetMap + Leaflet** map with light/dark tile layers, color-coded category markers, popups, and search radius circles.
  - Filter by category (all 10 urban categories), budget tier, distance radius (2–25 km), user rating, and keyword; sort by popularity, distance, rating, or name.
  - Toggle between Split View, Map View, and Card Grid View.
- **Place Details & Directions (`/places/[id]`)**:
  - Verified OpenStreetMap metadata (coordinates, address, opening hours, phone, website when available — never fabricated), Wikipedia summaries/imagery when linked, nearby essentials, and community explorer notes/reviews.
  - Live turn-by-turn **Directions** (Walking, Cycling, Driving) via OpenRouteService (with OSRM and straight-line distance estimation fallback).
- **AI-Powered City Assistant (`/assistant`)**:
  - Natural-language Q&A grounded in live OpenStreetMap places for the target city or GPS coordinates.
  - Supports **Google Gemini** (`GEMINI_API_KEY`) or **OpenAI** (`OPENAI_API_KEY`) on the server, plus an intelligent **Demo AI Mode** when no AI API key is configured.
- **Travel Itinerary Planner (`/itinerary`)**:
  - Generates chronological multi-day schedules (`Morning`, `Midday`, `Afternoon`, `Evening`) tailored to travel dates, interests, budget, and pace, with nearest-neighbor route optimization and an interactive numbered route map.
- **Authentication & Explorer Dashboard (`/auth`, `/dashboard`)**:
  - Sign up, sign in, one-click Demo Explorer account, logout, and preference editing secured by HMAC-SHA256 signed HTTP-only cookies and `scrypt` password hashing.
  - Manage saved destinations, favorites, recent searches, recently explored locations, saved itineraries, and personalized recommendations.
- **Light & Dark Mode**: Full system-aware and toggleable light/dark theme across UI and Leaflet map tiles.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router) & React 19
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS v4, Radix UI / shadcn components, Lucide icons, `next-themes`, Sonner toasts
- **Maps & Geospatial**: Leaflet, OpenStreetMap, Nominatim Geocoding API, Overpass API, OpenRouteService / OSRM
- **AI Integrations**: Google Gemini API, OpenAI API, Lamatic GraphQL Flow (all server-side via environment variables)

---

## Data Transparency

- **Verified OpenStreetMap Data**: Places retrieved from Overpass/Nominatim are badged `Verified OSM`. Fields like `openingHours`, `phone`, and `website` are displayed **only** when present in OpenStreetMap tags.
- **Sample / Demo Data**: When Overpass/Nominatim is unavailable or rate-limited, curated sample places are shown and explicitly badged `Sample / Demo`. No fake ratings, reviews, or opening hours are invented.

---

## Environment Variables

Copy `.env.example` to `.env.local` for local development:

```bash
cp .env.example .env.local
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Enables live Google Gemini responses in `/api/assistant` (otherwise uses Demo AI Mode) |
| `GEMINI_MODEL` | Optional | Gemini model ID (default: `gemini-2.5-flash`) |
| `OPENAI_API_KEY` | Optional | Fallback LLM provider if `GEMINI_API_KEY` is unset |
| `OPENAI_MODEL` | Optional | OpenAI model ID (default: `gpt-4o-mini`) |
| `LAMATIC_API_URL` | Optional | Lamatic GraphQL endpoint for `/api/explore-city` |
| `LAMATIC_API_KEY` | Optional | Server-side bearer token for Lamatic AI |
| `LAMATIC_FLOW_ID` | Optional | Lamatic Flow UUID |
| `LAMATIC_PROJECT_ID` | Optional | Lamatic Project UUID |
| `OPENROUTESERVICE_API_KEY` | Optional | Turn-by-turn routing in `/api/directions` (falls back to OSRM / estimated routing) |
| `AUTH_SECRET` | Recommended | Random 32+ char secret for signing HTTP-only session cookies |
| `NEXT_PUBLIC_APP_URL` | Optional | Canonical URL for `robots.txt` and `sitemap.xml` |
| `NEXT_PUBLIC_NOMINATIM_EMAIL` | Optional | Contact email included in Nominatim/Overpass `User-Agent` |

---

## Running Locally

```bash
# 1. Install dependencies (pnpm recommended to match pnpm-lock.yaml)
corepack pnpm install

# 2. Configure optional environment variables
cp .env.example .env.local

# 3. Start the development server
corepack pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

To run type checks and production build locally:

```bash
corepack pnpm exec tsc --noEmit
corepack pnpm build
```

---

## Deploying to Vercel

1. Push your updates to the `city-explorer-app` GitHub repository.
2. Import or redeploy the project in [Vercel](https://vercel.com).
3. In **Project Settings → Environment Variables**, add `AUTH_SECRET` and any optional API keys (`GEMINI_API_KEY`, `OPENROUTESERVICE_API_KEY`, `LAMATIC_*`, `NEXT_PUBLIC_APP_URL`).
4. Vercel automatically detects Next.js + `pnpm-lock.yaml` and runs `pnpm build`.
