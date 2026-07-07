'use server'

import { cookies } from 'next/headers'

const GUEST_SESSION_COOKIE = 'airguard_guest_session'
const GUEST_SESSION_EXPIRY = 7 * 24 * 60 * 60 * 1000 // 7 days

export async function createGuestSession() {
  const cookieStore = await cookies()
  const guestId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  // Set guest session cookie
  cookieStore.set({
    name: GUEST_SESSION_COOKIE,
    value: guestId,
    maxAge: GUEST_SESSION_EXPIRY / 1000,
    httpOnly: false,
    sameSite: 'none',
    secure: true,
    path: '/',
  })
  
  return guestId
}

export async function getGuestSession() {
  const cookieStore = await cookies()
  return cookieStore.get(GUEST_SESSION_COOKIE)?.value
}

export async function isGuestUser() {
  const guestSession = await getGuestSession()
  return !!guestSession
}

export async function clearGuestSession() {
  const cookieStore = await cookies()
  cookieStore.delete(GUEST_SESSION_COOKIE)
}
