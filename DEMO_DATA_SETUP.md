# Demo Data Setup Guide

## Why No Hotspots Are Detected Initially

The system starts with an empty database. Hotspots are only created when:

1. **Pollution reports are submitted** via the citizen app
2. **Hotspot detection runs** to cluster nearby reports
3. **Severity is calculated** based on report confidence scores

## Quick Start: Load Demo Data

The easiest way to see the system in action is to load demo data:

### Option 1: Click "Load Demo" Button (Recommended)
- A "Load Demo" button appears in the header of the main dashboard
- Click it to automatically populate:
  - 4 test pollution reports at strategic downtown locations
  - 1 hotspot zone (status: 'active', severity: 'high')
  - Mock sensor readings and AQI data

### Option 2: API Endpoint
```bash
# POST request to seed data
curl -X POST http://localhost:3000/api/seed

# GET request also works for testing
curl http://localhost:3000/api/seed
```

## What the Demo Data Includes

**Test Pollution Reports:**
- Location: Downtown area (40.7128°N, 74.0060°W)
- Report types: smoke, dust, haze, emissions
- Confidence scores: 70-85%
- Status: verified

**Active Hotspot:**
- Center: 40.7130°N, 74.0080°W (Times Square area)
- Radius: 500 meters
- Severity: HIGH
- Report count: 4
- Average AQI: 285 (Unhealthy)
- Confidence: 70%

## After Loading Demo Data

Once demo data is loaded:

1. **Main Dashboard** (`/`) will show:
   - "Active Hotspots: 1"
   - "Critical Zones: 0"
   - "High Priority: 1"
   - Map with pollution markers
   - Hotspot details list

2. **Municipal Dashboard** (`/dashboard`) will show:
   - Real-time alerts for the hotspot
   - Resource deployment options
   - 24-hour forecast predictions

3. **Citizen App** (`/citizen`) allows:
   - Submitting new pollution reports
   - Uploading pollution photos
   - Viewing community verification status

## How Hotspot Detection Works

1. **Reports are submitted** with location, pollution type, and severity
2. **AI analysis** extracts pollution details from uploaded photos (confidence: 40% weight)
3. **Community verification** through upvotes/downvotes (confidence: 30% weight)
4. **Sensor correlation** matches to nearby air quality sensors (confidence: 20% weight)
5. **Clustering algorithm** groups nearby reports into spatial hotspots (using geohashing)
6. **Severity calculation** determines alert priority (critical/high/moderate/low/minimal)
7. **Alerts generated** for municipal teams (if severity >= high)

## Manual Report Submission

Instead of demo data, you can manually create hotspots:

1. Go to `/citizen` (Citizen Reporting)
2. Click "Report Pollution Event"
3. Fill in:
   - Location (click map or enter coordinates)
   - Pollution type (smoke, dust, haze, emissions, other)
   - Description
   - Severity estimate (1-10)
   - Upload a photo (optional)
4. Click "Submit Report"

Once you submit 5+ reports in the same area with high confidence scores, a hotspot will automatically be detected.

## Database Structure

**Pollution Reports Table:**
- Stores citizen submissions with photos and metadata
- Includes AI analysis confidence scores
- Tracks community verification votes

**Air Quality Hotspots Table:**
- Clusters of nearby pollution reports
- Geohashing for efficient spatial queries
- Severity levels and alert status

**Alerts Table:**
- Generated when hotspots reach critical/high severity
- Municipal teams acknowledge and deploy resources
- Tracks response time and resolution

## Troubleshooting

**Demo button doesn't appear:**
- Ensure you're on the main dashboard (`/`)
- Check browser console for errors

**Demo data doesn't load:**
- Verify database is connected (check `.env.local`)
- Ensure `DATABASE_URL` environment variable is set
- Check server logs for SQL errors

**Hotspots still not showing:**
- Refresh page after loading demo data
- Check that status filter is set to 'active' (not 'inactive')
- Verify data in database: `SELECT COUNT(*) FROM air_quality_hotspots WHERE status='active'`

## Development Notes

- Demo data is idempotent: clicking "Load Demo" multiple times won't duplicate data
- Test user ID: `test-user-1` through `test-user-4`
- Demo hotspot uses geohash `dr5regs` (Times Square area)
- Sensor readings are stored but not yet used in the live dashboard (future feature)
