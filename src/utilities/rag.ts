import { neon } from '@neondatabase/serverless'

type RichNode = {
  text?: unknown
  children?: unknown
  [key: string]: unknown
}

function extractText(value: unknown, output: string[] = []): string[] {
  if (!value || typeof value !== 'object') return output
  if (Array.isArray(value)) {
    for (const child of value) extractText(child, output)
    return output
  }
  const node = value as RichNode
  if (typeof node.text === 'string' && node.text.trim()) output.push(node.text.trim())
  if (node.children) extractText(node.children, output)
  return output
}

function splitIntoChunks(text: string, maxWords = 180, overlap = 35): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const chunks: string[] = []
  let start = 0
  while (start < words.length) {
    const end = Math.min(start + maxWords, words.length)
    const chunk = words.slice(start, end).join(' ').trim()
    if (chunk.length > 40) chunks.push(chunk)
    if (end >= words.length) break
    start = Math.max(end - overlap, start + 1)
  }
  return chunks
}

async function createEmbeddings(input: string[]): Promise<number[][]> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OPENAI_API_KEY is not configured.')
  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'text-embedding-3-small', input, encoding_format: 'float' }),
    signal: AbortSignal.timeout(30000),
  })
  const body = (await response.json()) as {
    data?: Array<{ index: number; embedding: number[] }>
    error?: { message?: string }
  }
  if (!response.ok || !body.data) {
    throw new Error(body.error?.message || `OpenAI embedding request failed (${response.status}).`)
  }
  return body.data.sort((a, b) => a.index - b.index).map((item) => item.embedding)
}

export async function indexPostForRAG(args: {
  post: {
    id: string | number
    slug?: string | null
    title?: string | null
    content?: unknown
    meta?: { description?: string | null } | null
    _status?: string | null
  }
  locale: 'en' | 'hi'
}): Promise<{ indexed: number; skipped?: string }> {
  const { post, locale } = args
  if (post._status !== 'published') return { indexed: 0, skipped: 'not-published' }
  if (!post.slug || post.slug.startsWith('sample-')) return { indexed: 0, skipped: 'sample-content' }
  if (!process.env.OPENAI_API_KEY || !process.env.POSTGRES_URL) {
    return { indexed: 0, skipped: 'embedding-or-database-key-missing' }
  }

  const plainText = [
    post.title || '',
    post.meta?.description || '',
    extractText(post.content).join(' '),
  ].filter(Boolean).join('\n\n').replace(/\s+/g, ' ').trim()

  if (plainText.length < 80) return { indexed: 0, skipped: 'insufficient-content' }
  const chunks = splitIntoChunks(plainText)
  const embeddings = await createEmbeddings(chunks)
  if (embeddings.length !== chunks.length) throw new Error('Embedding count did not match chunk count.')

  const sql = neon(process.env.POSTGRES_URL)
  await sql`DELETE FROM public.rag_embeddings WHERE post_id = ${Number(post.id)} AND locale = ${locale}`

  for (let i = 0; i < chunks.length; i += 1) {
    const embedding = embeddings[i]
    if (!embedding || embedding.length !== 1536 || embedding.some((value) => !Number.isFinite(value))) {
      throw new Error('The embedding vector is invalid.')
    }
    const vectorLiteral = `[${embedding.join(',')}]`
    await sql`
      INSERT INTO public.rag_embeddings
        (post_id, locale, chunk_index, chunk_text, title, slug, embedding)
      VALUES
        (${Number(post.id)}, ${locale}, ${i}, ${chunks[i]}, ${post.title || ''}, ${post.slug}, ${vectorLiteral}::vector)
      ON CONFLICT (post_id, locale, chunk_index)
      DO UPDATE SET
        chunk_text = EXCLUDED.chunk_text,
        title = EXCLUDED.title,
        slug = EXCLUDED.slug,
        embedding = EXCLUDED.embedding,
        updated_at = now()
    `
  }
  return { indexed: chunks.length }
}
