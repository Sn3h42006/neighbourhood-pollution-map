# AirGuard System Architecture

High-level overview of the neighborhood air quality monitoring system's architecture, components, and data flows.

## System Components

### 1. Citizen Reporting Platform

**Purpose**: Enable residents to report pollution incidents with photographic evidence

**Components**:
- `app/citizen/page.tsx` - Citizen dashboard
- `components/report-form.tsx` - Report submission form
- `app/actions/reports.ts` - Report server actions

**Features**:
- GPS location detection
- Photo upload with preview
- Pollution type selection (smoke, dust, industrial, vehicle, fire)
- Severity rating (1-10)
- Personal report history

**Data Flow**:
```
User Form Input
    ↓
Client Validation
    ↓
Photo Upload → Vercel Blob Storage (Private)
    ↓
Server Action: submitPollutionReport()
    ↓
Store in Database with Status: 'pending'
    ↓
Return Report ID
```

### 2. AI Image Analysis Engine

**Purpose**: Automatically classify and score pollution in user-submitted photos

**Components**:
- `app/actions/ai-analysis.ts` - Claude Vision integration
- Vercel AI SDK (v7.0.16)
- Claude Opus 4.5 model

**Analysis Output**:
- `isPollution`: Boolean (actual pollution detected)
- `pollutionType`: Enum (smoke, dust, industrial, vehicle, fire, haze, other)
- `severity`: 0-10 score
- `confidence`: 0-1 confidence score
- `sources`: Array of detected pollution sources
- `description`: Detailed analysis text

**Hybrid Confidence Scoring**:
```
Hybrid Score = (AI_Confidence × 0.40) +
               (Community_Votes × 0.30) +
               (Sensor_Correlation × 0.20) +
               0.10  (baseline)
```

### 3. Sensor Data Integration

**Purpose**: Augment citizen reports with official air quality measurements

**Data Sources**:
1. **OpenWeatherMap Air Quality API**
   - PM2.5, PM10, O3, NO2, SO2
   - Real-time measurements
   - Global coverage

2. **WAQI (World Air Quality Index)**
   - AQI values
   - Historical data
   - City-specific stations

3. **Sentinel-5P Satellite Data** (Simulated)
   - NO2 column density
   - SO2 measurements
   - European coverage

**Components**:
- `app/actions/sensor-data.ts` - Data fetching and storage
- `lib/db/schema.ts` - `sensorReadings` table

**Data Storage**:
```sql
sensorReadings (
  id, latitude, longitude, source,
  pm25, pm10, o3, no2, so2,
  aqi, temperature, humidity,
  windSpeed, windDirection,
  recordedAt, fetchedAt
)
```

### 4. Hotspot Detection Engine

**Purpose**: Identify pollution clusters and create actionable alerts

**Algorithm**:
1. **Spatial Clustering** - Groups nearby reports
   - Haversine distance calculation
   - 500-meter cluster radius
   - Pollution type grouping

2. **Geohashing** - Efficient spatial indexing
   - 5-character geohash (~4.9km precision)
   - Fast lookups for nearby hotspots
   - Enables grid-based analysis

3. **Temporal Aggregation**
   - 24-hour rolling window
   - Time-series anomaly detection
   - Trend analysis

**Components**:
- `app/actions/hotspot-detection.ts` - Detection logic
- `lib/db/schema.ts` - `airQualityHotspots` table

**Hotspot Creation**:
```sql
airQualityHotspots (
  id, centerLatitude, centerLongitude,
  radiusMeters, geohash,
  pollutionType, severityLevel,
  reportCount, avgConfidenceScore,
  avgAqi, lastReportAt,
  status, createdAt, updatedAt
)
```

**Severity Levels**:
- **Critical**: AQI ≥ 400 (immediate response)
- **High**: AQI ≥ 300 (urgent response)
- **Moderate**: AQI ≥ 200 (planned response)
- **Low**: AQI ≥ 100 (monitoring)
- **Minimal**: < 100 (normal)

### 5. Alert System

**Purpose**: Notify municipal teams of critical pollution events

