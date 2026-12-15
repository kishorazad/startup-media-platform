import { createHash } from 'node:crypto'
import { neon } from '@neondatabase/serverless'

export async function checkCommunityRateLimit(
  actor: string,
  action: string,
  maxAttempts: number,
  windowSeconds: number,
): Promise<boolean> {
  if (!process.env.POSTGRES_URL || !process.env.PAYLOAD_SECRET) return false
  const actorHash = createHash('sha256')
    .update(process.env.PAYLOAD_SECRET + ':' + actor)
    .digest('hex')
  const sql = neon(process.env.POSTGRES_URL)
  const rows = await sql`
    INSERT INTO public.community_rate_limits (actor_hash, action_key, window_started, attempts)
    VALUES (${actorHash}, ${action}, now(), 1)
    ON CONFLICT (actor_hash, action_key) DO UPDATE SET
      attempts = CASE
        WHEN community_rate_limits.window_started < now() - make_interval(secs => ${windowSeconds})
        THEN 1 ELSE community_rate_limits.attempts + 1 END,
      window_started = CASE
        WHEN community_rate_limits.window_started < now() - make_interval(secs => ${windowSeconds})
        THEN now() ELSE community_rate_limits.window_started END
    RETURNING attempts
  `
  return Number(rows[0]?.attempts || 0) <= maxAttempts
}

export function getRequestActor(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return forwarded || request.headers.get('x-real-ip') || 'unknown'
}
