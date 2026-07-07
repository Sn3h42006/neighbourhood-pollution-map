'use server'

import { db } from '@/lib/db'
import { pollutionReports, airQualityHotspots, alerts, sensorReadings } from '@/lib/db/schema'
import { eq, and, gt, gte } from 'drizzle-orm'
import crypto from 'crypto'
import { calculateHybridConfidenceScore, determineSeverityLevel } from './ai-analysis'

interface ClusterPoint {
  id: string
  latitude: number
  longitude: number
  confidence: number
  pollutionType: string
  aqi?: number
  timestamp: Date
}

// Simple geohash implementation (5 character precision ~ 4.9km)
export function getGeohash(latitude: number, longitude: number, precision: number = 5): string {
  const LAT_MIN = -90,
    LAT_MAX = 90
  const LON_MIN = -180,
    LON_MAX = 180

  let geohash = ''
  let bit = 0
  let ch = 0
  let isEven = true

  let latMin = LAT_MIN,
    latMax = LAT_MAX
  let lonMin = LON_MIN,
    lonMax = LON_MAX

  while (geohash.length < precision) {
    if (isEven) {
      const mid = (lonMin + lonMax) / 2
      if (longitude >= mid) {
        ch |= 1 << (4 - bit)
        lonMin = mid
      } else {
        lonMax = mid
      }
    } else {
      const mid = (latMin + latMax) / 2
      if (latitude >= mid) {
        ch |= 1 << (4 - bit)
        latMin = mid
      } else {
        latMax = mid
      }
    }

    isEven = !isEven

    if (bit < 4) {
      bit++
    } else {
      geohash += '0123456789bcdefghjkmnpqrstuvwxyz'[ch]
      bit = 0
      ch = 0
    }
  }

  return geohash
}

// Haversine distance calculator (meters)
function getDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000
  const φ1 = (lat1 * Math.PI) / 180
  const φ2 = (lat2 * Math.PI) / 180
  const Δφ = ((lat2 - lat1) * Math.PI) / 180
  const Δλ = ((lon2 - lon1) * Math.PI) / 180

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return R * c
}

// Cluster nearby reports using simple spatial clustering
export function clusterReports(points: ClusterPoint[], radiusMeters: number = 500): ClusterPoint[][] {
  const clusters: ClusterPoint[][] = []
  const visited = new Set<string>()

  for (const point of points) {
    if (visited.has(point.id)) continue

    const cluster: ClusterPoint[] = [point]
    visited.add(point.id)

    for (const other of points) {
      if (visited.has(other.id)) continue

      const distance = getDistance(point.latitude, point.longitude, other.latitude, other.longitude)

      if (distance <= radiusMeters && other.pollutionType === point.pollutionType) {
        cluster.push(other)
        visited.add(other.id)
      }
    }

    clusters.push(cluster)
  }

  return clusters
}

// Calculate cluster center (centroid)
function getClusterCentroid(points: ClusterPoint[]): { lat: number; lon: number } {
  const avgLat = points.reduce((sum, p) => sum + p.latitude, 0) / points.length
  const avgLon = points.reduce((sum, p) => sum + p.longitude, 0) / points.length
  return { lat: avgLat, lon: avgLon }
}

// Calculate cluster radius (furthest point from center)
function getClusterRadius(points: ClusterPoint[], center: { lat: number; lon: number }): number {
  return Math.max(
    ...points.map((p) => getDistance(center.lat, center.lon, p.latitude, p.longitude))
  )
}

