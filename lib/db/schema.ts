import { pgTable, text, timestamp, boolean, numeric, integer } from 'drizzle-orm/pg-core'

// --- Better Auth required tables -------------------------------------------
// Column names are camelCase to match Better Auth's defaults. Do not rename.

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

// --- App tables ------------------------------------------------------------
// Add your app tables below. Always include a plain `userId` column so queries
// can be scoped per user — the security model depends on this column existing,
// not on a foreign key. Do NOT add a foreign key constraint
// (`.references(() => user.id, ...)`) unless the user explicitly asks for
// foreign keys or referential integrity; FK constraints make iterating on the
// schema harder.
//
// Example:
//
// import { serial } from "drizzle-orm/pg-core"
//
// export const todos = pgTable("todos", {
//   id: serial("id").primaryKey(),
//   userId: text("userId").notNull(),
//   title: text("title").notNull(),
//   completed: boolean("completed").notNull().default(false),
//   createdAt: timestamp("createdAt").notNull().defaultNow(),
// })
//
// If the user asks for foreign keys, add the reference back in:
//   userId: text("userId")
//     .notNull()
//     .references(() => user.id, { onDelete: "cascade" }),

// --- Pollution Monitoring App Tables ---------------------------------------

export const pollutionReports = pgTable('pollution_reports', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  latitude: numeric('latitude').notNull(),
  longitude: numeric('longitude').notNull(),
  description: text('description'),
  photoUrl: text('photo_url'),
  photoBlobId: text('photo_blob_id'),
  pollutionType: text('pollution_type').notNull(),
  severityEstimated: integer('severity_estimated'),
  aiConfidenceScore: numeric('ai_confidence_score').default('0'),
  communityVerificationScore: numeric('community_verification_score').default('0'),
  sensorCorrelationScore: numeric('sensor_correlation_score').default('0'),
  hybridConfidenceScore: numeric('hybrid_confidence_score').default('0'),
  status: text('status').default('pending'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const reportVerifications = pgTable('report_verifications', {
  id: text('id').primaryKey(),
  reportId: text('report_id').notNull(),
  verifierUserId: text('verifier_user_id').notNull(),
  verificationType: text('verification_type').notNull(),
  vote: boolean('vote').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const sensorReadings = pgTable('sensor_readings', {
  id: text('id').primaryKey(),
  latitude: numeric('latitude').notNull(),
  longitude: numeric('longitude').notNull(),
  source: text('source').notNull(),
  pm25: numeric('pm25'),
  pm10: numeric('pm10'),
  o3: numeric('o3'),
  no2: numeric('no2'),
  so2: numeric('so2'),
  aqi: numeric('aqi'),
  temperature: numeric('temperature'),
  humidity: numeric('humidity'),
  windSpeed: numeric('wind_speed'),
  windDirection: text('wind_direction'),
  recordedAt: timestamp('recorded_at').notNull(),
  fetchedAt: timestamp('fetched_at').notNull().defaultNow(),
})

export const airQualityHotspots = pgTable('air_quality_hotspots', {
  id: text('id').primaryKey(),
  centerLatitude: numeric('center_latitude').notNull(),
  centerLongitude: numeric('center_longitude').notNull(),
  radiusMeters: numeric('radius_meters').notNull(),
  geohash: text('geohash').notNull(),
  pollutionType: text('pollution_type').notNull(),
  severityLevel: text('severity_level').notNull(),
  reportCount: integer('report_count').default(0),
  avgConfidenceScore: numeric('avg_confidence_score').default('0'),
  avgAqi: numeric('avg_aqi'),
  lastReportAt: timestamp('last_report_at'),
  lastSensorUpdateAt: timestamp('last_sensor_update_at'),
  status: text('status').default('active'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const alerts = pgTable('alerts', {
  id: text('id').primaryKey(),
  hotspotId: text('hotspot_id').notNull(),
  alertType: text('alert_type').notNull(),
  severityLevel: text('severity_level').notNull(),
  message: text('message').notNull(),
  triggeredAt: timestamp('triggered_at').notNull().defaultNow(),
  status: text('status').default('active'),
  acknowledgedByMunicipality: boolean('acknowledged_by_municipality').default(false),
  acknowledgedAt: timestamp('acknowledged_at'),
  acknowledgedByUserId: text('acknowledged_by_user_id'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const deployedResources = pgTable('deployed_resources', {
  id: text('id').primaryKey(),
  alertId: text('alert_id').notNull(),
  resourceType: text('resource_type').notNull(),
  resourceName: text('resource_name'),
  status: text('status').notNull(),
  latitude: numeric('latitude'),
  longitude: numeric('longitude'),
  deployedAt: timestamp('deployed_at').notNull().defaultNow(),
  completedAt: timestamp('completed_at'),
  notes: text('notes'),
  dispatchedByUserId: text('dispatched_by_user_id').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const predictions = pgTable('predictions', {
  id: text('id').primaryKey(),
  hotspotId: text('hotspot_id').notNull(),
  predictedAqi: numeric('predicted_aqi').notNull(),
  confidenceLevel: numeric('confidence_level').notNull(),
  predictedForTimestamp: timestamp('predicted_for_timestamp').notNull(),
  predictionMethod: text('prediction_method').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const userRoles = pgTable('user_roles', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  role: text('role').notNull(),
  municipalityId: text('municipality_id'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})
