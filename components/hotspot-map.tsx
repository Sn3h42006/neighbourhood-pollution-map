'use client'

import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

interface Hotspot {
  id: string
  centerLatitude: string | number
  centerLongitude: string | number
  radiusMeters: string | number
  severityLevel: string
  pollutionType: string
  avgConfidenceScore: string | number | null
  avgAqi: string | number | null
  reportCount: number | null
}

interface HotspotMapProps {
  hotspots: Hotspot[]
  userLocation?: { lat: number; lon: number }
}

const severityColors = {
  critical: '#dc2626',
  high: '#ea580c',
  moderate: '#f59e0b',
  low: '#eab308',
  minimal: '#22c55e',
}

const severityRadius = {
  critical: 500,
  high: 400,
  moderate: 300,
  low: 200,
  minimal: 150,
}

// Helper function to safely convert values
function toNumber(val: string | number | null | undefined): number {
  if (val === null || val === undefined) return 0
  return typeof val === 'string' ? parseFloat(val) : val
}

export function HotspotMap({ hotspots, userLocation }: HotspotMapProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return <div className="w-full h-96 bg-muted rounded-lg flex items-center justify-center">Loading map...</div>
  }

  const defaultCenter: [number, number] = userLocation
    ? [userLocation.lat, userLocation.lon]
    : [40.7128, -74.006]

  const defaultZoom = 13

  return (
    <MapContainer center={defaultCenter} zoom={defaultZoom} className="w-full h-96 rounded-lg border border-border">
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; OpenStreetMap contributors'
      />

      {/* User location marker */}
      {userLocation && (
        <Marker
          position={[userLocation.lat, userLocation.lon]}
          icon={L.icon({
            iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIxMiIgY3k9IjEyIiByPSI4IiBmaWxsPSIjMDA2M2YyIiBzdHJva2U9IndoaXRlIiBzdHJva2Utd2lkdGg9IjIiLz48L3N2Zz4=',
            iconSize: [24, 24],
            iconAnchor: [12, 12],
          })}
        >
          <Popup>Your location</Popup>
        </Marker>
      )}

      {/* Hotspot circles and markers */}
      {hotspots.map((hotspot) => {
        const color = severityColors[hotspot.severityLevel as keyof typeof severityColors] || '#888888'
        const radius = severityRadius[hotspot.severityLevel as keyof typeof severityRadius] || 250
        const lat = toNumber(hotspot.centerLatitude)
        const lon = toNumber(hotspot.centerLongitude)
        const confidence = toNumber(hotspot.avgConfidenceScore)
        const aqi = toNumber(hotspot.avgAqi)

        return (
          <div key={hotspot.id}>
            <Circle
              center={[lat, lon]}
              radius={radius}
              pathOptions={{
                color: color,
                fillColor: color,
                fillOpacity: 0.2,
                weight: 2,
              }}
            >
              <Popup>
                <div className="text-sm space-y-1">
                  <p className="font-semibold text-foreground capitalize">{hotspot.pollutionType}</p>
                  <p className="text-muted-foreground">
                    Severity: <span className="font-medium capitalize">{hotspot.severityLevel}</span>
                  </p>
                  <p className="text-muted-foreground">Reports: {hotspot.reportCount}</p>
                  {aqi > 0 && (
                    <p className="text-muted-foreground">
                      Avg AQI: <span className="font-medium">{Math.round(aqi)}</span>
                    </p>
                  )}
                  {confidence > 0 && (
                    <p className="text-muted-foreground">
                      Confidence: {(confidence * 100).toFixed(0)}%
                    </p>
                  )}
                </div>
              </Popup>
            </Circle>

            <Marker
              position={[lat, lon]}
              icon={L.icon({
                iconUrl: `data:image/svg+xml;base64,${btoa(
                  `<svg width="32" height="40" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M16 0C9.4 0 4 5.4 4 12c0 8 12 28 12 28s12-20 12-28c0-6.6-5.4-12-12-12z" fill="${color}"/>
                  <circle cx="16" cy="12" r="4" fill="white"/>
                </svg>`
                )}`,
                iconSize: [32, 40],
                iconAnchor: [16, 40],
              })}
            >
              <Popup>
                <div className="text-sm space-y-1">
                  <p className="font-semibold text-foreground capitalize">{hotspot.pollutionType}</p>
                  <p className="text-muted-foreground">
                    Severity: <span className="font-medium capitalize">{hotspot.severityLevel}</span>
                  </p>
                  <p className="text-muted-foreground">Reports: {hotspot.reportCount}</p>
                  {aqi > 0 && (
                    <p className="text-muted-foreground">
                      Avg AQI: <span className="font-medium">{Math.round(aqi)}</span>
                    </p>
                  )}
                  {confidence > 0 && (
                    <p className="text-muted-foreground">
                      Confidence: {(confidence * 100).toFixed(0)}%
                    </p>
                  )}
                </div>
              </Popup>
            </Marker>
          </div>
        )
      })}
    </MapContainer>
  )
}
