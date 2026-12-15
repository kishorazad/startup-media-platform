import configPromise from '@payload-config'
import { neon } from '@neondatabase/serverless'
import { getPayload } from 'payload'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function authenticatedUser(request: Request) {
  const payload = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers: request.headers })
  return { payload, user }
}

export async function GET(request: Request) {
  if (!process.env.POSTGRES_URL) return NextResponse.json({ error: 'Preferences are not configured.' }, { status: 503 })
  try {
    const { user } = await authenticatedUser(request)
    if (!user) return NextResponse.json({ error: 'Sign in to manage your topics.' }, { status: 401 })
    const sql = neon(process.env.POSTGRES_URL)
    const rows = await sql`SELECT topic_slugs FROM public.community_topic_preferences WHERE user_id = ${Number(user.id)} LIMIT 1`
    const topics = Array.isArray(rows[0]?.topic_slugs) ? rows[0].topic_slugs : []
    return NextResponse.json({ topics }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('Topic preferences read failed:', error)
    return NextResponse.json({ error: 'Could not load topic preferences.' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  if (!process.env.POSTGRES_URL) return NextResponse.json({ error: 'Preferences are not configured.' }, { status: 503 })
  try {
    const { payload, user } = await authenticatedUser(request)
    if (!user) return NextResponse.json({ error: 'Sign in to manage your topics.' }, { status: 401 })
    let body: { topics?: unknown }
    try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }) }
    if (!Array.isArray(body.topics) || body.topics.length > 30 || body.topics.some((item) => typeof item !== 'string')) {
      return NextResponse.json({ error: 'Choose up to 30 topics.' }, { status: 400 })
    }
    const requested = [...new Set(body.topics.map((item) => String(item).trim()).filter((item) => /^[a-z0-9-]{2,80}$/.test(item)))]
    const available = await payload.find({
      collection: 'categories',
      depth: 0,
      limit: 30,
      overrideAccess: false,
      where: { slug: { in: requested } },
    })
    const validTopics = available.docs.map((item) => item.slug)
    const sql = neon(process.env.POSTGRES_URL)
    const json = JSON.stringify(validTopics)
    await sql`
      INSERT INTO public.community_topic_preferences (user_id, topic_slugs, updated_at)
      VALUES (${Number(user.id)}, ${json}::jsonb, now())
      ON CONFLICT (user_id) DO UPDATE SET topic_slugs = EXCLUDED.topic_slugs, updated_at = now()
    `
    await sql`
      UPDATE public.push_subscriptions
      SET topic_slugs = ${json}::jsonb, updated_at = now()
      WHERE user_id = ${Number(user.id)}
    `
    return NextResponse.json({ topics: validTopics, saved: true })
  } catch (error) {
    console.error('Topic preferences update failed:', error)
    return NextResponse.json({ error: 'Could not save topic preferences.' }, { status: 500 })
  }
}
