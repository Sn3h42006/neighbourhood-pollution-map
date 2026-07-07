# AirGuard: Neighborhood Air Quality Monitoring System

A comprehensive platform combining citizen-generated pollution reports, AI image analysis, public sensor data, and satellite imagery to detect hyper-local air quality hotspots and enable rapid municipal response.

## System Architecture

### Core Components

1. **Citizen Reporting App** (`/app/citizen`)
   - Photo upload with camera integration
   - Location-based reporting (GPS)
   - Pollution type classification
   - Severity rating (1-10)
   - Real-time form validation

2. **AI Image Analysis Engine** (`/app/actions/ai-analysis.ts`)
   - Claude Vision API integration
   - Automated pollution detection
   - Type classification and severity scoring
   - Confidence scoring (0-1)
   - Hybrid confidence calculation

3. **Hotspot Detection Engine** (`/app/actions/hotspot-detection.ts`)
   - Spatial clustering using geohashing
   - Haversine distance calculations
   - Temporal report aggregation
   - Rules-based alert triggers
   - Critical hotspot detection

4. **Sensor Data Integration** (`/app/actions/sensor-data.ts`)
   - OpenWeatherMap Air Quality API
   - WAQI (World Air Quality Index) API
   - Satellite data simulation (Sentinel-5P)
   - Real-time data storage
   - Nearby reading correlation

5. **Predictive Forecasting** (`/app/actions/forecasting.ts`)
   - Hybrid ARIMA-rules forecasting
   - 24-hour ahead predictions
   - Traffic pattern effects
   - Weekend seasonality
   - Confidence intervals

6. **Municipal Dashboard** (`/app/dashboard`)
   - Real-time alert center
   - Hotspot visualization
   - Resource deployment tracking
   - Alert acknowledgement system
   - Critical prediction alerts

7. **Real-time Mapping** (`/components/hotspot-map.tsx`)
   - Leaflet-based interactive map
   - Hotspot circles with severity colors
   - Marker clustering
   - User location display

### Data Flow

```
Citizen Report (Photo + Location)
        ↓
Image Upload to Vercel Blob
        ↓
AI Analysis (Claude Vision) → AI Confidence Score
        ↓
Sensor Data Fetch (OpenWeatherMap/WAQI) → Sensor Correlation Score
        ↓
Hybrid Confidence Calculation
(40% AI + 30% Community + 20% Sensor + 10% Base)
        ↓
Hotspot Detection Engine (Clustering)
        ↓
Alert Generation (Rules + ML) → Municipal Dashboard
        ↓
24h Forecast Generation
        ↓
Resource Deployment & Tracking
```

## Database Schema

### Core Tables

- **users, sessions, accounts, verification** - Better Auth standard tables
- **pollution_reports** - Citizen reports with confidence scores
- **report_verifications** - Community voting on reports
- **sensor_readings** - Real-time air quality measurements
- **air_quality_hotspots** - Clustered pollution zones
- **alerts** - System-generated alerts for municipal teams
- **deployed_resources** - Water-mist cannons, cleanup crews
- **predictions** - 24-hour air quality forecasts
- **user_roles** - Role-based access (citizen, admin, analyst)

## Technology Stack

### Frontend
- Next.js 16 (App Router)
- React 19.2
- Tailwind CSS v4
- Leaflet & react-leaflet (mapping)
- Shadcn/ui components

### Backend
- Next.js Server Actions
- Vercel Blob (file storage)
- Neon PostgreSQL
- Drizzle ORM
- Better Auth (authentication)

### AI & APIs
- Vercel AI SDK v7
- Claude 3.5 Opus (image analysis)
- OpenWeatherMap Air Quality API
- WAQI API
- Sentinel-5P satellite data (simulated)

### Forecasting
- Exponential smoothing
- ARIMA-like differencing
- Rules-based ML
- Traffic pattern effects

## Setup Instructions

### Prerequisites

```bash
# 1. Environment variables (add to .env.local)
DATABASE_URL=postgresql://...
BETTER_AUTH_SECRET=<generate with: openssl rand -base64 32>
BLOB_READ_WRITE_TOKEN=vercel_blob_...
OPENWEATHER_API_KEY=<optional>
WAQI_API_KEY=<optional>
```

