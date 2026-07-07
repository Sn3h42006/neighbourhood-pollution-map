# Real-Time Hotspot Location Display

## Overview

The AirGuard system displays real-time pollution hotspots on an interactive Leaflet map with automatic demo data seeding for immediate visualization.

## How It Works

### 1. Auto-Seeding (On First Load)

When users visit the main dashboard (`/`), the system:
- Queries the database for active hotspots
- If NO hotspots exist, automatically calls `seedTestData()`
- Creates 4 test pollution reports and 1 hotspot cluster
- Re-fetches hotspots and displays them

This ensures first-time users see demo data immediately without clicking a button.

### 2. Map Display Components

#### Main Dashboard (`/`)
- **Location**: `app/page.tsx`
- **Component**: `<HotspotMap hotspots={hotspots} />`
- **Display**: Live Pollution Hotspots section with interactive map
- **Map Center**: Times Square area (40.7128°N, -74.0060°W)
- **Zoom Level**: 13 (neighborhood view)

#### Map Features
- **Hotspot Circles**: Color-coded by severity with 20% opacity fill
- **Hotspot Markers**: Pin icons colored by severity
- **Popups**: Click any hotspot to see details
- **Styling**: OpenStreetMap tile layer

### 3. Severity Color Coding

| Severity | Color | Radius |
|----------|-------|--------|
| Critical | Red (#dc2626) | 500m |
| High | Orange (#ea580c) | 400m |
| Moderate | Amber (#f59e0b) | 300m |
| Low | Yellow (#eab308) | 200m |
| Minimal | Green (#22c55e) | 150m |

### 4. Test Data Structure

When seeded, demo data includes:

**4 Pollution Reports**:
- Location: Times Square area (clustered)
- Types: smoke, dust, haze, emissions
- Severity: 5-8 out of 10
- Confidence: 70-85%
- Status: verified

**1 Hotspot Cluster**:
- Center: 40.7130°N, -74.0080°W (Downtown Manhattan)
- Radius: 500 meters
- Severity: HIGH
- Report Count: 4
- Avg AQI: 285 (Unhealthy)
- Confidence: 70%

### 5. Map Interaction

Users can:
- **Zoom**: Mouse wheel or +/- buttons
- **Pan**: Click and drag
- **Click Hotspots**: View details in popup
- **View Circles**: Hover to see pollution zone coverage

### 6. Real-Time Updates

The map updates automatically when:
- New pollution reports are submitted (via Citizen App)
- Manual data refresh occurs
- Page reload triggers fresh data fetch

### 7. Database Query

```typescript
// Query active hotspots
const hotspots = await db
  .select()
  .from(airQualityHotspots)
  .where(eq(airQualityHotspots.status, 'active'))
```

Only hotspots with `status = 'active'` are displayed.

## Troubleshooting

### No Hotspots Showing?

1. **Check Database**: The system auto-seeds on first load
2. **Manual Seed**: Click "Load Demo" button in header
3. **Verify API**: Open `/api/seed` in browser to trigger seed
4. **Browser Console**: Check for errors with `console.log("[v0]")`

### Map Not Loading?

1. **Check Network**: OpenStreetMap tiles must be reachable
2. **Clear Cache**: Browser may cache old data
3. **Check Console**: Look for Leaflet.js errors

### Hotspots Clustered?

This is intentional - the clustering engine groups nearby reports (within geohash precision) to show pollution zones, not individual reports.

## Files Involved

- `components/hotspot-map.tsx` - Map component with Leaflet
- `app/page.tsx` - Main dashboard with auto-seeding
- `app/actions/seed-data.ts` - Test data generation
- `lib/db/schema.ts` - Database schema definitions
- `COMPLETE_GUIDE.md` - Full system documentation

## Next Steps

After seeing demo data:

1. **Report Pollution**: Navigate to `/citizen` to submit reports
2. **View Reports**: Check "Active Hotspots" list below map
3. **Track Stats**: Monitor statistics cards for severity/confidence
4. **Deploy**: When ready, integrate with real sensor APIs

