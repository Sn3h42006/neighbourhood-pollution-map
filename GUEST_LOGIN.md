# Guest Login Feature

## Overview

AirGuard now supports both authenticated and guest-mode access, allowing users to explore the platform without creating an account.

## What Changed

### 1. **Authentication Origin Fix**
- Added localhost URLs to `trustedOrigins` in `lib/auth.ts` to fix "invalid origin" errors
- Now works seamlessly in development, preview, and production environments

### 2. **Guest Session System**
- New `lib/guest.ts` utilities for managing guest sessions
- Guest sessions stored in HTTP-only cookies with 7-day expiry
- Guest IDs generated as `guest_${timestamp}_${random}`

### 3. **Updated Auth Form**
- Added "Guest User" button below the divider line
- Allows immediate access to the platform without signup/signin
- Clear distinction between authenticated and guest modes

### 4. **Multi-Page Guest Support**
All three main pages now support guest mode:
- **Main Dashboard** (`/`) - View hotspots and report status
- **Citizen Reporting** (`/citizen`) - Submit pollution reports
- **Municipal Dashboard** (`/dashboard`) - Monitor alerts and resources

### 5. **Guest Mode Indicators**
Each page displays:
- User name or "Guest User"
- "Guest Mode" badge under the name
- Info banner on citizen page (for authenticated users, links to sign up)
- "Sign In" button instead of "Sign Out" for guest users

## User Experience

### For Guest Users:
1. Click "Guest User" button on sign-in/sign-up pages
2. Immediate access to view hotspots and report pollution
3. Can browse dashboards and submit reports
4. Session persists for 7 days
5. Click "Sign In" to create account and save reports

### For Authenticated Users:
- Full functionality unchanged
- Reports saved to their account
- Can view report history and verification status
- Access to all features

## Technical Details

### Guest Session Flow:
```
Sign-In Page → Click "Guest User" → createGuestSession() → 
Set Cookie (airguard_guest_session) → Redirect to / → Guest Mode Active
```

### Session Validation:
- `getGuestSession()` - Retrieves current guest session
- `isGuestUser()` - Checks if user is guest
- `clearGuestSession()` - Logs out guest
- Checked in server components before auth check

### Cookie Settings:
- Name: `airguard_guest_session`
- Max Age: 604,800 seconds (7 days)
- HTTP Only: false (accessible to client)
- SameSite: none
- Secure: true
- Path: /

## Limitations for Guests

- Reports are not persisted to account (stored in DB but not linked)
- Cannot view report history or verification status
- No access to account settings
- Session expires after 7 days

## Upgrading from Guest to Authenticated

1. Click "Sign In" button in header
2. Create account or sign in with existing email
3. Previous guest reports remain in database (unverified)
4. Future reports linked to authenticated user

## Files Modified

- `lib/auth.ts` - Added localhost origins
- `lib/guest.ts` - New guest session utilities
- `components/auth-form.tsx` - Added guest login button
- `app/page.tsx` - Added guest session support
- `app/citizen/page.tsx` - Added guest session support
- `app/dashboard/page.tsx` - Added guest session support

## Testing Guest Login

1. Start dev server: `pnpm dev`
2. Navigate to `http://localhost:3000/sign-in`
3. Click "Guest User" button
4. Should redirect to main dashboard in guest mode
5. Test reporting and viewing hotspots
6. Verify guest badge displays in header

## Troubleshooting

### "Invalid Origin" Error:
- Verify `trustedOrigins` includes current URL
- Check browser console for specific origin URL
- Add missing origin to `lib/auth.ts`

### Guest Session Not Persisting:
- Check browser cookies for `airguard_guest_session`
- Verify cookie settings in browser console
- Clear cookies and try again

### Guest Can't Submit Reports:
- Guest reports are stored but may need to refresh
- Sign in to view and verify guest reports
- Check database for `pollution_reports` with guest userId
