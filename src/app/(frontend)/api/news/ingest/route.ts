import { timingSafeEqual } from 'node:crypto'
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import Parser from 'rss-parser'
import configPromise from '@payload-config'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'

type FeedItem = {
  title?: string
  link?: string
  guid?: string
  id?: string
  contentSnippet?: string
  content?: string
  summary?: string
  isoDate?: string
  pubDate?: string
  enclosure?: { url?: string }
}

type Candidate = {
  externalId?: string
  title: string
  url: string
  description?: string
  imageUrl?: string
  sourceName?: string
  sourceURL?: string
  publishedAt?: string
  language: 'en' | 'hi' | 'other'
}

const parser = new Parser()

function authorised(request: Request): boolean {
  const expected = process.env.NEWS_INGEST_SECRET || process.env.CRON_SECRET
  const received = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!expected || !received) return false
  const a = Buffer.from(expected)
  const b = Buffer.from(received)
  return a.length === b.length && timingSafeEqual(a, b)
}

function blockedIP(address: string): boolean {
  const lower = address.toLowerCase()
  if (lower.includes(':')) {
    if (lower === '::' || lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80') || lower.startsWith('ff')) return true
    if (lower.startsWith('::ffff:')) return blockedIP(lower.slice(7))
    return false
  }
  const parts = address.split('.').map(Number)
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return true
  const [a, b] = parts
  return a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
}

async function fetchPublisherFeed(rawURL: string): Promise<string> {
  const url = new URL(rawURL)
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Publisher feeds must use HTTPS without embedded credentials.')
  const host = url.hostname.toLowerCase()
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Local and internal feed hosts are not allowed.')
  }
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true, verbatim: true })
  if (!addresses.length || addresses.some((item) => blockedIP(item.address))) {
    throw new Error('The feed host resolves to a private or reserved address.')
  }
  const response = await fetch(url, {
    method: 'GET',
    redirect: 'error',
    headers: { Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' },
    signal: AbortSignal.timeout(12000),
  })
  if (!response.ok) throw new Error(`Feed server returned HTTP ${response.status}.`)
  const length = Number(response.headers.get('content-length') || 0)
  if (length > 2_000_000) throw new Error('Feed exceeds the 2 MB limit.')
  const xml = await response.text()
  if (xml.length > 2_000_000) throw new Error('Feed exceeds the 2 MB limit.')
  return xml
}

function cleanExcerpt(value?: string): string {
  return (value || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 600)
}

function toLanguage(value: string): 'en' | 'hi' | 'other' {
  return value.startsWith('hi') ? 'hi' : value.startsWith('en') ? 'en' : 'other'
}

