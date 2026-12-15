import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-vercel-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "public"."enum_users_role" ADD VALUE IF NOT EXISTS 'reader';

    CREATE TABLE IF NOT EXISTS public.community_ideas (
      id bigserial PRIMARY KEY,
      author_id integer NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
      title varchar(160) NOT NULL,
      body text NOT NULL,
      category_slug varchar(80) NOT NULL,
      status varchar(16) NOT NULL DEFAULT 'published',
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT community_ideas_status_check CHECK (status IN ('published', 'hidden'))
    );
    CREATE TABLE IF NOT EXISTS public.community_comments (
      id bigserial PRIMARY KEY,
      idea_id bigint NOT NULL REFERENCES public.community_ideas(id) ON DELETE CASCADE,
      author_id integer NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
      body varchar(1200) NOT NULL,
      status varchar(16) NOT NULL DEFAULT 'published',
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT community_comments_status_check CHECK (status IN ('published', 'hidden'))
    );
    CREATE TABLE IF NOT EXISTS public.community_idea_likes (
      id bigserial PRIMARY KEY,
      idea_id bigint NOT NULL REFERENCES public.community_ideas(id) ON DELETE CASCADE,
      user_id integer NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT community_idea_likes_unique UNIQUE (idea_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS public.community_idea_views (
      id bigserial PRIMARY KEY,
      idea_id bigint NOT NULL REFERENCES public.community_ideas(id) ON DELETE CASCADE,
      visitor_hash char(64) NOT NULL,
      viewed_on date NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT community_idea_views_daily_unique UNIQUE (idea_id, visitor_hash, viewed_on)
    );
    CREATE TABLE IF NOT EXISTS public.community_topic_preferences (
      user_id integer PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
      topic_slugs jsonb NOT NULL DEFAULT '[]'::jsonb,
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS public.push_subscriptions (
      id bigserial PRIMARY KEY,
      user_id integer NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
      token text NOT NULL UNIQUE,
      platform varchar(12) NOT NULL,
      topic_slugs jsonb NOT NULL DEFAULT '[]'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT push_subscriptions_platform_check CHECK (platform IN ('web', 'android'))
    );
    CREATE TABLE IF NOT EXISTS public.community_rate_limits (
      actor_hash char(64) NOT NULL,
      action_key varchar(40) NOT NULL,
      window_started timestamptz NOT NULL DEFAULT now(),
      attempts integer NOT NULL DEFAULT 1,
      PRIMARY KEY (actor_hash, action_key)
    );
    CREATE INDEX IF NOT EXISTS community_ideas_created_idx ON public.community_ideas (created_at DESC);
    CREATE INDEX IF NOT EXISTS community_ideas_category_idx ON public.community_ideas (category_slug, created_at DESC);
    CREATE INDEX IF NOT EXISTS community_ideas_status_idx ON public.community_ideas (status, created_at DESC);
    CREATE INDEX IF NOT EXISTS community_comments_idea_idx ON public.community_comments (idea_id, created_at);
    CREATE INDEX IF NOT EXISTS community_idea_likes_idea_idx ON public.community_idea_likes (idea_id);
    CREATE INDEX IF NOT EXISTS community_idea_views_idea_idx ON public.community_idea_views (idea_id, viewed_on);
    CREATE INDEX IF NOT EXISTS push_subscriptions_user_idx ON public.push_subscriptions (user_id);
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS public.push_subscriptions CASCADE;
    DROP TABLE IF EXISTS public.community_rate_limits CASCADE;
    DROP TABLE IF EXISTS public.community_topic_preferences CASCADE;
    DROP TABLE IF EXISTS public.community_idea_views CASCADE;
    DROP TABLE IF EXISTS public.community_idea_likes CASCADE;
    DROP TABLE IF EXISTS public.community_comments CASCADE;
    DROP TABLE IF EXISTS public.community_ideas CASCADE;
  `)
}
