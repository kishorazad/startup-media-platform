import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-vercel-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "public"."enum_users_role" ADD VALUE IF NOT EXISTS 'community-moderator';
    ALTER TABLE public.community_ideas ADD COLUMN IF NOT EXISTS reviewed_by integer REFERENCES public.users(id) ON DELETE SET NULL;
    ALTER TABLE public.community_ideas ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;
    ALTER TABLE public.community_ideas ADD COLUMN IF NOT EXISTS moderation_note varchar(1000);
    UPDATE public.community_ideas SET status = 'approved' WHERE status = 'published';
    ALTER TABLE public.community_ideas ALTER COLUMN status SET DEFAULT 'pending';
    ALTER TABLE public.community_ideas DROP CONSTRAINT IF EXISTS community_ideas_status_check;
    ALTER TABLE public.community_ideas ADD CONSTRAINT community_ideas_status_check CHECK (status IN ('pending', 'approved', 'rejected', 'hidden'));
    ALTER TABLE public.post_views ADD COLUMN IF NOT EXISTS viewer_id integer REFERENCES public.users(id) ON DELETE SET NULL;
    ALTER TABLE public.community_idea_views ADD COLUMN IF NOT EXISTS viewer_id integer REFERENCES public.users(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS post_views_viewer_idx ON public.post_views (viewer_id, viewed_on DESC);
    CREATE INDEX IF NOT EXISTS community_idea_views_viewer_idx ON public.community_idea_views (viewer_id, viewed_on DESC);
    CREATE TABLE IF NOT EXISTS public.community_idea_moderation_events (
      id bigserial PRIMARY KEY,
      idea_id bigint NOT NULL REFERENCES public.community_ideas(id) ON DELETE CASCADE,
      actor_id integer NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
      previous_status varchar(16) NOT NULL,
      new_status varchar(16) NOT NULL,
      note varchar(1000),
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT community_idea_moderation_transition_check CHECK (new_status IN ('approved', 'rejected', 'hidden', 'pending'))
    );
    CREATE INDEX IF NOT EXISTS community_idea_moderation_idea_idx ON public.community_idea_moderation_events (idea_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS community_idea_moderation_actor_idx ON public.community_idea_moderation_events (actor_id, created_at DESC);
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS public.community_idea_moderation_events CASCADE;
    ALTER TABLE public.community_ideas DROP COLUMN IF EXISTS moderation_note;
    ALTER TABLE public.community_ideas DROP COLUMN IF EXISTS reviewed_at;
    ALTER TABLE public.community_ideas DROP COLUMN IF EXISTS reviewed_by;
    ALTER TABLE public.community_ideas ALTER COLUMN status SET DEFAULT 'published';
    ALTER TABLE public.post_views DROP COLUMN IF EXISTS viewer_id;
    ALTER TABLE public.community_idea_views DROP COLUMN IF EXISTS viewer_id;
    DROP INDEX IF EXISTS public.post_views_viewer_idx;
    DROP INDEX IF EXISTS public.community_idea_views_viewer_idx;
  `)
}
