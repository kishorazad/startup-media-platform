import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-vercel-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS public.post_views (
      id bigserial PRIMARY KEY,
      post_id integer NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
      visitor_hash char(64) NOT NULL,
      viewed_on date NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT post_views_daily_unique UNIQUE (post_id, visitor_hash, viewed_on)
    );
  `)
  await db.execute(sql`CREATE INDEX IF NOT EXISTS post_views_post_date_idx ON public.post_views (post_id, viewed_on);`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP TABLE IF EXISTS public.post_views;`)
}
