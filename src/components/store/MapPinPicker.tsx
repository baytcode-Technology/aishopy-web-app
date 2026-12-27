'use client'

import { useEffect, useRef, useState } from 'react'
import type { Circle, Map as LeafletMap, Marker } from 'leaflet'
import 'leaflet/dist/leaflet.css'

type Props = {
  lat: number | null
  lng: number | null
  onChange: (lat: number, lng: number) => void
  heightClass?: string
  radiusKm?: number | null
  areaLat?: number | null
  areaLng?: number | null
}

const DEFAULT_CENTER: [number, number] = [10.8505, 76.2711]
const PIN_HTML =
  '<svg width="28" height="40" viewBox="0 0 28 40" aria-hidden="true"><path d="M14 1.5C7.1 1.5 1.5 7.1 1.5 14c0 9.4 12.5 24 12.5 24s12.5-14.6 12.5-24C26.5 7.1 20.9 1.5 14 1.5z" fill="#E11D48" stroke="#fff" stroke-width="2"/><circle cx="14" cy="14" r="4.5" fill="#fff"/></svg>'

function locationErrorMessage(code: number | undefined): string {
  if (code === 1) return 'Location permission is off. Tap the map to drop a pin.'
  return 'Could not find your location. Tap the map to drop a pin.'
}

export function MapPinPicker({
  lat,
  lng,
  onChange,
  heightClass = 'h-80',
  radiusKm = null,
  areaLat = null,
  areaLng = null,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const markerRef = useRef<Marker | null>(null)
  const circleRef = useRef<Circle | null>(null)
  const leafletRef = useRef<typeof import('leaflet') | null>(null)
  const onChangeRef = useRef(onChange)
  const [ready, setReady] = useState(false)
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState<string | null>(null)
  onChangeRef.current = onChange

  const pinLat = lat
  const pinLng = lng
  const circleLat = areaLat ?? lat
  const circleLng = areaLng ?? lng
  const showCircle =
    radiusKm != null && radiusKm > 0 && circleLat != null && circleLng != null

  useEffect(() => {
    let cancelled = false
    const node = containerRef.current
    if (!node) return

    void import('leaflet').then((L) => {
      if (cancelled || !containerRef.current) return
      leafletRef.current = L
      const start: [number, number] =
        pinLat != null && pinLng != null
          ? [pinLat, pinLng]
          : circleLat != null && circleLng != null
            ? [circleLat, circleLng]
            : DEFAULT_CENTER
      const map = L.map(containerRef.current, { zoomControl: true }).setView(
        start,
        pinLat != null || circleLat != null ? 13 : 7,
      )
      const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
      }).addTo(map)
      tiles.on('load', () => {
        if (!cancelled) setReady(true)
      })
      map.on('click', (event: { latlng: { lat: number; lng: number } }) => {
        onChangeRef.current(event.latlng.lat, event.latlng.lng)
      })
      mapRef.current = map
      const resize = () => map.invalidateSize()
      const observer = new ResizeObserver(resize)
      observer.observe(containerRef.current)
      requestAnimationFrame(resize)
      window.setTimeout(resize, 80)
      window.setTimeout(() => {
        if (!cancelled) setReady(true)
      }, 1200)
      ;(map as LeafletMap & { __resizeObserver?: ResizeObserver }).__resizeObserver = observer
    })

    return () => {
      cancelled = true
      const map = mapRef.current as (LeafletMap & { __resizeObserver?: ResizeObserver }) | null
      map?.__resizeObserver?.disconnect()
      map?.remove()
      mapRef.current = null
      markerRef.current = null
      circleRef.current = null
      leafletRef.current = null
    }
    // Recreate only on mount; later pin and radius updates run below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const L = leafletRef.current
    const map = mapRef.current
    if (!L || !map || !ready) return

    if (pinLat == null || pinLng == null) {
      if (markerRef.current) {
        markerRef.current.remove()
        markerRef.current = null
      }
      return
    }

    if (!markerRef.current) {
      const marker = L.marker([pinLat, pinLng], {
        draggable: true,
        icon: L.divIcon({
          className: 'map-pin-marker',
          html: PIN_HTML,
          iconSize: [28, 40],
          iconAnchor: [14, 40],
        }),
      }).addTo(map)
      marker.on('dragend', () => {
        const point = marker.getLatLng()
        onChangeRef.current(point.lat, point.lng)
      })
      markerRef.current = marker
    } else {
      markerRef.current.setLatLng([pinLat, pinLng])
    }

    if (showCircle) {
      map.panTo([pinLat, pinLng])
    } else {
      map.setView([pinLat, pinLng], Math.max(map.getZoom(), 15))
    }
  }, [pinLat, pinLng, ready, showCircle])

  useEffect(() => {
    const L = leafletRef.current
    const map = mapRef.current
    if (!L || !map || !ready) return

    if (!showCircle || circleLat == null || circleLng == null || radiusKm == null) {
      circleRef.current?.remove()
      circleRef.current = null
      return
    }

    if (!circleRef.current) {
      circleRef.current = L.circle([circleLat, circleLng], {
        radius: radiusKm * 1000,
        color: '#3B82F6',
        weight: 2,
        fillColor: '#3B82F6',
        fillOpacity: 0.16,
      }).addTo(map)
    } else {
      circleRef.current.setLatLng([circleLat, circleLng])
      circleRef.current.setRadius(radiusKm * 1000)
    }
    map.fitBounds(circleRef.current.getBounds(), { padding: [18, 18] })
  }, [circleLat, circleLng, radiusKm, ready, showCircle])

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Location is not available in this browser.')
      return
    }
    setLocating(true)
    setLocationError(null)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        onChange(position.coords.latitude, position.coords.longitude)
      },
      (error) => {
        setLocating(false)
        setLocationError(locationErrorMessage(error.code))
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <style>{`.map-pin-marker{background:transparent;border:none}`}</style>
      <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-gray-50">
        <div ref={containerRef} className={`${heightClass} w-full`} />
        {!ready ? (
          <div className="absolute inset-0 z-[500] flex flex-col items-center justify-center gap-2 bg-white/80">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-ink" />
            <p className="text-[13px] font-medium text-ink">Loading map…</p>
          </div>
        ) : null}
      </div>
      <button
        type="button"
        onClick={useCurrentLocation}
        disabled={locating}
        className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-xl border border-gray-300 bg-surface px-3 text-[13px] font-semibold text-ink disabled:opacity-60"
      >
        {locating ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-gray-200 border-t-ink" />
        ) : null}
        {locating ? 'Finding location…' : 'Use current location'}
      </button>
      {locationError ? <p className="text-[12px] font-medium text-[#E11D48]">{locationError}</p> : null}
      {lat != null && lng != null ? (
        <p className="text-[12px] text-gray-500">Pin set. Drag it or tap the map to move it.</p>
      ) : (
        <p className="text-[12px] text-gray-500">Tap the map to drop a pin.</p>
      )}
    </div>
  )
}
