# AirGuard: Project Summary

## Overview

**AirGuard** is a comprehensive neighborhood air quality monitoring platform that combines citizen-generated pollution reports, AI image analysis, real-time sensor data, and predictive forecasting to detect hyper-local pollution hotspots and enable rapid municipal response.

## Problem Statement

City-level air quality apps fail to detect hyper-local pollution events—garbage dump fires, industrial clusters, traffic-jammed intersections—because local authorities can't monitor every street. These hidden pollution pockets directly harm nearby residents while remaining invisible to traditional monitoring systems.

## Solution Architecture

### Two Integrated Platforms

#### 1. Citizen Reporting App (`/citizen`)
- Real-time photo upload with AI analysis
- GPS location tagging
- Pollution type and severity classification
- Personal report history and tracking
- Community verification voting

#### 2. Municipal Operations Dashboard (`/dashboard`)
- Real-time alert center
- Interactive hotspot map
- Critical pollution detection
- Resource deployment tracking
- 24-hour predictions with alerts
- Analytics and statistics

## Technology Stack

### Frontend
- **Framework**: Next.js 16 (App Router)
- **UI Library**: Shadcn/ui + Tailwind CSS v4
- **Maps**: Leaflet + react-leaflet
- **State**: React 19.2 with Server Components

### Backend
- **Platform**: Vercel (Edge Functions, Cron Jobs)
- **Language**: TypeScript
- **Database**: Neon PostgreSQL with Drizzle ORM
- **Authentication**: Better Auth (email + password)
- **File Storage**: Vercel Blob (private)

### AI & Integrations
- **LLM**: Claude 3.5 Opus via Vercel AI SDK
- **Image Analysis**: Vision API for pollution detection
- **Sensor Data**: OpenWeatherMap API, WAQI API
- **Satellite**: Sentinel-5P (simulated)

## Core Features

### Phase 1: Database & Auth ✅
- Neon PostgreSQL with 9 core tables
- Better Auth integration
- Row-level security via per-user scoping
- 5 performance indexes created

### Phase 2: Citizen Reporting ✅
- Photo upload → Vercel Blob
- GPS location detection
- Form validation and UX
- Report history dashboard
- Severity rating system

### Phase 3: AI Analysis ✅
- Claude Vision image analysis
- Automatic pollution classification
- Confidence scoring (0-1)
- Source detection
- Recommendation generation

### Phase 4: Sensor Integration ✅
- OpenWeatherMap Air Quality API
- WAQI integration
- Satellite data simulation
- Real-time data storage
- Nearby station correlation

### Phase 5: Hotspot Detection ✅
- Spatial clustering (Haversine + Geohashing)
- Temporal aggregation (24h window)
- Hybrid confidence scoring
- Rules-based spike alerts
- Severity classification

### Phase 6: Predictive Forecasting ✅
- Hybrid ARIMA + rules-based approach
- 24-hour ahead predictions
- Traffic pattern effects
- Weekend seasonality
- Confidence intervals

### Phase 7: Municipal Dashboard ✅
- Real-time alert display
- Interactive hotspot map
- Resource deployment tracker
- Statistics widgets
- Forecast integration

## Data Flow

```
Citizen Report (Photo + Location)
    ↓
[Vercel Blob] Image Storage
    ↓
[Claude Vision] AI Analysis → 40% confidence
    ↓
[OpenWeatherMap/WAQI] Sensor Data → 20% confidence
    ↓
Hybrid Scoring (40% AI + 30% Community + 20% Sensor + 10% Base)
    ↓
[Hotspot Detection] Clustering & Geohashing
    ↓
[Alert System] Trigger if High/Critical
    ↓
[Forecasting] Generate 24h Predictions
    ↓
[Municipal Dashboard] Real-time Display
    ↓
[Resource Deployment] Water-mist cannons, cleanup crews
```

## Key Metrics

### Confidence Scoring
- **AI Analysis**: 40% (Claude Vision accuracy)
- **Community Votes**: 30% (crowd verification)
- **Sensor Correlation**: 20% (official measurements)
- **Baseline**: 10% (system default)

### Severity Levels
- **Critical**: AQI ≥ 400 (immediate response)
- **High**: AQI ≥ 300 (urgent response)
- **Moderate**: AQI ≥ 200 (planned response)
- **Low**: AQI ≥ 100 (monitoring)
- **Minimal**: < 100 (normal)

### Performance Targets
- Report submission: <5 seconds
- AI image analysis: <10 seconds
- Dashboard alerts: <2 seconds
- Map rendering: <3 seconds
- Hotspot clustering: <30 seconds (batch)

## Database Schema

**Core Tables (9)**:
1. `user`, `session`, `account`, `verification` - Authentication
2. `pollution_reports` - Citizen submissions
3. `report_verifications` - Community votes
4. `sensor_readings` - Real-time measurements
5. `air_quality_hotspots` - Clustered zones
6. `alerts` - Municipal notifications
7. `deployed_resources` - Response tracking
8. `predictions` - 24h forecasts
9. `user_roles` - Role-based access

**Indexes** (5):
- `pollution_reports(userId)`
- `pollution_reports(latitude, longitude)`
- `sensor_readings(latitude, longitude, recorded_at)`
- `air_quality_hotspots(geohash)`
- `alerts(hotspot_id, status)`

