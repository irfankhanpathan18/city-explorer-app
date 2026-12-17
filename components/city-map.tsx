'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import { useTheme } from 'next-themes'
import { CATEGORY_MAP } from '@/lib/categories'
import type { PlaceItem } from '@/lib/types'

export interface CityMapProps {
  center: { lat: number; lon: number }
  places: PlaceItem[]
  selectedPlaceId?: string | null
  userLocation?: { lat: number; lon: number } | null
  routeCoordinates?: [number, number][]
  radiusKm?: number
  numberedMarkers?: boolean
  heightClass?: string
  onSelectPlace?: (place: PlaceItem) => void
  onOpenPlaceDetail?: (place: PlaceItem) => void
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function CityMap({
  center,
  places,
  selectedPlaceId,
  userLocation,
  routeCoordinates,
  radiusKm,
  numberedMarkers = false,
  heightClass = 'h-[460px]',
  onSelectPlace,
  onOpenPlaceDetail,
}: CityMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const tileLayerRef = useRef<L.TileLayer | null>(null)
  const markersLayerRef = useRef<L.LayerGroup | null>(null)
  const routeLayerRef = useRef<L.LayerGroup | null>(null)
  const { resolvedTheme } = useTheme()

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lon],
      zoom: 13,
      zoomControl: true,
    })

    mapRef.current = map
    markersLayerRef.current = L.layerGroup().addTo(map)
    routeLayerRef.current = L.layerGroup().addTo(map)

    return () => {
      map.remove()
      mapRef.current = null
      tileLayerRef.current = null
      markersLayerRef.current = null
      routeLayerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Update tile layer for light/dark mode
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current)
    }

    const isDark = resolvedTheme === 'dark'
    const tileUrl = isDark
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'

    const attribution = isDark
      ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>'
      : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

    tileLayerRef.current = L.tileLayer(tileUrl, {
      attribution,
      maxZoom: 19,
    }).addTo(map)
  }, [resolvedTheme])

  // Re-center when city center changes
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    map.flyTo([center.lat, center.lon], 13, { duration: 0.7 })
  }, [center.lat, center.lon])

  // Render place markers, user marker, and search radius
  useEffect(() => {
    const map = mapRef.current
    const layer = markersLayerRef.current
    if (!map || !layer) return

    layer.clearLayers()

    if (radiusKm && radiusKm > 0) {
      L.circle([center.lat, center.lon], {
        radius: radiusKm * 1000,
        color: '#0ea5e9',
        weight: 1.5,
        opacity: 0.45,
        fillColor: '#0ea5e9',
        fillOpacity: 0.05,
        dashArray: '6 6',
      }).addTo(layer)
    }

    if (userLocation) {
      const userIcon = L.divIcon({
        className: '',
        html: `<div style="width:16px;height:16px;border-radius:9999px;background:#0284c7;border:3px solid #ffffff;box-shadow:0 0 0 4px rgba(2,132,199,0.28);"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      })
      L.marker([userLocation.lat, userLocation.lon], { icon: userIcon })
        .bindPopup('<strong>Your Location</strong>')
        .addTo(layer)
    }

    const bounds: [number, number][] = []

    places.forEach((place, index) => {
      const meta = CATEGORY_MAP[place.category]
      const isSelected = place.id === selectedPlaceId
      const size = isSelected ? 34 : 28
      const label = numberedMarkers ? String(index + 1) : ''

      const markerIcon = L.divIcon({
        className: '',
        html: `<div style="
          width:${size}px;
          height:${size}px;
          border-radius:9999px;
          background:${meta.colorHex};
          color:#ffffff;
          display:flex;
          align-items:center;
          justify-content:center;
          font-size:11px;
          font-weight:700;
          border:${isSelected ? '3px solid #facc15' : '2.5px solid #ffffff'};
          box-shadow:0 4px 12px rgba(15,23,42,0.32);
          transition:transform 0.15s ease;
        ">${label || '<span style="width:7px;height:7px;border-radius:9999px;background:#fff;display:block;"></span>'}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      })

      const marker = L.marker([place.lat, place.lon], { icon: markerIcon })

      const popupEl = document.createElement('div')
      popupEl.style.minWidth = '200px'
      popupEl.innerHTML = `
        <div style="font-family:inherit;line-height:1.4;">
          <div style="font-size:11px;font-weight:600;color:${meta.colorHex};text-transform:uppercase;letter-spacing:0.04em;margin-bottom:2px;">
            ${escapeHtml(meta.shortLabel)}${place.dataSource === 'demo' ? ' · Sample' : ''}
          </div>
          <div style="font-size:14px;font-weight:700;margin-bottom:4px;">${escapeHtml(place.name)}</div>
          <div style="font-size:12px;opacity:0.78;margin-bottom:8px;">
            ${escapeHtml(place.address || place.city)}${place.distanceKm !== undefined ? ` · ${place.distanceKm.toFixed(1)} km` : ''}
          </div>
          <button type="button" data-open-detail="1" style="
            background:#0284c7;color:#fff;border:none;border-radius:6px;
            padding:5px 10px;font-size:12px;font-weight:600;cursor:pointer;width:100%;
          ">View Place Details</button>
        </div>
      `

      const btn = popupEl.querySelector('[data-open-detail]')
      if (btn) {
        btn.addEventListener('click', () => {
          onOpenPlaceDetail?.(place)
        })
      }

      marker.bindPopup(popupEl)
      marker.on('click', () => {
        onSelectPlace?.(place)
      })
      marker.addTo(layer)
      bounds.push([place.lat, place.lon])

      if (isSelected) {
        marker.openPopup()
      }
    })

    if (bounds.length > 1 && numberedMarkers) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 })
    }
  }, [
    places,
    selectedPlaceId,
    userLocation,
    radiusKm,
    center.lat,
    center.lon,
    numberedMarkers,
    onSelectPlace,
    onOpenPlaceDetail,
  ])

  // Render route polyline
  useEffect(() => {
    const map = mapRef.current
    const routeLayer = routeLayerRef.current
    if (!map || !routeLayer) return

    routeLayer.clearLayers()

    if (routeCoordinates && routeCoordinates.length >= 2) {
      const polyline = L.polyline(routeCoordinates, {
        color: '#0284c7',
        weight: 4,
        opacity: 0.85,
        dashArray: numberedMarkers ? '8 6' : undefined,
      }).addTo(routeLayer)

      map.fitBounds(polyline.getBounds(), { padding: [40, 40], maxZoom: 15 })
    }
  }, [routeCoordinates, numberedMarkers])

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl overflow-hidden border border-border/70 bg-muted/40`}
    />
  )
}
