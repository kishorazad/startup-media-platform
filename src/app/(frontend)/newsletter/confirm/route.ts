import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import configPromise from '@payload-config'
import { getPayload } from 'payload'

export async function GET(request: Request) {
  const requestURL = new URL(request.url)
  const token = requestURL.searchParams.get('token')
  const siteURL = process.env.NEXT_PUBLIC_SERVER_URL || requestURL.origin

  if (!token || token.length > 256) {
    return NextResponse.redirect(new URL('/newsletter/confirmed?status=invalid', siteURL))
  }

  try {
    const payload = await getPayload({ config: configPromise })
    const tokenHash = createHash('sha256').update(token).digest('hex')

    const result = await payload.find({
      collection: 'subscribers',
      depth: 0,
      limit: 1,
      overrideAccess: true,
      where: { confirmationTokenHash: { equals: tokenHash } },
    })

    const subscriber = result.docs[0]
    const expiresAt = subscriber?.confirmationExpiresAt
      ? new Date(subscriber.confirmationExpiresAt).getTime()
      : 0

    if (!subscriber || subscriber.status !== 'pending' || !expiresAt || expiresAt < Date.now()) {
      return NextResponse.redirect(new URL('/newsletter/confirmed?status=invalid', siteURL))
    }

    await payload.update({
      collection: 'subscribers',
      id: subscriber.id,
      data: {
        status: 'confirmed',
        confirmedAt: new Date().toISOString(),
        confirmationTokenHash: null,
        confirmationExpiresAt: null,
      },
      depth: 0,
      overrideAccess: true,
      context: { skipSubscriberConfirmation: true },
    })

    return NextResponse.redirect(new URL('/newsletter/confirmed?status=success', siteURL))
  } catch (error) {
    console.error('Newsletter confirmation failed:', error)
    return NextResponse.redirect(new URL('/newsletter/confirmed?status=error', siteURL))
  }
}
