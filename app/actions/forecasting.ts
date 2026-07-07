'use server'

import { db } from '@/lib/db'
import { sensorReadings, predictions, airQualityHotspots } from '@/lib/db/schema'
import { eq, gte } from 'drizzle-orm'
import crypto from 'crypto'

interface TimeSeriesPoint {
  timestamp: Date
  aqi: number
}

// Simple exponential smoothing for trend analysis
export function exponentialSmoothing(values: number[], alpha: number = 0.3): number[] {
  if (values.length === 0) return []

  const smoothed = [values[0]]

  for (let i = 1; i < values.length; i++) {
    const newValue = alpha * values[i] + (1 - alpha) * smoothed[i - 1]
    smoothed.push(newValue)
  }

  return smoothed
}

// Simple moving average
function movingAverage(values: number[], window: number = 3): number[] {
  const result = []

  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - window + 1)
    const windowValues = values.slice(start, i + 1)
    const avg = windowValues.reduce((a, b) => a + b, 0) / windowValues.length
    result.push(avg)
  }

  return result
}

// Basic ARIMA-like forecast using differencing and autoregressive model
export function forecastWithArima(
  historicalValues: number[],
  hoursAhead: number,
  confidence: number = 0.85
): { forecast: number; lower: number; upper: number } {
  if (historicalValues.length < 3) {
    // Not enough data, return current value
    const current = historicalValues[historicalValues.length - 1] || 0
    return {
      forecast: current,
      lower: current * 0.8,
      upper: current * 1.2,
    }
  }

  // First differencing
  const differenced = []
  for (let i = 1; i < historicalValues.length; i++) {
    differenced.push(historicalValues[i] - historicalValues[i - 1])
  }

  // Calculate trend from differenced values
  const trend = differenced.length > 0 ? differenced.reduce((a, b) => a + b, 0) / differenced.length : 0

  // Apply exponential smoothing
  const smoothed = exponentialSmoothing(historicalValues, 0.4)
  const lastSmoothed = smoothed[smoothed.length - 1]

  // Simple forecast: current + trend * hoursAhead
  const forecast = lastSmoothed + trend * (hoursAhead / 3)

  // Calculate confidence interval based on historical volatility
  const variance = historicalValues.reduce((sum, val) => sum + Math.pow(val - lastSmoothed, 2), 0) / historicalValues.length
  const stdDev = Math.sqrt(variance)

  // Z-score for confidence level (approximation)
  const zScore = confidence > 0.95 ? 1.96 : confidence > 0.9 ? 1.645 : 1.28

  const margin = stdDev * zScore
  const lower = Math.max(0, forecast - margin)
  const upper = forecast + margin

  return {
    forecast: Math.max(0, forecast),
    lower,
    upper,
  }
}

// Rules-based forecast
export function forecastWithRules(
  currentAqi: number,
  hourOfDay: number,
  dayOfWeek: number,
  recentTrend: number
): { forecast: number; method: string; confidence: number } {
  let forecast = currentAqi
  let confidence = 0.7

  // Rush hour effects (6-9am, 5-7pm)
  const isRushHour = (hourOfDay >= 6 && hourOfDay <= 9) || (hourOfDay >= 17 && hourOfDay <= 19)
  if (isRushHour) {
    forecast += 15
    confidence = 0.75
  }

  // Weekend effect
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
  if (isWeekend) {
    forecast *= 0.85
    confidence = 0.72
  }

  // Trend effect (if recently increasing)
  if (recentTrend > 5) {
    forecast += recentTrend * 0.6
    confidence = 0.68
  } else if (recentTrend < -5) {
    forecast = Math.max(0, forecast + recentTrend * 0.8)
    confidence = 0.68
  }

  // Ensure forecast stays within reasonable bounds
  forecast = Math.max(0, Math.min(500, forecast))

  return {
    forecast,
    method: 'rules-based',
    confidence,
  }
}

