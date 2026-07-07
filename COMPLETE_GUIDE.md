# AirGuard - Real-time Neighborhood Air Quality Monitoring Platform

## Overview

AirGuard is a comprehensive civic-tech platform that detects hyper-local air quality issues by combining citizen-uploaded pollution photos, sensor data, and satellite imagery. The system automatically identifies pollution hotspots, predicts 24-hour air quality spikes, and alerts municipal teams for immediate resource deployment.

## Problem Solved

City-level air quality apps miss hyper-local events like garbage dump fires, industrial clusters, and smog traps at busy junctions. These pollution pockets go unnoticed while directly harming nearby residents. AirGuard solves this by enabling bottom-up pollution monitoring through citizen reports combined with sensor correlations.

## Key Features

### Citizen Reporting App (`/citizen`)
- Upload pollution photos with location and description
- AI-powered image analysis (Claude Vision) classifies pollution type and severity
- Community verification voting system
- Real-time hybrid confidence scoring
- View active hotspots and pollution status
- Guest mode for instant access without registration

### Municipal Dashboard (`/dashboard`)
- Real-time interactive hotspot map (Leaflet.js)
- Live statistics: total hotspots, critical zones, priority alerts
- Detailed hotspot list with severity filtering
- Resource deployment tracking (water cannons, cleanup crews)
- 24-hour air quality predictions
- Alert acknowledgment workflow

### Main Dashboard (`/`)
- Overview of all active pollution zones
- Interactive map visualization
- Statistics dashboard
- Quick access to citizen reporting
- Demo data loader for testing

## System Architecture

### Database Schema (Neon PostgreSQL)

```
Tables:
- user (Better Auth)
- session (Better Auth)
- account (Better Auth)
- verification (Better Auth)
- pollution_reports: Citizen-submitted pollution incidents
- report_verifications: Community voting on reports
- sensor_readings: Public API air quality measurements
- air_quality_hotspots: Clustered pollution zones
- alerts: System-generated alerts for municipal teams
- deployed_resources: Tracking of cleanup/mitigation efforts
- predictions: 24-hour air quality forecasts
- user_roles: Permission management (citizen/admin/analyst)
```

### Data Flow

1. **Citizen Report** → Upload photo + location/type/severity
2. **AI Analysis** → Claude Vision analyzes image, generates confidence score
3. **Community Verification** → Other citizens vote on report validity
4. **Sensor Correlation** → System fetches nearby public sensor readings
5. **Hotspot Detection** → Geohashing clusters reports into zones
6. **Alert Generation** → Critical zones trigger municipal alerts
7. **Predictions** → Time-series forecasting predicts next 24 hours
8. **Resource Deployment** → Municipal teams log cleanup efforts

### Confidence Scoring Formula

```
Hybrid Score = (AI: 40%) + (Community Votes: 30%) + (Sensor Data: 20%) + (Satellite: 10%)
```

## Tech Stack

| Component | Technology |
|-----------|-----------|
| **Framework** | Next.js 16 (App Router) |
| **Database** | Neon PostgreSQL + Drizzle ORM |
| **Authentication** | Better Auth (Email/Password) |
| **File Storage** | Vercel Blob (encrypted) |
| **AI/ML** | Claude Vision (Vercel AI Gateway) |
| **Maps** | Leaflet.js + React Leaflet |
| **UI Components** | shadcn/ui + Tailwind CSS |
| **Forecasting** | Exponential Smoothing + ARIMA |
| **Spatial Indexing** | Geohashing |

## Getting Started

### Prerequisites

