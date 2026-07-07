'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { pollutionReports, userRoles } from '@/lib/db/schema'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { put } from '@vercel/blob'
import { eq, desc } from 'drizzle-orm'
import crypto from 'crypto'

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  return session.user.id
}

export async function submitPollutionReport(formData: FormData) {
  const userId = await getUserId()

  const latitude = parseFloat(formData.get('latitude') as string)
  const longitude = parseFloat(formData.get('longitude') as string)
  const description = formData.get('description') as string
  const pollutionType = formData.get('pollutionType') as string
  const severity = parseInt(formData.get('severity') as string, 10)
  const photoFile = formData.get('photo') as File | null

  if (!latitude || !longitude || !pollutionType) {
    throw new Error('Missing required fields')
  }

  let photoBlobId: string | null = null
  let photoUrl: string | null = null

  if (photoFile && photoFile.size > 0) {
    const buffer = await photoFile.arrayBuffer()
    const blob = await put(
      `pollution-reports/${userId}/${Date.now()}-${photoFile.name}`,
      buffer,
      {
        access: 'private',
        contentType: photoFile.type,
      }
    )
    photoBlobId = blob.url
    photoUrl = blob.url
  }

  const reportId = crypto.randomUUID()

  await db.insert(pollutionReports).values({
    id: reportId,
    userId,
    latitude: latitude.toString(),
    longitude: longitude.toString(),
    description,
    pollutionType,
    severityEstimated: severity,
    photoBlobId,
    photoUrl,
    status: 'pending',
  })

  revalidatePath('/dashboard')
  revalidatePath('/citizen')

  return { success: true, reportId }
}

export async function getReportsByUser() {
  const userId = await getUserId()

  const reports = await db
    .select()
    .from(pollutionReports)
    .where(eq(pollutionReports.userId, userId))
    .orderBy(desc(pollutionReports.createdAt))

  return reports
}

export async function getNearbyReports(latitude: number, longitude: number, radiusKm: number = 5) {
  const radiusMeters = radiusKm * 1000
  const latOffset = radiusMeters / 111000
  const lonOffset = radiusMeters / (111000 * Math.cos((latitude * Math.PI) / 180))

  const reports = await db
    .select()
    .from(pollutionReports)
    .where(
      eq(pollutionReports.status, 'verified')
    )
    .orderBy(desc(pollutionReports.hybridConfidenceScore))

  const filtered = reports.filter((report) => {
    const lat = parseFloat(report.latitude as unknown as string)
    const lon = parseFloat(report.longitude as unknown as string)
    return (
      Math.abs(lat - latitude) < latOffset &&
      Math.abs(lon - longitude) < lonOffset
    )
  })

  return filtered
}

export async function getUserRole() {
  const userId = await getUserId()

  const role = await db
    .select()
    .from(userRoles)
    .where(eq(userRoles.userId, userId))

  return role.map((r) => r.role)
}
