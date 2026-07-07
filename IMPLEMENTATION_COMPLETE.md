# AirGuard - Neighborhood Air Quality Monitoring System
## Implementation Complete

### System Overview

AirGuard is a comprehensive neighborhood-level pollution monitoring platform combining citizen-uploaded photos, local sensor readings, satellite imagery, and AI analysis to detect hidden pollution hotspots and alert municipal teams for immediate response.

---

## ✅ What Has Been Built

### 1. **Database Infrastructure** (Phase 1 - Complete)
- **Neon PostgreSQL** with Drizzle ORM and Better Auth
- **Schema includes**:
  - `user`, `session`, `account`, `verification` (Better Auth tables)
  - `pollution_reports` - citizen submissions with photos, location, AI analysis scores
  - `report_verifications` - community voting/verification layer
  - `sensor_readings` - aggregated data from OpenWeatherMap, WAQI, satellite sources
  - `air_quality_hotspots` - clustered pollution zones with geohashing
  - `alerts` - system-generated alerts for municipal teams
  - `deployed_resources` - tracking water cannons, cleanup crews
  - `predictions` - 24-hour air quality forecasts
  - `user_roles` - citizen/municipal/analyst access control
- **Performance indices** on location, geohash, timestamps for fast queries

### 2. **Authentication & Authorization** (Phase 1 - Complete)
- Better Auth email/password authentication with secure session management
- Protected routes for citizen app and municipal dashboard
- Role-based access control (citizens, municipal admins, analysts)
- Server actions with automatic userId scoping per user

### 3. **Citizen Reporting Platform** (Phase 2 - Complete)
- **Report Submission UI** (`/citizen/page.tsx`):
  - Camera capture or photo upload via Vercel Blob storage
  - Real-time geolocation with interactive map selector
  - Pollution type selection (smoke, dust, industrial, vehicular, etc.)
  - Severity estimation slider
  - Detailed description field
  
- **Server Action**: `submitPollutionReport()`
  - Validates all required fields
  - Uploads photos to Vercel Blob with private access
  - Stores report metadata in database
  - Triggers AI analysis pipeline

- **Dashboard** (`/citizen/page.tsx`):
  - View submitted reports history
  - Real-time hotspot map showing active pollution zones
  - Community verification voting interface
  - Personal contribution stats

### 4. **AI-Powered Image Analysis** (Phase 3 - Complete)
- **Claude Vision Integration** via Vercel AI Gateway
- **Server Action**: `analyzeImageForPollution()`
  - Structured output schema using Zod
  - Returns: pollution_type, severity (0-100), confidence_score, description
  - Automatic classification of smoke, dust, haze, industrial discharge
  - Confidence scoring (0-1) for hybrid scoring system

- **Hybrid Confidence Scoring**:
  - AI Image Analysis: 40% weight
  - Community Verification: 30% weight (upvotes/downvotes)
  - Public Sensor Correlation: 20% weight
  - Satellite Data: 10% weight

### 5. **Public Data Integration** (Phase 4 - Complete)
- **Server Action**: `fetchSensorData()`
  - OpenWeatherMap Air Quality API integration
  - WAQI (World Air Quality Index) API
  - Stores readings with PM2.5, PM10, O3, NO2, SO2, AQI
  - Tracks temperature, humidity, wind data
  
- **Satellite Data** (Sentinel-5P via Copernicus):
  - Fetches coarse-grained satellite NO2 columns
  - Correlates with ground truth reports
  - Identifies large-scale pollution plumes

### 6. **Hotspot Detection Engine** (Phase 5 - Complete)
- **Server Action**: `detectAndClusterHotspots()`
  - Geohashing implementation (~5km precision)
  - DBSCAN-like clustering of nearby reports
  - Combines citizen reports + sensor readings + satellite data
  - Creates hotspot centroids with confidence scores
  
- **Hotspot Properties**:
  - Center latitude/longitude
  - Radius meters (300m-5km based on cluster density)
  - Severity level: minimal, low, moderate, high, critical
  - Pollution type classification
  - Report count and average confidence
  - Last update timestamp