// Generate 24-hour forecast for a hotspot
export async function generateHotspotForecast(hotspotId: string) {
  try {
    // Get hotspot details
    const hotspot = await db
      .select()
      .from(airQualityHotspots)
      .where(eq(airQualityHotspots.id, hotspotId))

    if (hotspot.length === 0) {
      return { error: 'Hotspot not found' }
    }

    const spot = hotspot[0]

    // Get historical sensor data near this hotspot
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const readings = await db
      .select()
      .from(sensorReadings)
      .where(gte(sensorReadings.fetchedAt as any, oneDayAgo))

    // Filter to nearby readings (within 2km)
    const nearbyReadings = readings.filter((r) => {
      const rLat = parseFloat(r.latitude as unknown as string)
      const rLon = parseFloat(r.longitude as unknown as string)
      const spotLat = typeof spot.centerLatitude === 'string' ? parseFloat(spot.centerLatitude) : spot.centerLatitude
      const spotLon = typeof spot.centerLongitude === 'string' ? parseFloat(spot.centerLongitude) : spot.centerLongitude
      const distance = Math.sqrt(
        Math.pow(rLat - spotLat, 2) +
          Math.pow(rLon - spotLon, 2)
      )
      return distance < 0.018 // ~2km at equator
    })

    // Extract AQI values
    const aqiValues = nearbyReadings
      .filter((r) => r.aqi)
      .map((r) => parseFloat(r.aqi as unknown as string))
      .sort((a, b) => a - b)

    const currentAqi = aqiValues.length > 0 ? aqiValues[aqiValues.length - 1] : 100

    // Calculate recent trend
    const recentTrend =
      aqiValues.length > 1
        ? aqiValues[aqiValues.length - 1] - aqiValues[Math.max(0, aqiValues.length - 4)]
        : 0

    // Generate hourly forecasts for next 24 hours
    const now = new Date()
    const forecasts = []

    for (let hour = 1; hour <= 24; hour++) {
      const futureTime = new Date(now.getTime() + hour * 60 * 60 * 1000)
      const hourOfDay = futureTime.getHours()
      const dayOfWeek = futureTime.getDay()

      // Use hybrid forecasting
      const arimaForecast = forecastWithArima(aqiValues, hour, 0.85)
      const rulesForecast = forecastWithRules(currentAqi, hourOfDay, dayOfWeek, recentTrend)

      // Weighted average of both methods
      const hybridForecast = arimaForecast.forecast * 0.6 + rulesForecast.forecast * 0.4
      const hybridConfidence = (arimaForecast.forecast > 0 ? 0.75 : 0.7 + rulesForecast.confidence) / 2

      const predictionId = crypto.randomUUID()

      forecasts.push({
        id: predictionId,
        hotspotId,
        predictedAqi: hybridForecast,
        confidenceLevel: hybridConfidence,
        predictedForTimestamp: futureTime,
        predictionMethod: 'hybrid-arima-rules',
      })
    }

    // Store predictions
    for (const forecast of forecasts) {
      try {
        await db.insert(predictions).values({
          id: forecast.id,
          hotspotId: forecast.hotspotId,
          predictedAqi: forecast.predictedAqi.toString(),
          confidenceLevel: forecast.confidenceLevel.toString(),
          predictedForTimestamp: forecast.predictedForTimestamp,
          predictionMethod: forecast.predictionMethod,
          createdAt: new Date(),
        })
      } catch (e) {
        console.error('[v0] Failed to store prediction:', e)
      }
    }

    return {
      success: true,
      hotspoId: hotspotId,
      forecasts: forecasts.length,
      currentAqi,
      trend: recentTrend,
    }
  } catch (error) {
    console.error('[v0] Forecast generation error:', error)
    return { error: error instanceof Error ? error.message : 'Forecast failed' }
  }
}

// Get next critical prediction for a hotspot
export async function getNextCriticalPrediction(hotspotId: string) {
  try {
    const now = new Date()
    const future24h = new Date(now.getTime() + 24 * 60 * 60 * 1000)

    const predictions_data = await db
      .select()
      .from(predictions)
      .where(eq(predictions.hotspotId, hotspotId))

    const criticalPredictions = predictions_data
      .filter(
        (p) => {
          const predTime = new Date(p.predictedForTimestamp instanceof Date ? p.predictedForTimestamp : p.predictedForTimestamp as unknown as string)
          const aqi = parseFloat(p.predictedAqi as unknown as string)
          return predTime >= now && predTime <= future24h && aqi >= 300
        }
      )
      .sort(
        (a, b) => {
          const timeA = new Date(a.predictedForTimestamp instanceof Date ? a.predictedForTimestamp : a.predictedForTimestamp as unknown as string).getTime()
          const timeB = new Date(b.predictedForTimestamp instanceof Date ? b.predictedForTimestamp : b.predictedForTimestamp as unknown as string).getTime()
          return timeA - timeB
        }
      )

    return criticalPredictions.length > 0 ? criticalPredictions[0] : null
  } catch (error) {
    console.error('[v0] Critical prediction fetch error:', error)
    return null
  }
}