async function loadCandidates(source: Record<string, unknown>): Promise<Candidate[]> {
  const sourceType = String(source.sourceType || '')
  const language = toLanguage(String(source.language || 'en'))
  const country = String(source.country || 'in').toLowerCase()

  if (sourceType === 'rss' || sourceType === 'youtube') {
    const feedURL = sourceType === 'youtube'
      ? `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(String(source.youtubeChannelId || ''))}`
      : String(source.feedUrl || '')
    if (!feedURL) throw new Error('Feed URL or YouTube channel ID is missing.')
    if (sourceType === 'rss') {
      const feedHost = new URL(feedURL).hostname.toLowerCase()
      if (feedHost === 'timesofindia.indiatimes.com' || feedHost.endsWith('.timesofindia.indiatimes.com')) {
        throw new Error('Times of India free RSS is for personal, non-commercial use only. Commercial use requires a Times Content syndication licence. Do not use this feed on Startup Media without written permission.')
      }
    }
    const feed = await parser.parseString(await fetchPublisherFeed(feedURL))
    return (feed.items as FeedItem[]).slice(0, 25).flatMap((item) => {
      if (!item.link || !item.title) return []
      return [{
        externalId: item.guid || item.id,
        title: item.title,
        url: item.link,
        description: cleanExcerpt(item.contentSnippet || item.summary || item.content),
        imageUrl: item.enclosure?.url,
        sourceName: feed.title || String(source.name || ''),
        sourceURL: feed.link,
        publishedAt: item.isoDate || item.pubDate,
        language,
      }]
    })
  }

  if (sourceType === 'gnews') {
    const apiKey = process.env.GNEWS_API_KEY
    if (!apiKey) throw new Error('GNEWS_API_KEY is not configured.')
    const query = String(source.searchQuery || '')
    if (!query) throw new Error('GNews search query is missing.')
    const url = new URL('https://gnews.io/api/v4/search')
    url.searchParams.set('q', query)
    url.searchParams.set('lang', language === 'other' ? 'en' : language)
    url.searchParams.set('country', country)
    url.searchParams.set('max', '10')
    url.searchParams.set('apikey', apiKey)
    const response = await fetch(url, { signal: AbortSignal.timeout(12000) })
    const body = (await response.json()) as { articles?: Array<Record<string, unknown>>; errors?: string[] }
    if (!response.ok || !body.articles) throw new Error(body.errors?.join('; ') || `GNews returned HTTP ${response.status}.`)
    return body.articles.flatMap((article) => {
      const publisher = article.source as Record<string, unknown> | undefined
      if (typeof article.url !== 'string' || typeof article.title !== 'string') return []
      return [{
        externalId: typeof article.id === 'string' ? article.id : undefined,
        title: article.title,
        url: article.url,
        description: cleanExcerpt(typeof article.description === 'string' ? article.description : ''),
        imageUrl: typeof article.image === 'string' ? article.image : undefined,
        sourceName: typeof publisher?.name === 'string' ? publisher.name : '',
        sourceURL: typeof publisher?.url === 'string' ? publisher.url : undefined,
        publishedAt: typeof article.publishedAt === 'string' ? article.publishedAt : undefined,
        language,
      }]
    })
  }

  if (sourceType === 'newsapi') {
    const apiKey = process.env.NEWSAPI_API_KEY
    if (!apiKey) throw new Error('NEWSAPI_API_KEY is not configured.')
    const query = String(source.searchQuery || '')
    if (!query) throw new Error('NewsAPI search query is missing.')
    if (language === 'hi') throw new Error('NewsAPI language filter does not list Hindi. Use an approved Hindi RSS or GNews source.')
    const url = new URL('https://newsapi.org/v2/everything')
    url.searchParams.set('q', query)
    url.searchParams.set('language', 'en')
    url.searchParams.set('pageSize', '20')
    url.searchParams.set('sortBy', 'publishedAt')
    const response = await fetch(url, {
      headers: { 'X-Api-Key': apiKey },
      signal: AbortSignal.timeout(12000),
    })
    const body = (await response.json()) as { articles?: Array<Record<string, unknown>>; message?: string }
    if (!response.ok || !body.articles) throw new Error(body.message || `NewsAPI returned HTTP ${response.status}.`)
    return body.articles.flatMap((article) => {
      const publisher = article.source as Record<string, unknown> | undefined
      if (typeof article.url !== 'string' || typeof article.title !== 'string') return []
      return [{
        externalId: article.url,
        title: article.title,
        url: article.url,
        description: cleanExcerpt(typeof article.description === 'string' ? article.description : ''),
        imageUrl: typeof article.urlToImage === 'string' ? article.urlToImage : undefined,
        sourceName: typeof publisher?.name === 'string' ? publisher.name : '',
        publishedAt: typeof article.publishedAt === 'string' ? article.publishedAt : undefined,
        language,
      }]
    })
  }

  throw new Error('Unsupported source provider.')
}

