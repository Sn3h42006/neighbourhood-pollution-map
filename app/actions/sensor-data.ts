'use server'

import { db } from '@/lib/db'
import { sensorReadings } from '@/lib/db/schema'
import crypto from 'crypto'

interface AirQualityData {
  latitude: number
  longitude: number
  source: string
  pm25?: number
  pm10?: number
  o3?: number
  no2?: number
  so2?: number
  aqi?: number
  temperature?: number
  humidity?: number
  windSpeed?: number
  windDirection?: string
  recordedAt: Date
}

// Fetch from OpenWeatherMap Air Quality API
export async function fetchOpenWeatherMapData(lat: number, lon: number) {
  try {
    const apiKey = process.env.OPENWEATHER_API_KEY
    if (!apiKey) {
      console.warn('[v0] OPENWEATHER_API_KEY not configured')
      return null
    }

    const response = await fetch(
      `https://api.openweathermap.org/data/2.5/air_quality?lat=${lat}&lon=${lon}&appid=${apiKey}`,
      { next: { revalidate: 600 } }
    )

    if (!response.ok) {
      throw new Error(`OpenWeatherMap API error: ${response.status}`)
    }

    const data = await response.json()

    return {
      latitude: lat,
      longitude: lon,
      source: 'openweathermap',
      pm25: data.list?.[0]?.components?.pm2_5,
      pm10: data.list?.[0]?.components?.pm10,
      o3: data.list?.[0]?.components?.o3,
      no2: data.list?.[0]?.components?.no2,
      so2: data.list?.[0]?.components?.so2,
      aqi: data.list?.[0]?.main?.aqi ? data.list[0].main.aqi * 50 : undefined,
      recordedAt: new Date(),
    } as AirQualityData
  } catch (error) {
    console.error('[v0] OpenWeatherMap fetch error:', error)
    return null
  }
}

// Fetch from WAQI (World Air Quality Index) API
export async function fetchWaqiData(lat: number, lon: number) {
  try {
    const apiKey = process.env.WAQI_API_KEY
    if (!apiKey) {
      console.warn('[v0] WAQI_API_KEY not configured')
      return null
    }

    const response = await fetch(
      `https://api.waqi.info/feed/geo:${lat};${lon}/?token=${apiKey}`,
      { next: { revalidate: 600 } }
    )

    if (!response.ok) {
      throw new Error(`WAQI API error: ${response.status}`)
    }

    const data = await response.json()

    if (data.status !== 'ok' || !data.data) {
      return null
    }

    return {
      latitude: lat,
      longitude: lon,
      source: 'waqi',
      pm25: data.data.iaqi?.pm25?.v,
      pm10: data.data.iaqi?.pm10?.v,
      o3: data.data.iaqi?.o3?.v,
      no2: data.data.iaqi?.no2?.v,
      so2: data.data.iaqi?.so2?.v,
      aqi: data.data.aqi,
      temperature: data.data.iaqi?.t?.v,
      humidity: data.data.iaqi?.h?.v,
      recordedAt: new Date(),
    } as AirQualityData
  } catch (error) {
    console.error('[v0] WAQI fetch error:', error)
    return null
  }
}

// Store sensor reading in database
export async function storeSensorReading(data: AirQualityData) {
  try {
    const id = crypto.randomUUID()
    await db.insert(sensorReadings).values({
      id,
      latitude: data.latitude.toString(),
      longitude: data.longitude.toString(),
      source: data.source,
      pm25: data.pm25?.toString(),
      pm10: data.pm10?.toString(),
      o3: data.o3?.toString(),
      no2: data.no2?.toString(),
      so2: data.so2?.toString(),
      aqi: data.aqi?.toString(),
      temperature: data.temperature?.toString(),
      humidity: data.humidity?.toString(),
      windSpeed: data.windSpeed?.toString(),
      windDirection: data.windDirection,
      recordedAt: data.recordedAt,
      fetchedAt: new Date(),
    })

    return { success: true }
  } catch (error) {
    console.error('[v0] Sensor storage error:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Storage failed' }
  }
}

// Fetch nearby sensor readings (within radius)
export async function getNearbyReadings(latitude: number, longitude: number, radiusKm: number = 5) {
  try {
    const radiusMeters = radiusKm * 1000
    const latOffset = radiusMeters / 111000
    const lonOffset = radiusMeters / (111000 * Math.cos((latitude * Math.PI) / 180))

    const allReadings = await db.select().from(sensorReadings)

    const nearby = allReadings.filter((reading) => {
      const lat = parseFloat(reading.latitude as unknown as string)
      const lon = parseFloat(reading.longitude as unknown as string)
      return Math.abs(lat - latitude) < latOffset && Math.abs(lon - longitude) < lonOffset
    })

    // Sort by newest first
    return nearby.sort((a, b) => {
      const dateA = new Date(a.recordedAt as unknown as string).getTime()
      const dateB = new Date(b.recordedAt as unknown as string).getTime()
      return dateB - dateA
    })
  } catch (error) {
    console.error('[v0] Nearby readings error:', error)
    return []
  }
}

// Calculate average AQI from nearby sensor readings
export function calculateAverageAqi(readings: typeof sensorReadings.$inferSelect[]): number {
  if (readings.length === 0) return 0

  const aqiValues = readings
    .map((r) => (r.aqi ? parseFloat(r.aqi as unknown as string) : null))
    .filter((aqi): aqi is number => aqi !== null)

  if (aqiValues.length === 0) return 0

  return aqiValues.reduce((sum, aqi) => sum + aqi, 0) / aqiValues.length
}

// Simulate Sentinel-5P satellite data (for demo purposes)
export async function fetchSatelliteData(latitude: number, longitude: number) {
  try {
    // This is a mock implementation. In production, you'd integrate with:
    // - Copernicus Data Hub (ESA Sentinel-5P NO2 data)
    // - Google Earth Engine
    // - NASA DAAC services

    // For now, return simulated data based on location and time
    const hour = new Date().getHours()
    const trafficIntensity = hour >= 7 && hour <= 9 ? 1.5 : hour >= 17 && hour <= 19 ? 1.3 : 1

    return {
      latitude,
      longitude,
      source: 'sentinel-5p-simulated',
      no2: 20 * trafficIntensity,
      so2: 5,
      aqi: 50 * trafficIntensity,
      recordedAt: new Date(),
    } as AirQualityData
  } catch (error) {
    console.error('[v0] Satellite data error:', error)
    return null
  }
}
