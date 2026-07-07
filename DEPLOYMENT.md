# AirGuard Deployment Guide

Complete instructions for deploying the neighborhood air quality monitoring system to production.

## Pre-Deployment Checklist

### Environment Variables

Ensure all required environment variables are set in your Vercel project:

```env
# Database
DATABASE_URL=postgresql://...

# Authentication
BETTER_AUTH_SECRET=<generate: openssl rand -base64 32>
BETTER_AUTH_URL=https://your-domain.com  # Optional, auto-detected

# File Storage
BLOB_READ_WRITE_TOKEN=vercel_blob_...

# AI & Integrations
# (Optional - uses defaults if not set)
OPENWEATHER_API_KEY=<your_key>
WAQI_API_KEY=<your_key>

# Deployment
VERCEL_PROJECT_PRODUCTION_URL=your-domain.com
```

### Database Migration

1. **Create tables via Neon MCP** - Already done during setup
2. **Verify schema** - Check all tables created successfully
3. **Add sample data** (optional for testing):

```sql
-- Create a test user (use proper password hashing in production)
INSERT INTO "user" (id, email, name, "emailVerified", "createdAt", "updatedAt")
VALUES ('test-user-1', 'test@example.com', 'Test User', true, NOW(), NOW());

-- Create a test role
INSERT INTO "user_roles" (id, user_id, role)
VALUES ('role-1', 'test-user-1', 'municipal_admin');
```

## Production Build

### Local Testing

```bash
# 1. Build the project
pnpm run build

# 2. Check for errors
pnpm exec tsc --noEmit

# 3. Start production server
pnpm run start

# 4. Test key routes
# - http://localhost:3000/sign-in
# - http://localhost:3000/citizen
# - http://localhost:3000/dashboard
```

### Deploy to Vercel

```bash
# 1. Connect GitHub repository
# - Go to https://vercel.com/new
# - Select GitHub repository
# - Configure project settings

# 2. Set environment variables in Vercel dashboard
# - Project Settings → Environment Variables
# - Add all variables from .env.production

# 3. Deploy
vercel deploy --prod

# 4. Monitor logs
vercel logs <deployment-url>
```

## Post-Deployment Verification

### Health Checks

```bash
# Test API endpoints
curl https://your-domain.com/api/hotspots
curl https://your-domain.com/api/alerts

# Test authentication flow
# 1. Visit https://your-domain.com/sign-up
# 2. Create account
# 3. Verify email (if configured)
# 4. Login and check dashboard
```

### Performance Monitoring

Enable Vercel Analytics:
1. Go to Project Settings → Analytics
2. Enable Web Vitals
3. Set up Custom Metrics (optional)

Monitor key metrics:
- First Contentful Paint (FCP)
- Largest Contentful Paint (LCP)
- Cumulative Layout Shift (CLS)
- First Input Delay (FID)

### Database Connection

Verify database connectivity:
```bash
# Check connection string
echo $DATABASE_URL

# Test connection (from Neon console)
SELECT COUNT(*) FROM "user";
SELECT COUNT(*) FROM "pollution_reports";
SELECT COUNT(*) FROM "alerts";
```

## Running Background Jobs

### Hotspot Detection (Batch)

Currently runs on-demand. For production, consider:

1. **Cron Jobs** (Vercel Functions):
   ```typescript
   // app/api/cron/detect-hotspots.ts
   export async function GET(request: Request) {
     const authHeader = request.headers.get('authorization')
     if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
       return new Response('Unauthorized', { status: 401 })
     }
     
     const result = await detectAndCreateHotspots()
     return Response.json(result)
   }
   ```

2. **Configure Cron** in `vercel.json`:
   ```json
   {
     "crons": [
       {
         "path": "/api/cron/detect-hotspots",
         "schedule": "0 * * * *"
       }
     ]
   }
   ```

### Forecasting (Every Hour)

```typescript
// app/api/cron/generate-forecasts.ts
import { db } from '@/lib/db'
import { airQualityHotspots } from '@/lib/db/schema'
import { generateHotspotForecast } from '@/app/actions/forecasting'

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const hotspots = await db.select().from(airQualityHotspots)
  
  const results = await Promise.all(
    hotspots.map(h => generateHotspotForecast(h.id))
  )
  
  return Response.json({ generated: results.length })
}
```

## Scaling Considerations

### Database Optimization

