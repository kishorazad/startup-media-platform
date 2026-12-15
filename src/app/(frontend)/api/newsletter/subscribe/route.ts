import { NextResponse } from 'next/server'
import configPromise from '@payload-config'
import { getPayload } from 'payload'

export async function POST(request: Request) {
  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json(
      { message: 'Newsletter email is not configured yet. Please try again later.' },
      { status: 503 },
    )
  }

  let body: { email?: unknown; name?: unknown; consentGiven?: unknown; website?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ message: 'Invalid request.' }, { status: 400 })
  }

  // Honeypot: return a generic success response to bots without storing anything.
  if (typeof body.website === 'string' && body.website.trim()) {
    return NextResponse.json({ message: 'Please check your inbox for a confirmation email.' })
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 100) : ''

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return NextResponse.json({ message: 'Please enter a valid email address.' }, { status: 400 })
  }

  if (body.consentGiven !== true) {
    return NextResponse.json({ message: 'Please confirm that you want to receive the newsletter.' }, { status: 400 })
  }

  try {
    const payload = await getPayload({ config: configPromise })
    const existing = await payload.find({
      collection: 'subscribers',
      depth: 0,
      limit: 1,
      overrideAccess: true,
      where: { email: { equals: email } },
    })

    const now = new Date().toISOString()
    const subscriber = existing.docs[0]

    if (subscriber?.status === 'confirmed') {
      return NextResponse.json({ message: 'This email is already subscribed. Thank you!' })
    }

    if (subscriber) {
      await payload.update({
        collection: 'subscribers',
        id: subscriber.id,
        data: {
          name: name || subscriber.name || undefined,
          status: 'pending',
          source: 'website',
          consentGiven: true,
          consentAt: now,
          subscribedAt: now,
          confirmedAt: null,
        },
        depth: 0,
        overrideAccess: true,
      })
    } else {
      await payload.create({
        collection: 'subscribers',
        data: {
          email,
          name: name || undefined,
          status: 'pending',
          source: 'website',
          consentGiven: true,
          consentAt: now,
          subscribedAt: now,
        },
        depth: 0,
        overrideAccess: true,
      })
    }

    return NextResponse.json({
      message: 'Thanks for subscribing. Please check your inbox and confirm your email address.',
    })
  } catch (error) {
    console.error('Newsletter subscription failed:', error)
    return NextResponse.json(
      { message: 'We could not save your subscription. Please try again later.' },
      { status: 500 },
    )
  }
}