### Installation

```bash
# 1. Install dependencies
pnpm install

# 2. Start development server
pnpm dev

# 3. Access the app
# Citizen app: http://localhost:3000/citizen
# Municipal dashboard: http://localhost:3000/dashboard
# Main map: http://localhost:3000/
```

## Key Features

### Citizen Platform
- ✅ Real-time photo upload with AI analysis
- ✅ GPS location tagging
- ✅ Severity rating system
- ✅ Personal report history
- ✅ Community verification voting

### Detection Engine
- ✅ Spatial clustering (500m radius)
- ✅ Geohashing for efficient lookups
- ✅ Temporal aggregation (24h window)
- ✅ Hybrid confidence scoring
- ✅ Rules-based spike detection

### Municipal Operations
- ✅ Real-time alert dashboard
- ✅ Critical hotspot highlighting
- ✅ Resource deployment tracking
- ✅ 24-hour forecast alerts
- ✅ Map-based visualization

### Forecasting
- ✅ Traffic hour effects (6-9am, 5-7pm)
- ✅ Weekend seasonality
- ✅ Trend-based predictions
- ✅ Confidence intervals
- ✅ Critical alert generation

## Confidence Scoring

The system uses a hybrid scoring model:

```
Hybrid Score = (AI_Score × 0.40) + 
               (Community_Score × 0.30) + 
               (Sensor_Score × 0.20) + 
               0.10
```

**Severity Levels:**
- Critical: AQI ≥ 400
- High: AQI ≥ 300
- Moderate: AQI ≥ 200
- Low: AQI ≥ 100
- Minimal: < 100

## API Endpoints

### Public Data
- `GET /api/hotspots` - Active hotspots with filters
- `GET /api/alerts` - Municipal alerts (auth required)
- `POST /api/alerts` - Acknowledge alerts (auth required)

### Actions
- `submitPollutionReport()` - Submit report with photo
- `analyzeImageForPollution()` - AI image analysis
- `detectAndCreateHotspots()` - Hotspot clustering job
- `generateHotspotForecast()` - 24h predictions

## Performance Targets

- Report submission: < 5 seconds
- AI analysis: < 10 seconds
- Dashboard alerts: < 2 seconds
- Map rendering: < 3 seconds
- Hotspot clustering: < 30 seconds (batch job)

## Security

- ✅ Better Auth session management
- ✅ Per-user data scoping in queries
- ✅ File upload validation
- ✅ Private Blob storage
- ✅ CORS enabled for same-origin only
- ✅ Rate limiting recommendations

## Monitoring & Debugging

```bash
# View database schema
npx neon-cli db dump

# Check AI SDK DevTools
# Uncomment in code and visit http://localhost:3000/__devtools

# Monitor hotspot detection
# Check /app/actions/hotspot-detection.ts logs

# View forecasts
# SELECT * FROM predictions 
# WHERE predicted_for_timestamp > NOW() 
# AND predicted_for_timestamp < NOW() + INTERVAL '24 hours'
```

## Future Enhancements

1. **Real-time Streaming**
   - WebSocket alerts for municipal teams
   - Live report feeds
   - Dashboard subscriptions

2. **Advanced Forecasting**
   - Neural network models
   - Weather pattern integration
   - Historical seasonality

3. **Mobile Apps**
   - Native iOS/Android apps
   - Offline report queueing
   - Push notifications

4. **Integrations**
   - City AQI dashboards
   - Emergency dispatch systems
   - Environmental NGO partnerships

5. **Community Features**
   - Report discussions
   - Solution sharing
   - Leaderboard rewards

## Development Workflow

1. Make changes to files
2. Next.js hot-reload enables live preview
3. Test citizen app: `/citizen` routes
4. Test dashboard: `/dashboard` routes
5. Check database: Neon console
6. Deploy: `git push` to trigger Vercel deployment

## License

MIT

## Support

For issues, questions, or feature requests, please open an issue or contact the development team.
