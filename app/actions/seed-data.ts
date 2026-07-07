'use server'

import { db } from '@/lib/db'
import { pollutionReports, airQualityHotspots } from '@/lib/db/schema'
import { v4 as uuid } from 'uuid'

export async function seedTestData() {
  try {
    // Create test pollution reports at various locations
    const testReports = [
      {
        id: uuid(),
        userId: 'test-user-1',
        latitude: '40.7128',
        longitude: '-74.0060',
        description: 'Heavy smoke from industrial area',
        pollutionType: 'smoke',
        severityEstimated: 8,
        aiConfidenceScore: '0.85',
        communityVerificationScore: '0.70',
        sensorCorrelationScore: '0.75',
        hybridConfidenceScore: '0.77',
        status: 'verified',
      },
      {
        id: uuid(),
        userId: 'test-user-2',
        latitude: '40.7145',
        longitude: '-74.0058',
        description: 'Visible dust plume near construction',
        pollutionType: 'dust',
        severityEstimated: 7,
        aiConfidenceScore: '0.80',
        communityVerificationScore: '0.65',
        sensorCorrelationScore: '0.72',
        hybridConfidenceScore: '0.72',
        status: 'verified',
      },
      {
        id: uuid(),
        userId: 'test-user-3',
        latitude: '40.7160',
        longitude: '-74.0075',
        description: 'Haze over downtown area',
        pollutionType: 'haze',
        severityEstimated: 6,
        aiConfidenceScore: '0.75',
        communityVerificationScore: '0.60',
        sensorCorrelationScore: '0.68',
        hybridConfidenceScore: '0.68',
        status: 'verified',
      },
      {
        id: uuid(),
        userId: 'test-user-4',
        latitude: '40.7089',
        longitude: '-74.0120',
        description: 'Traffic-related pollution spike',
        pollutionType: 'emissions',
        severityEstimated: 5,
        aiConfidenceScore: '0.70',
        communityVerificationScore: '0.55',
        sensorCorrelationScore: '0.65',
        hybridConfidenceScore: '0.63',
        status: 'verified',
      },
    ]

    // Check if test data already exists
    const existingReports = await db.select().from(pollutionReports).limit(1)
    if (existingReports.length > 0) {
      console.log('[v0] Test data already exists, skipping seed')
      return { success: true, message: 'Test data already exists' }
    }

    // Insert test reports
    for (const report of testReports) {
      await db.insert(pollutionReports).values(report)
    }

    // Create test hotspot based on clustered reports
    const hotspot = {
      id: uuid(),
      centerLatitude: '40.7130',
      centerLongitude: '-74.0080',
      radiusMeters: '500',
      geohash: 'dr5regs',
      pollutionType: 'mixed',
      severityLevel: 'high',
      reportCount: 4,
      avgConfidenceScore: '0.70',
      avgAqi: '285',
      lastReportAt: new Date(),
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    await db.insert(airQualityHotspots).values(hotspot)

    console.log('[v0] Test data seeded successfully')
    return { success: true, message: 'Test data seeded successfully', hotspotId: hotspot.id }
  } catch (error) {
    console.error('[v0] Error seeding test data:', error)
    return { success: false, error: String(error) }
  }
}
