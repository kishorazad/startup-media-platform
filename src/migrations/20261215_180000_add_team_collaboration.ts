import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-vercel-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE public.community_ideas
      ADD COLUMN IF NOT EXISTS looking_for_team boolean NOT NULL DEFAULT false;
    ALTER TABLE public.community_ideas
      ADD COLUMN IF NOT EXISTS skills_needed jsonb NOT NULL DEFAULT '[]'::jsonb;

    CREATE TABLE IF NOT EXISTS public.community_team_requests (
      id bigserial PRIMARY KEY,
      idea_id bigint NOT NULL REFERENCES public.community_ideas(id) ON DELETE CASCADE,
      requester_id integer NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
      message varchar(800) NOT NULL,
      status varchar(16) NOT NULL DEFAULT 'pending',
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT community_team_requests_status_check CHECK (status IN ('pending', 'accepted', 'declined')),
      CONSTRAINT community_team_requests_unique UNIQUE (idea_id, requester_id)
    );
    CREATE INDEX IF NOT EXISTS community_team_requests_idea_idx
      ON public.community_team_requests (idea_id, status, created_at DESC);
    CREATE INDEX IF NOT EXISTS community_team_requests_user_idx
      ON public.community_team_requests (requester_id, created_at DESC);
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS public.community_team_requests CASCADE;
    ALTER TABLE public.community_ideas DROP COLUMN IF EXISTS looking_for_team;
    ALTER TABLE public.community_ideas DROP COLUMN IF EXISTS skills_needed;
  `)
}