export async function POST(request: Request) {
  if (!authorised(request)) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  let body: { sourceId?: unknown }
  try { body = await request.json() } catch { body = {} }

  try {
    const payload = await getPayload({ config: configPromise })
    const sources = await payload.find({
      collection: 'news-sources',
      depth: 1,
      limit: 100,
      overrideAccess: true,
      where: {
        active: { equals: true },
        ...(typeof body.sourceId === 'number' ? { id: { equals: body.sourceId } } : {}),
      },
    })

    let storiesAdded = 0
    let videoDraftsAdded = 0
    let duplicatesSkipped = 0
    const errors: Array<{ source: string; message: string }> = []

    for (const sourceDoc of sources.docs) {
      const source = sourceDoc as unknown as Record<string, unknown>
      try {
        const candidates = await loadCandidates(source)
        for (const item of candidates) {
          if (source.sourceType === 'youtube') {
            const videoId = (item.externalId || '').match(/yt:video:([\w-]+)/)?.[1] || item.url.match(/[?&]v=([\w-]+)/)?.[1]
            if (!videoId || !/^[\w-]{6,20}$/.test(videoId)) continue
            const duplicate = await payload.find({
              collection: 'videos', depth: 0, limit: 1, overrideAccess: true,
              where: { videoId: { equals: videoId } },
            })
            if (duplicate.totalDocs) { duplicatesSkipped += 1; continue }

            const category = source.category && typeof source.category === 'object'
              ? (source.category as { id?: number }).id : source.category
            await payload.create({
              collection: 'videos',
              draft: true,
              overrideAccess: true,
              locale: item.language === 'hi' ? 'hi' : 'en',
              data: {
                title: item.title,
                slug: `yt-${videoId}`,
                description: item.description,
                provider: 'youtube',
                videoId,
                videoUrl: item.url,
                thumbnailUrl: item.imageUrl || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
                channelName: item.sourceName || String(source.name || ''),
                videoType: 'bulletin',
                categories: typeof category === 'number' ? [category] : [],
                publishedAt: item.publishedAt || new Date().toISOString(),
                _status: 'draft',
              },
            })
            videoDraftsAdded += 1
            continue
          }

          const canonical = new URL(item.url)
          if (!['http:', 'https:'].includes(canonical.protocol)) continue
          const duplicate = await payload.find({
            collection: 'news-inbox', depth: 0, limit: 1, overrideAccess: true,
            where: { canonicalUrl: { equals: canonical.toString() } },
          })
          if (duplicate.totalDocs) { duplicatesSkipped += 1; continue }

          const category = source.category && typeof source.category === 'object'
            ? (source.category as { id?: number }).id : source.category
          await payload.create({
            collection: 'news-inbox',
            overrideAccess: true,
            data: {
              originalTitle: item.title.slice(0, 500),
              excerpt: item.description,
              canonicalUrl: canonical.toString(),
              externalId: item.externalId,
              provider: String(source.sourceType || ''),
              sourceName: item.sourceName || String(source.name || ''),
              sourceHomePage: item.sourceURL || (typeof source.homepageUrl === 'string' ? source.homepageUrl : undefined),
              imageUrl: item.imageUrl,
              publishedAt: item.publishedAt,
              language: item.language,
              source: sourceDoc.id,
              categories: typeof category === 'number' ? [category] : [],
              status: 'new',
            },
          })
          storiesAdded += 1
        }

        await payload.update({
          collection: 'news-sources',
          id: sourceDoc.id,
          overrideAccess: true,
          data: { lastFetchedAt: new Date().toISOString(), lastFetchStatus: `Fetched ${candidates.length} item(s).` },
        })
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown source error'
        errors.push({ source: String(source.name || sourceDoc.id), message })
        await payload.update({
          collection: 'news-sources', id: sourceDoc.id, overrideAccess: true,
          data: { lastFetchedAt: new Date().toISOString(), lastFetchStatus: message.slice(0, 1000) },
        }).catch(() => undefined)
      }
    }

    return NextResponse.json({ sourcesChecked: sources.docs.length, storiesAdded, videoDraftsAdded, duplicatesSkipped, errors })
  } catch (error) {
    console.error('News ingestion failed:', error)
    return NextResponse.json({ error: 'News ingestion failed.' }, { status: 500 })
  }
}