**Alert Types**:
- `high_confidence_detection` - From hotspot clustering
- `spike_detection` - Sudden pollution increase
- `forecast_critical` - Predicted critical AQI
- `resource_needed` - Manual escalation

**Components**:
- `lib/db/schema.ts` - `alerts` table
- `app/api/alerts/route.ts` - Alert API

**Alert Workflow**:
```
Hotspot Created (severity: high/critical)
    ↓
Alert Generated
    ↓
API Notification Sent
    ↓
Municipal Dashboard Updated (real-time)
    ↓
Admin Acknowledges
    ↓
Resources Deployed
    ↓
Alert Status: Closed
```

### 6. Predictive Forecasting System

**Purpose**: Anticipate 24-hour air quality trends for proactive response

**Forecasting Methods** (Hybrid):

1. **ARIMA-like Time Series**
   - First-order differencing
   - Exponential smoothing
   - Autoregressive modeling
   - Confidence intervals

2. **Rules-Based Forecast**
   - Rush hour effects (6-9am, 5-7pm, +15 AQI)
   - Weekend reduction (-15% AQI)
   - Trend carry-forward
   - Day-of-week patterns

**Components**:
- `app/actions/forecasting.ts` - Forecast generation
- `lib/db/schema.ts` - `predictions` table

**Forecast Example**:
```
Current AQI: 150
Next 24 hours: [155, 165, 180, 200, 210, 205, 190, 175, 160, 145, 140, 135, ...]
Confidence: 75-85%
Alert if any hour > 300
```

### 7. Municipal Operations Dashboard

**Purpose**: Real-time operational center for city response teams

**Components**:
- `app/dashboard/page.tsx` - Main dashboard
- `components/hotspot-map.tsx` - Interactive map
- `app/api/alerts/route.ts` - Real-time alert endpoint
- `app/api/hotspots/route.ts` - Hotspot data endpoint

**Dashboard Features**:
- Live hotspot map with severity colors
- Active alert list with sorting
- Resource deployment tracker
- 24-hour forecast display
- Statistics and KPIs
- Alert acknowledgement system

### 8. Real-time Map Component

**Purpose**: Visualize pollution hotspots geographically

**Technologies**:
- Leaflet.js (map library)
- react-leaflet (React bindings)
- OpenStreetMap tiles (base map)

**Features**:
- Hotspot circles with opacity (severity-based)
- Marker clustering
- User location display
- Popup information
- Color-coded severity levels

## Data Models

### User Entity
```
User (from Better Auth)
├── id (UUID)
├── email (unique)
├── name
├── emailVerified
├── createdAt
└── updatedAt
```

### Report Entity
```
PollutionReport
├── id (UUID)
├── userId (FK: user)
├── latitude, longitude (numeric)
├── description (text)
├── photoUrl, photoBlobId (from Vercel Blob)
├── pollutionType (enum)
├── severityEstimated (1-10)
├── aiConfidenceScore (0-1)
├── communityVerificationScore (0-1)
├── sensorCorrelationScore (0-1)
├── hybridConfidenceScore (0-1)
├── status (pending, verified, rejected)
├── createdAt, updatedAt
└── indexes: userId, (latitude, longitude)
```

### Hotspot Entity
```
AirQualityHotspot
├── id (UUID)
├── centerLatitude, centerLongitude (numeric)
├── radiusMeters (numeric)
├── geohash (string, indexed)
├── pollutionType (string)
├── severityLevel (enum: critical, high, moderate, low, minimal)
├── reportCount (integer)
├── avgConfidenceScore (0-1)
├── avgAqi (numeric)
├── lastReportAt, lastSensorUpdateAt (timestamp)
├── status (active, resolved, archived)
├── createdAt, updatedAt
└── indexes: geohash, (status, severityLevel)
```

### Alert Entity
```
Alert
├── id (UUID)
├── hotspotId (FK: hotspot)
├── alertType (enum)
├── severityLevel (enum)
├── message (text)
├── triggeredAt (timestamp)
├── status (active, acknowledged, resolved)
├── acknowledgedByMunicipality (boolean)
├── acknowledgedAt (timestamp)
├── acknowledgedByUserId (FK: user)
├── createdAt, updatedAt
└── indexes: (hotspotId, status), (severityLevel)
```

