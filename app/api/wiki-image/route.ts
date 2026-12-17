import { NextRequest, NextResponse } from 'next/server'
import { fetchWikipediaSummary } from '@/lib/osm'

function buildSvgFallback(label: string): string {
  const safe = label.replace(/[<>&"']/g, '').slice(0, 34)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="50%" stop-color="#0c4a6e"/>
      <stop offset="100%" stop-color="#0f766e"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#bg)"/>
  <g fill="#ffffff" opacity="0.12">
    <rect x="60" y="250" width="55" height="250" rx="4"/>
    <rect x="130" y="190" width="70" height="310" rx="4"/>
    <rect x="215" y="220" width="50" height="280" rx="4"/>
    <rect x="280" y="150" width="85" height="350" rx="4"/>
    <rect x="380" y="180" width="65" height="320" rx="4"/>
    <rect x="460" y="130" width="90" height="370" rx="4"/>
    <rect x="565" y="200" width="75" height="300" rx="4"/>
    <rect x="655" y="240" width="85" height="260" rx="4"/>
  </g>
  <circle cx="640" cy="105" r="46" fill="#38bdf8" opacity="0.24"/>
  <text x="56" y="425" fill="#f8fafc" font-family="system-ui, -apple-system, sans-serif" font-size="34" font-weight="700">${safe}</text>
  <text x="56" y="458" fill="#bae6fd" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="500">Smart City Explorer</text>
</svg>`
}

export async function GET(request: NextRequest) {
  const title = request.nextUrl.searchParams.get('title') || ''
  const city = request.nextUrl.searchParams.get('city') || 'City Explorer'

  if (title) {
    const wiki = await fetchWikipediaSummary(title)
    if (wiki.imageUrl) {
      return NextResponse.redirect(wiki.imageUrl, {
        headers: {
          'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
        },
      })
    }
  }

  return new NextResponse(buildSvgFallback(city), {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
