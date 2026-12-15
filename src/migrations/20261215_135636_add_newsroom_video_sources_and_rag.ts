import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-vercel-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {\n
  await db.execute(sql`CREATE EXTENSION IF NOT EXISTS vector;`)
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS public.rag_embeddings (
      id bigserial PRIMARY KEY,
      post_id integer NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
      locale varchar(5) NOT NULL,
      chunk_index integer NOT NULL,
      chunk_text text NOT NULL,
      title varchar NOT NULL,
      slug varchar NOT NULL,
      embedding vector(1536) NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT rag_embeddings_post_locale_chunk_unique UNIQUE (post_id, locale, chunk_index)
    );
  `)
  await db.execute(sql`CREATE INDEX IF NOT EXISTS rag_embeddings_embedding_hnsw_idx ON public.rag_embeddings USING hnsw (embedding vector_cosine_ops);`)
  await db.execute(sql`CREATE INDEX IF NOT EXISTS rag_embeddings_post_locale_idx ON public.rag_embeddings (post_id, locale);`)

  await db.execute(sql`
   CREATE TYPE "public"."enum_videos_provider" AS ENUM('youtube', 'vimeo');
  CREATE TYPE "public"."enum_videos_video_type" AS ENUM('interview', 'explainer', 'event', 'podcast', 'short', 'bulletin');
  CREATE TYPE "public"."enum_videos_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__videos_v_version_provider" AS ENUM('youtube', 'vimeo');
  CREATE TYPE "public"."enum__videos_v_version_video_type" AS ENUM('interview', 'explainer', 'event', 'podcast', 'short', 'bulletin');
  CREATE TYPE "public"."enum__videos_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__videos_v_published_locale" AS ENUM('en', 'hi');
  CREATE TYPE "public"."enum_news_sources_source_type" AS ENUM('rss', 'gnews', 'newsapi', 'youtube');
  CREATE TYPE "public"."enum_news_sources_language" AS ENUM('en', 'hi');
  CREATE TYPE "public"."enum_news_inbox_language" AS ENUM('en', 'hi', 'other');
  CREATE TYPE "public"."enum_news_inbox_status" AS ENUM('new', 'review', 'verified', 'assigned', 'covered', 'rejected');
  CREATE TABLE "videos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"provider" "enum_videos_provider" DEFAULT 'youtube',
  	"video_id" varchar,
  	"video_url" varchar,
  	"thumbnail_url" varchar,
  	"channel_name" varchar,
  	"video_type" "enum_videos_video_type" DEFAULT 'interview',
  	"published_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_videos_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "videos_locales" (
  	"title" varchar,
  	"description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "videos_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  CREATE TABLE "_videos_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_slug" varchar,
  	"version_provider" "enum__videos_v_version_provider" DEFAULT 'youtube',
  	"version_video_id" varchar,
  	"version_video_url" varchar,
  	"version_thumbnail_url" varchar,
  	"version_channel_name" varchar,
  	"version_video_type" "enum__videos_v_version_video_type" DEFAULT 'interview',
  	"version_published_at" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__videos_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__videos_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_videos_v_locales" (
  	"version_title" varchar,
  	"version_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_videos_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  CREATE TABLE "news_sources" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"source_type" "enum_news_sources_source_type" NOT NULL,
  	"homepage_url" varchar,
  	"feed_url" varchar,
  	"search_query" varchar,
  	"youtube_channel_id" varchar,
  	"language" "enum_news_sources_language" DEFAULT 'en',
  	"country" varchar DEFAULT 'in',
  	"category_id" integer,
  	"show_on_homepage" boolean DEFAULT false,
  	"active" boolean DEFAULT true,
  	"last_fetched_at" timestamp(3) with time zone,
  	"last_fetch_status" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "news_inbox" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"original_title" varchar NOT NULL,
  	"excerpt" varchar,
  	"canonical_url" varchar NOT NULL,
  	"external_id" varchar,
  	"provider" varchar,
  	"source_name" varchar,
  	"source_home_page" varchar,
  	"image_url" varchar,
  	"published_at" timestamp(3) with time zone,
  	"language" "enum_news_inbox_language",
  	"source_id" integer,
  	"status" "enum_news_inbox_status" DEFAULT 'new' NOT NULL,
  	"editor_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "news_inbox_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "videos_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "news_sources_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "news_inbox_id" integer;
  ALTER TABLE "videos_locales" ADD CONSTRAINT "videos_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "videos_rels" ADD CONSTRAINT "videos_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "videos_rels" ADD CONSTRAINT "videos_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_videos_v" ADD CONSTRAINT "_videos_v_parent_id_videos_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_videos_v_locales" ADD CONSTRAINT "_videos_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_videos_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_videos_v_rels" ADD CONSTRAINT "_videos_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_videos_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_videos_v_rels" ADD CONSTRAINT "_videos_v_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "news_sources" ADD CONSTRAINT "news_sources_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "news_inbox" ADD CONSTRAINT "news_inbox_source_id_news_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."news_sources"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "news_inbox_rels" ADD CONSTRAINT "news_inbox_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."news_inbox"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "news_inbox_rels" ADD CONSTRAINT "news_inbox_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "videos_slug_idx" ON "videos" USING btree ("slug");
  CREATE INDEX "videos_updated_at_idx" ON "videos" USING btree ("updated_at");
  CREATE INDEX "videos_created_at_idx" ON "videos" USING btree ("created_at");
  CREATE INDEX "videos__status_idx" ON "videos" USING btree ("_status");
  CREATE UNIQUE INDEX "videos_locales_locale_parent_id_unique" ON "videos_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "videos_locales_parent_id_idx" ON "videos_locales" USING btree ("_parent_id");
  CREATE INDEX "videos_rels_order_idx" ON "videos_rels" USING btree ("order");
  CREATE INDEX "videos_rels_parent_idx" ON "videos_rels" USING btree ("parent_id");
  CREATE INDEX "videos_rels_path_idx" ON "videos_rels" USING btree ("path");
  CREATE INDEX "videos_rels_categories_id_idx" ON "videos_rels" USING btree ("categories_id");
  CREATE INDEX "_videos_v_parent_idx" ON "_videos_v" USING btree ("parent_id");
  CREATE INDEX "_videos_v_version_version_slug_idx" ON "_videos_v" USING btree ("version_slug");
  CREATE INDEX "_videos_v_version_version_updated_at_idx" ON "_videos_v" USING btree ("version_updated_at");
  CREATE INDEX "_videos_v_version_version_created_at_idx" ON "_videos_v" USING btree ("version_created_at");
  CREATE INDEX "_videos_v_version_version__status_idx" ON "_videos_v" USING btree ("version__status");
  CREATE INDEX "_videos_v_created_at_idx" ON "_videos_v" USING btree ("created_at");
  CREATE INDEX "_videos_v_updated_at_idx" ON "_videos_v" USING btree ("updated_at");
  CREATE INDEX "_videos_v_snapshot_idx" ON "_videos_v" USING btree ("snapshot");
  CREATE INDEX "_videos_v_published_locale_idx" ON "_videos_v" USING btree ("published_locale");
  CREATE INDEX "_videos_v_latest_idx" ON "_videos_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_videos_v_locales_locale_parent_id_unique" ON "_videos_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_videos_v_locales_parent_id_idx" ON "_videos_v_locales" USING btree ("_parent_id");
  CREATE INDEX "_videos_v_rels_order_idx" ON "_videos_v_rels" USING btree ("order");
  CREATE INDEX "_videos_v_rels_parent_idx" ON "_videos_v_rels" USING btree ("parent_id");
  CREATE INDEX "_videos_v_rels_path_idx" ON "_videos_v_rels" USING btree ("path");
  CREATE INDEX "_videos_v_rels_categories_id_idx" ON "_videos_v_rels" USING btree ("categories_id");
  CREATE INDEX "news_sources_category_idx" ON "news_sources" USING btree ("category_id");
  CREATE INDEX "news_sources_updated_at_idx" ON "news_sources" USING btree ("updated_at");
  CREATE INDEX "news_sources_created_at_idx" ON "news_sources" USING btree ("created_at");
  CREATE UNIQUE INDEX "news_inbox_canonical_url_idx" ON "news_inbox" USING btree ("canonical_url");
  CREATE INDEX "news_inbox_source_idx" ON "news_inbox" USING btree ("source_id");
  CREATE INDEX "news_inbox_updated_at_idx" ON "news_inbox" USING btree ("updated_at");
  CREATE INDEX "news_inbox_created_at_idx" ON "news_inbox" USING btree ("created_at");
  CREATE INDEX "news_inbox_rels_order_idx" ON "news_inbox_rels" USING btree ("order");
  CREATE INDEX "news_inbox_rels_parent_idx" ON "news_inbox_rels" USING btree ("parent_id");
  CREATE INDEX "news_inbox_rels_path_idx" ON "news_inbox_rels" USING btree ("path");
  CREATE INDEX "news_inbox_rels_categories_id_idx" ON "news_inbox_rels" USING btree ("categories_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_videos_fk" FOREIGN KEY ("videos_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_news_sources_fk" FOREIGN KEY ("news_sources_id") REFERENCES "public"."news_sources"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_news_inbox_fk" FOREIGN KEY ("news_inbox_id") REFERENCES "public"."news_inbox"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_videos_id_idx" ON "payload_locked_documents_rels" USING btree ("videos_id");
  CREATE INDEX "payload_locked_documents_rels_news_sources_id_idx" ON "payload_locked_documents_rels" USING btree ("news_sources_id");
  CREATE INDEX "payload_locked_documents_rels_news_inbox_id_idx" ON "payload_locked_documents_rels" USING btree ("news_inbox_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {\n
  await db.execute(sql`DROP TABLE IF EXISTS public.rag_embeddings;`)

  await db.execute(sql`
   ALTER TABLE "videos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "videos_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "videos_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_videos_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_videos_v_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_videos_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "news_sources" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "news_inbox" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "news_inbox_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "videos" CASCADE;
  DROP TABLE "videos_locales" CASCADE;
  DROP TABLE "videos_rels" CASCADE;
  DROP TABLE "_videos_v" CASCADE;
  DROP TABLE "_videos_v_locales" CASCADE;
  DROP TABLE "_videos_v_rels" CASCADE;
  DROP TABLE "news_sources" CASCADE;
  DROP TABLE "news_inbox" CASCADE;
  DROP TABLE "news_inbox_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_videos_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_news_sources_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_news_inbox_fk";
  
  DROP INDEX "payload_locked_documents_rels_videos_id_idx";
  DROP INDEX "payload_locked_documents_rels_news_sources_id_idx";
  DROP INDEX "payload_locked_documents_rels_news_inbox_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "videos_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "news_sources_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "news_inbox_id";
  DROP TYPE "public"."enum_videos_provider";
  DROP TYPE "public"."enum_videos_video_type";
  DROP TYPE "public"."enum_videos_status";
  DROP TYPE "public"."enum__videos_v_version_provider";
  DROP TYPE "public"."enum__videos_v_version_video_type";
  DROP TYPE "public"."enum__videos_v_version_status";
  DROP TYPE "public"."enum__videos_v_published_locale";
  DROP TYPE "public"."enum_news_sources_source_type";
  DROP TYPE "public"."enum_news_sources_language";
  DROP TYPE "public"."enum_news_inbox_language";
  DROP TYPE "public"."enum_news_inbox_status";`)
}
