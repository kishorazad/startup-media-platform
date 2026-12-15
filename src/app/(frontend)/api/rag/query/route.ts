import { timingSafeEqual } from 'node:crypto'
import { neon } from '@neondatabase/serverless'
import { NextResponse } from 'next/server'

function authorised(request: Request): boolean {
  const expected = process.env.RAG_API_KEY
  const received = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!expected || !received) return false
  const a = Buffer.from(expected)
  const b = Buffer.from(received)
  return a.length === b.length && timingSafeEqual(a, b)
}

async function embedQuery(query: string): Promise<number[]> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OPENAI_API_KEY is not configured.')
  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'text-embedding-3-small', input: query, encoding_format: 'float' }),
    signal: AbortSignal.timeout(20000),
  })
  const body = (await response.json()) as {
    data?: Array<{ embedding: number[] }>
    error?: { message?: string }
  }
  if (!response.ok || !body.data?.[0]?.embedding) {
    throw new Error(body.error?.message || `Embedding request failed (${response.status}).`)
  }
  return body.data[0].embedding
}

export async function POST(request: Request) {
  if (!authorised(request)) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  if (!process.env.POSTGRES_URL || !process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: 'RAG database or embedding configuration is missing.' }, { status: 503 })
  }
  let body: { query?: unknown; locale?: unknown; limit?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 })
  }
  const query = typeof body.query === 'string' ? body.query.trim() : ''
  const locale = body.locale === 'hi' ? 'hi' : 'en'
  const limit = typeof body.limit === 'number' ? Math.max(1, Math.min(10, Math.floor(body.limit))) : 5
  if (query.length < 3 || query.length > 1200) {
    return NextResponse.json({ error: 'Query must contain between 3 and 1200 characters.' }, { status: 400 })
  }

  try {
    const embedding = await embedQuery(query)
    if (embedding.length !== 1536 || embedding.some((value) => !Number.isFinite(value))) {
      throw new Error('The query embedding is invalid.')
    }
    const vectorLiteral = `[${embedding.join(',')}]`
    const sql = neon(process.env.POSTGRES_URL)
    const rows = await sql`
      SELECT post_id, chunk_index, chunk_text, title, slug, locale,
        1 - (embedding <=> ${vectorLiteral}::vector) AS similarity
      FROM public.rag_embeddings
      WHERE locale = ${locale}
      ORDER BY embedding <=> ${vectorLiteral}::vector
      LIMIT ${limit}
    `
    const baseURL = (process.env.NEXT_PUBLIC_SERVER_URL || new URL(request.url).origin).replace(/\/$/, '')
    const results = rows.map((row) => ({
      postId: row.post_id,
      title: row.title,
      slug: row.slug,
      locale: row.locale,
      excerpt: row.chunk_text,
      score: Number(row.similarity),
      citationUrl: `${baseURL}/posts/${row.slug}?lang=${row.locale}`,
    }))
    return NextResponse.json({ query, locale, results }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('RAG query failed:', error)
    return NextResponse.json({ error: 'RAG retrieval failed. Check server configuration and indexed content.' }, { status: 500 })
  }
}