- Node.js 18+ and pnpm
- Neon PostgreSQL database
- Vercel Blob storage
- Vercel AI Gateway access

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   pnpm install
   ```

3. Set environment variables:
   ```bash
   DATABASE_URL=postgresql://...
   BETTER_AUTH_SECRET=$(openssl rand -base64 32)
   ```

4. Start dev server:
   ```bash
   pnpm dev
   ```

5. Open http://localhost:3000

### Loading Demo Data

Click the "Load Demo" button on the main dashboard to populate test data with sample pollution reports and hotspots.

## API Endpoints

### GET `/api/hotspots`
Fetch all active pollution hotspots
```json
Response: {
  "hotspots": [
    {
      "id": "uuid",
      "centerLatitude": "40.7128",
      "centerLongitude": "-74.0060",
      "severityLevel": "critical",
      "reportCount": 4,
      "avgConfidenceScore": "0.87"
    }
  ]
}
```

### GET/POST `/api/alerts`
Stream real-time alerts to municipal dashboard (Server-Sent Events)

### GET `/api/seed`
Populate database with demo pollution data

## User Flows

### Citizen Workflow
1. Click "Report Pollution" button
2. Allow location access (or enter manually)
3. Take/upload photo of pollution
4. Fill form: pollution type, severity estimate, description
5. Submit report
6. View report status and community verification score
7. Watch as system clusters it into hotspots

### Municipal Workflow
1. View main dashboard with active hotspots
2. Filter by severity (critical/high/moderate)
3. Click hotspots to see contributing reports
4. Review 24-hour predictions
5. Deploy resources (log arrival, status, completion)
6. Acknowledge alerts as resolved

## Hotspot Detection Algorithm

1. **Spatial Clustering**: Group reports within 500-2000m radius using geohashing
2. **Confidence Weighting**: Weight each report by hybrid confidence score
3. **Severity Mapping**: Calculate zone severity from weighted average
4. **Temporal Correlation**: Match against recent sensor readings (±2 hours)
5. **Satellite Verification**: Cross-reference with Sentinel-5P plume data
6. **Status Assignment**: Mark as critical/high/moderate/low based on thresholds

## Predictive Forecasting

### Rules-Based Triggers
- Alert if AQI increases >50% in 2 hours
- Alert if 5+ new reports in same zone within 1 hour
- Alert if sensor readings exceed warning threshold

### Time-Series Forecasting
- Exponential smoothing (α=0.3) for trend extraction
- 24-hour predictions using historical patterns
- Confidence intervals based on recent volatility

## Security Features

- Better Auth session management with 7-day expiry
- Row-level security via userId scoping on all queries
- Input validation and sanitization on all forms
- CSRF protection (disabled in dev for v0 compatibility)
- Encrypted file storage in Vercel Blob
- Cross-site cookie handling for preview environments

## Performance Optimizations

- Database indices on userId, location, geohash, status
- Spatial clustering reduces query load
- Leaflet.js clustering for map performance
- Image optimization for uploaded photos
- SSE for real-time updates without polling
- Next.js caching and revalidation

## Deployment

### To Vercel

1. Push code to GitHub
2. Connect repository in Vercel dashboard
3. Set environment variables
4. Deploy main branch
5. Run database migrations

### Production Checklist

- [ ] BETTER_AUTH_SECRET set in production env
- [ ] DATABASE_URL points to production Neon instance
- [ ] Vercel Blob storage configured
- [ ] CSRF protection enabled (remove dev override)
- [ ] SSL certificates valid
- [ ] Rate limiting configured for public endpoints
- [ ] Backup strategy for PostgreSQL database
- [ ] Monitoring and error tracking enabled

## File Structure

```
app/
├── page.tsx                 # Main dashboard
├── citizen/page.tsx         # Citizen reporting
├── dashboard/page.tsx       # Municipal dashboard
├── api/
│   ├── auth/[...all]/       # Better Auth handler
│   ├── hotspots/route.ts    # Hotspot API
│   ├── alerts/route.ts      # Alert streaming
│   └── seed/route.ts        # Demo data seeding
└── actions/
    ├── reports.ts           # Report submission
    ├── ai-analysis.ts       # Image analysis
    ├── hotspot-detection.ts # Clustering
    ├── sensor-data.ts       # API integration
    ├── forecasting.ts       # Predictions
    └── seed-data.ts         # Demo data

components/
├── hotspot-map.tsx          # Interactive map
├── report-form.tsx          # Citizen form
├── seed-button.tsx          # Demo loader
└── auth-form.tsx            # Login UI

lib/
├── auth.ts                  # Better Auth config
├── auth-client.ts           # Client-side auth
├── guest.ts                 # Guest sessions
└── db/
    ├── index.ts             # Drizzle client
    └── schema.ts            # Database schema
```

## Configuration

### Environment Variables

```bash
# Database
DATABASE_URL=postgresql://user:pass@host/db

# Authentication
BETTER_AUTH_SECRET=<random 32+ char string>
BETTER_AUTH_URL=https://example.com  # Optional, auto-detected

# Storage
BLOB_READ_WRITE_TOKEN=<vercel blob token>

# AI Gateway
AI_GATEWAY_API_KEY=<optional, for non-Vercel models>

# Detection Tuning
HOTSPOT_RADIUS_MIN=300        # meters
HOTSPOT_RADIUS_MAX=2000       # meters
CONFIDENCE_THRESHOLD=0.6      # 0-1
AQI_WARNING=200               # AQI level
AQI_CRITICAL=300              # AQI level
```

## Testing

### Manual Testing
1. Create pollution report with photo
2. Verify AI confidence score appears
3. Vote community verification
4. Check hotspot clustering
5. View predictions
6. Deploy resource and verify tracking

### Automated Testing
```bash
pnpm test
```

## Troubleshooting

### No Hotspots Showing
- Click "Load Demo" button to seed test data
- Check database connection: `pnpm exec drizzle-kit studio`
- Verify pollution_reports table has entries

### Auth Errors
- Confirm BETTER_AUTH_SECRET is set
- Check trusted origins in lib/auth.ts
- Clear browser cookies and try again

### Map Not Loading
- Verify Leaflet CSS is imported
- Check browser console for errors
- Ensure coordinates are valid (lat: -90 to 90, lon: -180 to 180)

### AI Analysis Failing
- Verify Vercel AI Gateway access
- Check Claude model is available
- Test with simpler image first

## Contributing

1. Create feature branch from main
2. Follow existing code patterns
3. Add TypeScript types
4. Test thoroughly
5. Create pull request

## License

MIT

## Support

For issues or questions:
1. Check DEPLOYMENT.md for setup help
2. Review DEMO_DATA_SETUP.md for data loading
3. See GUEST_LOGIN.md for authentication
4. Consult ARCHITECTURE.md for system design