## API Endpoints

### Public
- `GET /api/hotspots` - Active hotspots
- `GET /api/alerts` - Alert list (auth)
- `POST /api/alerts` - Acknowledge alert (auth)

### Server Actions
- `submitPollutionReport()` - Create report
- `analyzeImageForPollution()` - AI analysis
- `detectAndCreateHotspots()` - Clustering
- `generateHotspotForecast()` - 24h predictions
- `getNearbyReadings()` - Sensor correlation
- `checkRulesBasedAlerts()` - Spike detection

## Security Features

✅ Better Auth session management
✅ Per-user query scoping (no RLS)
✅ Private Blob file storage
✅ Input validation & sanitization
✅ CORS restrictions
✅ Rate limiting ready
✅ Secure cookie flags
✅ CSRF protection

## Environment Variables

```env
DATABASE_URL=postgresql://...
BETTER_AUTH_SECRET=<openssl rand -base64 32>
BLOB_READ_WRITE_TOKEN=vercel_blob_...
OPENWEATHER_API_KEY=<optional>
WAQI_API_KEY=<optional>
```

## File Structure

```
app/
├── api/
│   ├── alerts/
│   ├── hotspots/
│   └── auth/[...all]/
├── actions/
│   ├── reports.ts (submission & storage)
│   ├── ai-analysis.ts (Claude Vision)
│   ├── sensor-data.ts (API integration)
│   ├── hotspot-detection.ts (clustering)
│   └── forecasting.ts (predictions)
├── citizen/
│   └── page.tsx (citizen dashboard)
├── dashboard/
│   └── page.tsx (municipal dashboard)
├── sign-in/ & sign-up/
├── page.tsx (main dashboard)
└── layout.tsx

lib/
├── auth.ts (Better Auth config)
├── auth-client.ts (client)
└── db/
    ├── index.ts (Drizzle setup)
    └── schema.ts (all tables)

components/
├── report-form.tsx (citizen form)
├── hotspot-map.tsx (Leaflet map)
├── auth-form.tsx (auth)
├── ui/ (shadcn/ui components)

public/
├── icon.svg
└── apple-icon.png
```

## Getting Started

### Installation
```bash
pnpm install
pnpm dev
```

### Environment Setup
1. Create `.env.local`
2. Add Neon DATABASE_URL
3. Generate BETTER_AUTH_SECRET
4. Add BLOB_READ_WRITE_TOKEN
5. Optionally add API keys

### First Run
1. Visit http://localhost:3000/sign-up
2. Create citizen account
3. Submit pollution report at /citizen
4. View dashboard at /
5. Test admin dashboard at /dashboard

## Deployment

### Vercel Deployment
```bash
# Environment variables set in Vercel dashboard
vercel deploy --prod
```

See `DEPLOYMENT.md` for full instructions including:
- Pre-deployment checklist
- Production build steps
- Post-deployment verification
- Background job setup
- Monitoring configuration
- Rollback strategy

## Documentation Files

1. **README.md** - Getting started, features, setup
2. **ARCHITECTURE.md** - System design, components, data models
3. **DEPLOYMENT.md** - Production deployment guide
4. **PROJECT_SUMMARY.md** - This file

## Success Criteria

✅ Full integration of 8 system components
✅ Citizen app with AI-powered analysis
✅ Real-time hotspot detection
✅ Municipal operations dashboard
✅ 24-hour predictive forecasting
✅ Hybrid confidence scoring
✅ Interactive map visualization
✅ Secure authentication & authorization
✅ Database indexing for performance
✅ Production-ready deployment guide

## Future Enhancements

**Phase 8 Options**:
1. Real-time WebSocket alerts (vs polling)
2. Mobile app (iOS/Android)
3. SMS/push notifications
4. Advanced ML forecasting (LSTM neural networks)
5. Integration with emergency dispatch
6. Community leaderboards
7. Environmental NGO partnerships
8. Multi-city federation

## Key Learnings

### System Design
- Hybrid confidence scoring beats single-source trust
- Spatial clustering (geohashing) enables efficient lookups
- Rules-based alerts catch spikes faster than pure ML
- Temperature & humidity affect pollution patterns

### Architecture
- Server Actions simplify state management
- Drizzle ORM provides type safety without migrations
- Vercel Blob handles large file volumes efficiently
- Better Auth reduces auth security complexity

### User Experience
- GPS detection should be optional with manual entry
- Photo preview before upload improves confidence
- Real-time dashboard updates keep teams engaged
- Map-based visualization is intuitive for municipal teams

## Team & Contributions

Built as a comprehensive air quality monitoring system demonstrating:
- Full-stack Next.js development
- AI/ML integration (Claude Vision)
- Spatial data analysis
- Time-series forecasting
- Real-time systems design
- Production-ready security
- Complete documentation

## License

MIT License - Open source environmental monitoring

## Support

For questions or issues:
1. Check documentation files
2. Review code comments
3. Check Vercel/Neon dashboards
4. Monitor application logs

---

**Status**: Production Ready for Pilot Deployment

**Last Updated**: 2026-07-07

**Next Steps**: Deploy to Vercel, gather real citizen reports, validate AI accuracy, iterate on municipal workflows.