// Main hotspot detection job (should run periodically)
export async function detectAndCreateHotspots() {
  try {
    // Get recent verified reports (last 24 hours)
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const recentReports = await db
      .select()
      .from(pollutionReports)
      .where(gte(pollutionReports.createdAt as any, oneDayAgo))

    if (recentReports.length === 0) {
      console.log('[v0] No recent reports for hotspot detection')
      return { created: 0, updated: 0 }
    }

    // Convert to cluster points
    const points: ClusterPoint[] = recentReports.map((r) => ({
      id: r.id,
      latitude: parseFloat(r.latitude as unknown as string),
      longitude: parseFloat(r.longitude as unknown as string),
      confidence: parseFloat(r.hybridConfidenceScore as unknown as string),
      pollutionType: r.pollutionType,
      aqi: undefined,
      timestamp: new Date(r.createdAt as unknown as string),
    }))

    // Cluster reports
    const clusters = clusterReports(points, 500)

    let created = 0
    let updated = 0

    for (const cluster of clusters) {
      const centroid = getClusterCentroid(cluster)
      const radius = getClusterRadius(cluster, centroid)
      const geohash = getGeohash(centroid.lat, centroid.lon)
      const avgConfidence = cluster.reduce((sum, p) => sum + p.confidence, 0) / cluster.length
      const pollutionType = cluster[0].pollutionType

      // Check if hotspot already exists
      const existingHotspots = await db
        .select()
        .from(airQualityHotspots)
        .where(and(eq(airQualityHotspots.pollutionType, pollutionType), eq(airQualityHotspots.geohash, geohash)))

      if (existingHotspots.length > 0) {
        // Update existing hotspot
        const hotspot = existingHotspots[0]
        const newReportCount = (hotspot.reportCount || 0) + cluster.length

        await db
          .update(airQualityHotspots)
          .set({
            avgConfidenceScore: avgConfidence.toString(),
            reportCount: newReportCount,
            lastReportAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(airQualityHotspots.id, hotspot.id))

        updated++
      } else {
        // Create new hotspot
        const severityLevel = determineSeverityLevel(
          cluster[0].aqi || 100,
          avgConfidence
        )

        const hotspotId = crypto.randomUUID()

        await db.insert(airQualityHotspots).values({
          id: hotspotId,
          centerLatitude: centroid.lat.toString(),
          centerLongitude: centroid.lon.toString(),
          radiusMeters: Math.max(radius, 300).toString(),
          geohash,
          pollutionType,
          severityLevel,
          reportCount: cluster.length,
          avgConfidenceScore: avgConfidence.toString(),
          lastReportAt: new Date(),
          status: 'active',
          createdAt: new Date(),
          updatedAt: new Date(),
        })

        // Trigger alert for critical hotspots
        if (severityLevel === 'critical' || severityLevel === 'high') {
          await createAlert(hotspotId, severityLevel, pollutionType, cluster.length)
        }

        created++
      }
    }

    return { created, updated }
  } catch (error) {
    console.error('[v0] Hotspot detection error:', error)
    return { error: error instanceof Error ? error.message : 'Detection failed' }
  }
}

// Create alert for municipal team
async function createAlert(
  hotspotId: string,
  severityLevel: string,
  pollutionType: string,
  reportCount: number
) {
  try {
    const alertId = crypto.randomUUID()
    const message = `${severityLevel.toUpperCase()} pollution hotspot detected: ${pollutionType} with ${reportCount} reports`

    await db.insert(alerts).values({
      id: alertId,
      hotspotId,
      alertType: 'high_confidence_detection',
      severityLevel,
      message,
      triggeredAt: new Date(),
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    return { success: true, alertId }
  } catch (error) {
    console.error('[v0] Alert creation error:', error)
    return { error: error instanceof Error ? error.message : 'Alert creation failed' }
  }
}

// Rules-based trigger for immediate alerts
export async function checkRulesBasedAlerts() {
  try {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000)
    const recentReports = await db
      .select()
      .from(pollutionReports)
      .where(gte(pollutionReports.createdAt as any, fiveMinutesAgo))

    // Rule 1: 5+ high-confidence reports in 5 minutes at same location
    const clustered = clusterReports(
      recentReports.map((r) => ({
        id: r.id,
        latitude: parseFloat(r.latitude as unknown as string),
        longitude: parseFloat(r.longitude as unknown as string),
        confidence: parseFloat(r.hybridConfidenceScore as unknown as string),
        pollutionType: r.pollutionType,
        timestamp: new Date(r.createdAt as unknown as string),
      })),
      300 // 300m radius
    )

    const triggeredAlerts = []

    for (const cluster of clustered) {
      if (cluster.length >= 5) {
        const avgConfidence = cluster.reduce((sum, p) => sum + p.confidence, 0) / cluster.length
        if (avgConfidence >= 0.7) {
          triggeredAlerts.push({
            type: 'spike_detection',
            cluster,
            confidence: avgConfidence,
          })
        }
      }
    }

    return { alertsTriggered: triggeredAlerts.length, alerts: triggeredAlerts }
  } catch (error) {
    console.error('[v0] Rules-based alert check error:', error)
    return { error: error instanceof Error ? error.message : 'Check failed', alertsTriggered: 0 }
  }
}