## API Endpoints

### Public Endpoints
- `GET /api/hotspots` - Fetch active hotspots
- `GET /api/alerts` - Fetch recent alerts (auth required)
- `POST /api/alerts` - Acknowledge alerts (auth required)

### Server Actions (Private)
- `submitPollutionReport()` - Submit new report
- `analyzeImageForPollution()` - Run AI analysis
- `detectAndCreateHotspots()` - Cluster reports
- `generateHotspotForecast()` - Generate predictions
- `getNearbyReadings()` - Get sensor data nearby
- `checkRulesBasedAlerts()` - Check spike conditions

## Authentication & Authorization

### Better Auth Setup
```typescript
auth = new BetterAuth({
  database: new Pool(),
  emailAndPassword: { enabled: true },
  socialProviders: {},
  sessionExpiration: 7 * 24 * 60 * 60 * 1000, // 7 days
})
```

### Role-Based Access
```sql
userRoles (
  id, userId, role, municipalityId
)
```

**Roles**:
- `citizen` - Can submit reports, verify others
- `municipal_admin` - Can see dashboard, deploy resources
- `analyst` - Can view data, generate reports
- `system_admin` - Full system access

## Security Measures

### Data Protection
- Encrypted file storage (Vercel Blob private)
- Per-user query scoping (no RLS, manual filtering)
- Input validation and sanitization
- Rate limiting on API endpoints

### Session Management
- Secure HTTP-only cookies
- CSRF protection
- Session expiration (7 days)
- Cross-site iframe compatibility (SameSite: none in dev)

### API Security
- Authorization headers validated
- Cron endpoint authentication
- CORS restrictions
- Request signing (optional)

## Performance Optimization

### Database Optimization
- Indexed columns for frequent queries
- Compound indexes for spatial queries
- Connection pooling via Drizzle
- Query result caching (SWR client-side)

### Frontend Optimization
- Component code splitting
- Image optimization
- Map lazy loading
- Real-time updates via API polling

### Caching Strategy
- Hotspot data: 5-minute cache
- Predictions: 1-hour cache
- Alerts: No cache (real-time)
- Sensor data: 10-minute cache

## Monitoring & Observability

### Metrics to Track
- Report submission rate (reports/hour)
- AI analysis accuracy (% correct classification)
- Hotspot detection latency (ms)
- Alert response time (minutes)
- Municipal team acknowledgement time (minutes)
- Forecast RMSE (mean error)

### Logging
- All report submissions
- AI analysis results
- Hotspot creations
- Alert triggers
- Resource deployments
- User actions

### Alerting
- High report volumes (>100/hour)
- AI analysis failures
- Database connection errors
- API latency spikes
- Forecast accuracy drops

## Scalability Considerations

### Horizontal Scaling
- Stateless API design enables multiple instances
- Database connection pooling
- CDN for static assets
- Distributed cron jobs (Vercel Functions)

### Vertical Scaling
- Database indexing strategy
- Query optimization
- Caching layers
- Batch processing for heavy operations

### Future Architecture
- Event-driven hotspot updates (Kafka/PubSub)
- Real-time WebSocket alerts
- Geospatial database (PostGIS)
- Machine learning pipeline (separate service)
- Data lake for analytics

## Integration Points

### External Services
- OpenWeatherMap (weather data)
- WAQI (air quality index)
- Vercel AI Gateway (Claude)
- Vercel Blob (file storage)
- Neon PostgreSQL (database)
- Better Auth (authentication)

### Future Integrations
- Emergency dispatch systems
- City AQI dashboards
- Environmental NGO networks
- Citizen notification apps
- SMS/push alerts

## Deployment Architecture

```
GitHub Repository
    ↓
Vercel Deployment (auto on push)
    ↓
Edge Functions (requests)
    ├── API endpoints
    ├── Server actions
    └── Cron jobs
    ↓
Neon PostgreSQL (primary database)
    ├── Automatic backups
    └── Read replicas (optional)
    ↓
Vercel Blob (file storage)
    ├── Private citizen photos
    └── Automatic versioning
```

This architecture enables rapid scaling from a neighborhood pilot to a city-wide system.