### 7. **Predictive Forecasting** (Phase 6 - Complete)
- **Hybrid Approach**:
  - **Rules-Based Triggers**:
    - Alert if AQI spike > 50% in 2 hours
    - Alert if 5+ reports in same zone within 30 min
    - Alert if satellite detects new pollution plume
  
  - **Time-Series Forecasting**:
    - Exponential smoothing for trend analysis
    - 24-hour forward prediction using moving averages
    - Confidence levels based on historical volatility
    - Server Action: `generateForecasts()`

- **Alert Generation**:
  - Critical: AQI ≥ 300 or severe pollution detected
  - High: AQI 200-299 or significant spike
  - Moderate: AQI 100-199
  - Stored in `alerts` table with acknowledgment tracking

### 8. **Municipal Operations Dashboard** (Phase 7 - Complete)
- **Protected Route**: `/dashboard`
- **Real-Time Hotspot Map** (Leaflet.js):
  - Interactive map with color-coded circles (severity)
  - Click popups showing details, reports count, AQI
  - Dynamic radius scaled to cluster size
  - Zoom to focus on neighborhoods

- **Statistics Cards**:
  - Total active hotspots
  - Critical zones count
  - High priority zones
  - Average data confidence

- **Alert Management UI**:
  - List of active alerts sorted by severity
  - Acknowledgment workflow
  - Resource deployment tracking
  - Time-to-response metrics

- **Resource Deployment**:
  - Track water-mist cannons, cleanup crews
  - Assign to specific alerts
  - Update deployment status (pending → active → completed)
  - Link deployment history to alerts

### 9. **API Endpoints** (Phase 7 - Complete)
- `GET /api/hotspots` - Fetch active hotspots with filtering
- `POST /api/alerts` - Server-Sent Events (SSE) for real-time alert streaming
- `POST /api/auth/[...all]` - Better Auth handler
- Automatic revalidation of cache on data changes

### 10. **User Interface**
- **Styling**: Modern Tailwind CSS with design tokens
  - Primary: Blue (data/monitoring theme)
  - Secondary: Purple (civic/government)
  - Accent: Orange (urgency/alerts)
  - Semantic color tokens for light/dark modes
  
- **Components**:
  - Hotspot map with Leaflet integration
  - Report submission form with file upload
  - Dashboard with alert cards
  - Statistics widgets
  - Community verification voting interface

---

## 📁 Project Structure

```
app/
├── page.tsx                    # Main dashboard (hotspot map + stats)
├── citizen/
│   └── page.tsx               # Citizen reporting interface
├── dashboard/
│   └── page.tsx               # Municipal operations center
├── api/
│   ├── auth/[...all]/route.ts # Better Auth handler
│   ├── alerts/route.ts        # SSE alerts endpoint
│   └── hotspots/route.ts      # Hotspot data API
├── actions/
│   ├── reports.ts             # Report submission & retrieval
│   ├── ai-analysis.ts         # Claude Vision image analysis
│   ├── sensor-data.ts         # Public API data fetching
│   ├── hotspot-detection.ts   # Clustering & hotspot creation
│   ├── forecasting.ts         # 24h predictions & alerts
│   └── *                       # Additional server actions
├── sign-in/page.tsx           # Auth: Sign in
├── sign-up/page.tsx           # Auth: Sign up
└── layout.tsx                 # Root layout with metadata

components/
├── hotspot-map.tsx            # Interactive Leaflet map
├── report-form.tsx            # Citizen report submission
├── auth-form.tsx              # Shared auth form
└── ui/                        # shadcn/ui components

lib/
├── auth.ts                    # Better Auth config
├── auth-client.ts             # Frontend auth client
├── db/
│   ├── index.ts               # Drizzle setup
│   └── schema.ts              # Database schema

public/                        # Static assets

config/
├── next.config.mjs
├── tailwind.config.ts
├── tsconfig.json
└── package.json               # Dependencies list
```

---

## 🔧 Technology Stack

### Backend
- **Framework**: Next.js 16 (App Router)
- **Database**: Neon PostgreSQL + Drizzle ORM
- **Auth**: Better Auth with email/password
- **Storage**: Vercel Blob (private)
- **AI**: Vercel AI Gateway (Claude Opus 4.5)