1. **Add Indexes** (already included):
   - On `pollution_reports(userId)`
   - On `pollution_reports(latitude, longitude)`
   - On `sensor_readings(latitude, longitude, recorded_at)`
   - On `alerts(hotspot_id, status)`

2. **Query Optimization**:
   - Use `LIMIT` for large result sets
   - Cache frequent queries
   - Consider read replicas for analytics

### API Rate Limiting

Add rate limiting for public endpoints:

```typescript
// middleware.ts
import { rateLimit } from '@/lib/rate-limit'

export function middleware(request: NextRequest) {
  const ip = request.ip || 'unknown'
  
  if (request.nextUrl.pathname.startsWith('/api/')) {
    const limit = rateLimit.check(ip)
    if (!limit.success) {
      return new Response('Too Many Requests', { status: 429 })
    }
  }
  
  return NextResponse.next()
}
```

### CDN & Caching

Configure Vercel's Edge Network:
1. Enable ISR (Incremental Static Regeneration) for maps
2. Cache hotspot data for 5 minutes
3. Cache predictions for 1 hour
4. Invalidate on alert generation

## Security in Production

### SSL/HTTPS
- Automatically configured by Vercel
- Enforce HTTPS redirect

### CORS Configuration
```typescript
// lib/cors.ts
const allowedOrigins = [
  'https://your-domain.com',
  'https://dashboard.your-domain.com'
]

export function setCorsHeaders(response: Response, origin: string) {
  if (allowedOrigins.includes(origin)) {
    response.headers.set('Access-Control-Allow-Origin', origin)
  }
  return response
}
```

### API Key Rotation
- Rotate `CRON_SECRET` monthly
- Rotate `BLOB_READ_WRITE_TOKEN` every 6 months
- Use Vercel's secret management

### Session Security
- Set secure cookie flags (handled by Better Auth)
- Implement CSRF protection
- Rate limit login attempts

## Monitoring & Logging

### Error Tracking

Set up error monitoring with Sentry:
```bash
pnpm add @sentry/nextjs
```

```typescript
// sentry.client.config.ts
import * as Sentry from "@sentry/nextjs"

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.VERCEL_ENV,
  tracesSampleRate: 0.1,
})
```

### Application Logs

Monitor via Vercel dashboard:
- Function Logs: Real-time execution logs
- Build Logs: Deployment and build information
- Runtime Logs: Application errors and warnings

Check specific logs:
```bash
vercel logs https://your-domain.com --tail
```

## Rollback Strategy

### If Something Breaks

1. **Immediate Rollback**:
   ```bash
   vercel rollback
   ```

2. **Quick Fix Deploy**:
   - Fix code locally
   - `git commit` and `git push`
   - Vercel automatically redeploys

3. **Emergency Hotfix**:
   - Use Vercel's "Redeploy" button
   - Select previous deployment
   - Manually redeploy if needed

## Maintenance Windows

### Regular Tasks

**Weekly:**
- Check error logs
- Monitor API performance
- Review active alerts

**Monthly:**
- Database backups (automatic via Neon)
- Performance analysis
- Security updates

**Quarterly:**
- Load testing
- Disaster recovery drill
- Security audit

## Support & Monitoring

### Key Contacts
- Neon Support: https://neon.tech/docs/introduction
- Vercel Support: https://vercel.com/support
- Blob Storage Support: https://vercel.com/docs/storage/vercel-blob/api-reference

### Useful Links
- Deployment: https://vercel.com/dashboard
- Database: https://neon.tech/app
- Monitoring: https://vercel.com/docs/analytics
- Documentation: See README.md

## Troubleshooting

### Common Issues

**502 Bad Gateway**
- Check database connection
- Review error logs
- Verify environment variables

**Slow API Responses**
- Check database query performance
- Review hotspot clustering logic
- Monitor AI analysis latency

**Failed Deployments**
- Check build logs
- Verify all dependencies installed
- Ensure TypeScript compiles

## Success Checklist

- [ ] All environment variables configured
- [ ] Database tables created and verified
- [ ] Build completes without errors
- [ ] Authentication flow tested
- [ ] Citizen report submission works
- [ ] AI analysis processes images
- [ ] Hotspot detection triggers
- [ ] Municipal dashboard loads
- [ ] Real-time alerts display
- [ ] Forecasting generates predictions
- [ ] Performance meets targets
- [ ] Security headers present
- [ ] Error logging configured
- [ ] Monitoring enabled
- [ ] Backup strategy verified

Deploy with confidence!
