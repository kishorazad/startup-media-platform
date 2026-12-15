import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '',
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '',
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '',
  }
  const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || ''
  const configured = Object.values(firebaseConfig).every(Boolean) && Boolean(vapidKey)
  return NextResponse.json({ configured, firebaseConfig: configured ? firebaseConfig : null, vapidKey: configured ? vapidKey : null }, {
    headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' },
  })
}