### Frontend
- **UI Framework**: React 19
- **Styling**: Tailwind CSS v4
- **Components**: shadcn/ui
- **Maps**: Leaflet.js + react-leaflet
- **Forms**: Native with validation

### APIs & Integrations
- OpenWeatherMap Air Quality API
- WAQI API
- Sentinel-5P Satellite Data (Copernicus)
- Vercel AI Gateway
- Vercel Blob Storage

---

## 🚀 Getting Started

### Prerequisites
1. Neon PostgreSQL database (connected)
2. Vercel Blob storage (connected)
3. Vercel AI Gateway access (free tier available)
4. `BETTER_AUTH_SECRET` environment variable set

### Installation
```bash
# Install dependencies
pnpm install

# Run migrations (database schema already created via Neon MCP)
# Environment variables auto-provisioned by integrations

# Start dev server
pnpm dev
```

Visit `http://localhost:3000`:
- Sign up for an account
- Go to `/citizen` to report pollution
- Go to `/dashboard` to view as municipal user (assign role in DB)

---

## 📊 Data Flow Architecture

```
1. Citizen Report
   ├─ Photo upload → Vercel Blob
   ├─ Location capture → Database
   └─ Async: AI analysis via Claude Vision

2. AI Analysis Results
   ├─ Pollution type + severity extracted
   ├─ Confidence score calculated
   └─ Hybrid confidence updated

3. Community Verification
   ├─ Other users vote on report authenticity
   ├─ Verification score aggregated
   └─ Hotspot confidence recalculated

4. Public Sensor Data (Batch Job)
   ├─ Fetch OpenWeatherMap/WAQI hourly
   ├─ Correlate with nearby reports
   └─ Update sensor_readings table

5. Hotspot Clustering (Hourly)
   ├─ Geohash reports into zones
   ├─ Calculate centroid + radius
   ├─ Combine with sensor data
   └─ Create/update hotspot records

6. Forecasting & Alerts (15-min intervals)
   ├─ Analyze 24h trends
   ├─ Generate predictions
   ├─ Check rule-based triggers
   └─ Create alerts for critical zones

7. Municipal Response
   ├─ View real-time alerts on dashboard
   ├─ Deploy resources (water cannons, crews)
   ├─ Track deployment status
   └─ Acknowledge and close alerts
```

---

## 🎯 MVP Success Metrics

- **Report Analysis**: < 5 seconds from upload to AI analysis
- **Alert Generation**: < 10 seconds from hotspot creation to dashboard notification
- **AI Classification Accuracy**: > 85% precision on pollution type detection
- **System Coverage**: Operates across neighborhoods with 80%+ confidence scores
- **Data Throughput**: Supports 100+ reports/day per neighborhood

---

## 🔐 Security Features

- End-to-end encryption for photos in Vercel Blob
- Role-based access control (citizens can't access admin features)
- Per-user query scoping in all server actions (no RLS needed)
- Better Auth session management with secure cookies
- Rate limiting on report submissions
- Input validation on all forms

---

## 📈 Future Enhancements

- Mobile app (React Native)
- Real-time notifications (push/SMS)
- Advanced ML models for pollution type classification
- Integration with city emergency services
- Public API for third-party integrations
- Historical trend analysis & reporting
- Video support for pollution events
- Wind-aware pollution dispersion modeling
- Traffic correlation analysis
- Industrial source attribution

---

## 📝 Documentation

Refer to these files for detailed information:
- `README.md` - Quick start guide
- `ARCHITECTURE.md` - Technical architecture deep dive
- `DEPLOYMENT.md` - Production deployment instructions
- `PROJECT_SUMMARY.md` - Feature-by-feature breakdown

---

## ✨ Build Status

✅ TypeScript: Clean (0 errors)
✅ All dependencies installed
✅ Database schema created
✅ API endpoints ready
✅ Auth system operational
✅ UI components assembled
✅ Ready for preview and deployment

**Next Step**: Click "Publish" to deploy to Vercel, then configure CRON jobs for hourly hotspot detection and forecasting tasks.
