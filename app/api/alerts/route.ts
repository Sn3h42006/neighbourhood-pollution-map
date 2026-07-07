import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { alerts, airQualityHotspots } from '@/lib/db/schema'
import { eq, and, desc } from 'drizzle-orm'
import { headers } from 'next/headers'

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user) {
      return new Response('Unauthorized', { status: 401 })
    }

    // Fetch active alerts with hotspot details
    const activeAlerts = await db
      .select()
      .from(alerts)
      .where(eq(alerts.status, 'active'))
      .orderBy(desc(alerts.triggeredAt))

    // Enrich with hotspot data
    const enrichedAlerts = await Promise.all(
      activeAlerts.map(async (alert) => {
        const hotspot = await db
          .select()
          .from(airQualityHotspots)
          .where(eq(airQualityHotspots.id, alert.hotspotId))

        return {
          ...alert,
          hotspot: hotspot[0] || null,
        }
      })
    )

    return Response.json(enrichedAlerts)
  } catch (error) {
    console.error('[v0] Alerts fetch error:', error)
    return Response.json(
      { error: 'Failed to fetch alerts' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user) {
      return new Response('Unauthorized', { status: 401 })
    }

    const body = await request.json()
    const { alertId, acknowledged } = body

    if (!alertId) {
      return Response.json(
        { error: 'Alert ID required' },
        { status: 400 }
      )
    }

    // Update alert acknowledgement
    if (acknowledged) {
      await db
        .update(alerts)
        .set({
          acknowledgedByMunicipality: true,
          acknowledgedAt: new Date(),
          acknowledgedByUserId: session.user.id,
          updatedAt: new Date(),
        })
        .where(eq(alerts.id, alertId))
    }

    return Response.json({ success: true })
  } catch (error) {
    console.error('[v0] Alert update error:', error)
    return Response.json(
      { error: 'Failed to update alert' },
      { status: 500 }
    )
  }
}
