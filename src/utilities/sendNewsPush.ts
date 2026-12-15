import { createSign } from 'node:crypto'
import { neon } from '@neondatabase/serverless'

type ServiceAccount = {
  project_id: string
  client_email: string
  private_key: string
}

let cachedAccessToken: { token: string; expiresAt: number } | null = null

const base64url = (value: string | Buffer) => Buffer.from(value).toString('base64url')

async function getAccessToken(account: ServiceAccount): Promise<string> {
  if (cachedAccessToken && cachedAccessToken.expiresAt > Date.now() + 60_000) return cachedAccessToken.token

  const now = Math.floor(Date.now() / 1000)
  const unsigned = [
    base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' })),
    base64url(JSON.stringify({
      iss: account.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })),
  ].join('.')
  const signer = createSign('RSA-SHA256')
  signer.update(unsigned)
  signer.end()
  const assertion = unsigned + '.' + signer.sign(account.private_key.replace(/\\n/g, '\n')).toString('base64url')

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
    signal: AbortSignal.timeout(10_000),
  })
  const body = await response.json() as { access_token?: string; expires_in?: number; error?: string }
  if (!response.ok || !body.access_token) {
    throw new Error(body.error || 'Could not obtain Firebase messaging access token.')
  }
  cachedAccessToken = {
    token: body.access_token,
    expiresAt: Date.now() + Number(body.expires_in || 3600) * 1000,
  }
  return body.access_token
}

export async function sendNewsPush(input: {
  title: string
  description?: string | null
  slug: string
  topics: string[]
}): Promise<{ sent: number; failed: number }> {
  const rawAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  if (!rawAccount || !process.env.POSTGRES_URL) return { sent: 0, failed: 0 }

  const account = JSON.parse(rawAccount) as ServiceAccount
  if (!account.project_id || !account.client_email || !account.private_key) {
    throw new Error('Firebase service account is incomplete.')
  }

  const sql = neon(process.env.POSTGRES_URL)
  const accessToken = await getAccessToken(account)
  const selectedTopics = new Set(input.topics)
  const baseURL = (process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/$/, '')
  const link = baseURL ? baseURL + '/posts/' + encodeURIComponent(input.slug) : '/posts/' + encodeURIComponent(input.slug)
  const notificationTitle = input.title.slice(0, 180)
  const notificationBody = (input.description || 'A new Startup Media story has been published.').slice(0, 140)
  let sent = 0
  let failed = 0
  let cursor = 0

  // Read subscriptions in pages so new stories can reach more than the first 5,000 readers.
  while (true) {
    const subscriptions = await sql`
      SELECT id, token, topic_slugs
      FROM public.push_subscriptions
      WHERE id > ${cursor}
      ORDER BY id ASC
      LIMIT 1000
    `
    if (!subscriptions.length) break
    cursor = Number(subscriptions[subscriptions.length - 1].id)

    const targets = subscriptions.filter((item) => {
      const topics = Array.isArray(item.topic_slugs) ? item.topic_slugs : []
      return topics.includes('all') || topics.some((topic) => selectedTopics.has(String(topic)))
    })

    for (let index = 0; index < targets.length; index += 40) {
      const batch = targets.slice(index, index + 40)
      const results = await Promise.all(batch.map(async (target) => {
        const response = await fetch('https://fcm.googleapis.com/v1/projects/' + encodeURIComponent(account.project_id) + '/messages:send', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + accessToken,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: {
              token: target.token,
              notification: { title: notificationTitle, body: notificationBody },
              data: { url: link },
              webpush: baseURL ? { fcmOptions: { link }, notification: { icon: baseURL + '/favicon.svg' } } : undefined,
              android: { notification: { clickAction: 'STARTUP_MEDIA_OPEN_STORY' } },
            },
          }),
          signal: AbortSignal.timeout(10_000),
        })
        if (response.ok) return { ok: true }
        const failure = await response.json().catch(() => ({})) as {
          error?: { status?: string; message?: string; details?: Array<{ errorCode?: string }> }
        }
        const code = failure.error?.status || ''
        const invalid = code === 'NOT_FOUND' || code === 'UNREGISTERED' ||
          Boolean(failure.error?.details?.some((detail) => detail.errorCode === 'UNREGISTERED'))
        if (invalid) {
          await sql`DELETE FROM public.push_subscriptions WHERE id = ${target.id}`
        }
        return { ok: false }
      }))
      for (const result of results) {
        if (result.ok) sent += 1
        else failed += 1
      }
    }
  }
  return { sent, failed }
}
