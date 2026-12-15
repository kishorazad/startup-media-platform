import configPromise from '@payload-config'
import { neon } from '@neondatabase/serverless'
import { getPayload } from 'payload'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  if (!process.env.POSTGRES_URL) return NextResponse.json({ error: 'Push storage is not configured.' }, { status: 503 })
  try {
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers: request.headers })
    if (!user) return NextResponse.json({ error: 'Sign in before enabling notifications.' }, { status: 401 })

    let body: { token?: unknown; platform?: unknown }
    try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }) }
    const token = typeof body.token === 'string' ? body.token.trim() : ''
    const platform = body.platform === 'android' ? 'android' : body.platform === 'web' ? 'web' : ''
    if (!token || token.length < 40 || token.length > 4096 || !platform) {
      return NextResponse.json({ error: 'A valid device token and platform are required.' }, { status: 400 })
    }

    const sql = neon(process.env.POSTGRES_URL)
    const preferences = await sql`SELECT topic_slugs FROM public.community_topic_preferences WHERE user_id = ${Number(user.id)} LIMIT 1`
    const topics = Array.isArray(preferences[0]?.topic_slugs) && preferences[0].topic_slugs.length
      ? preferences[0].topic_slugs
      : ['all']
    const json = JSON.stringify(topics)
    await sql`
      INSERT INTO public.push_subscriptions (user_id, token, platform, topic_slugs, updated_at)
      VALUES (${Number(user.id)}, ${token}, ${platform}, ${json}::jsonb, now())
      ON CONFLICT (token) DO UPDATE SET
        user_id = EXCLUDED.user_id,
        platform = EXCLUDED.platform,
        topic_slugs = EXCLUDED.topic_slugs,
        updated_at = now()
    `
    return NextResponse.json({ registered: true, platform, topics })
  } catch (error) {
    console.error('Push token registration failed:', error)
    return NextResponse.json({ error: 'Could not register this device.' }, { status: 500 })
  }
}
