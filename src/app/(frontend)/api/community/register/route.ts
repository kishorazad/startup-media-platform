import configPromise from '@payload-config'
import { checkCommunityRateLimit, getRequestActor } from '@/utilities/communityRateLimit'
import { getPayload } from 'payload'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 })
  }

  if (!process.env.POSTGRES_URL || !process.env.PAYLOAD_SECRET) {
    return NextResponse.json({ error: 'Community registration is not configured.' }, { status: 503 })
  }

  let body: { name?: unknown; email?: unknown; password?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : ''
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''

  if (name.length < 2 || name.length > 80) {
    return NextResponse.json({ error: 'Name must be between 2 and 80 characters.' }, { status: 400 })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
  }
  if (password.length < 12 || password.length > 128) {
    return NextResponse.json({ error: 'Use a password between 12 and 128 characters.' }, { status: 400 })
  }

  try {
    const allowed = await checkCommunityRateLimit(getRequestActor(request), 'register', 5, 3600)
    if (!allowed) return NextResponse.json({ error: 'Too many sign-up attempts. Try again later.' }, { status: 429 })

    const payload = await getPayload({ config: configPromise })
    const existing = await payload.find({
      collection: 'users',
      depth: 0,
      limit: 1,
      overrideAccess: true,
      where: { email: { equals: email } },
    })
    if (existing.totalDocs > 0) {
      return NextResponse.json({ error: 'An account already exists for this email. Please sign in.' }, { status: 409 })
    }

    await payload.create({
      collection: 'users',
      depth: 0,
      overrideAccess: true,
      data: { name, email, password, role: 'reader' },
    })
    return NextResponse.json({ success: true, message: 'Account created. Sign in to join the discussion.' }, { status: 201 })
  } catch (error) {
    console.error('Community registration failed:', error)
    return NextResponse.json({ error: 'Could not create your account.' }, { status: 500 })
  }
}
