import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-vercel-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS public.community_team_messages (
      id bigserial PRIMARY KEY,
      idea_id bigint NOT NULL REFERENCES public.community_ideas(id) ON DELETE CASCADE,
      author_id integer NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
      body varchar(2000) NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS community_team_messages_idea_idx
      ON public.community_team_messages (idea_id, created_at ASC);
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP TABLE IF EXISTS public.community_team_messages CASCADE;`)
}
