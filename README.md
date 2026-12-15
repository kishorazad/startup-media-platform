# Startup Media Platform

Bilingual English/Hindi startup media and publishing platform using Next.js 16 and Payload CMS 3.x.

## Features in the starter
- Payload CMS admin and user authentication
- Pages, posts, categories, media and users
- Drafts, scheduled publishing, live preview and SEO tooling
- English (en) and Hindi (hi) localization enabled for page/post titles and article content
- Vercel Postgres adapter and Vercel Blob media storage

## Environment variables
Configure these only in your new Vercel project:
- POSTGRES_URL — connection string from the dedicated Neon project
- PAYLOAD_SECRET — strong random secret
- PREVIEW_SECRET — strong random secret
- CRON_SECRET — strong random secret
- NEXT_PUBLIC_SERVER_URL — new Vercel deployment URL
- BLOB_READ_WRITE_TOKEN — token from a dedicated Vercel Blob store

Never commit real secrets or use credentials from another application.

## Local development
Copy .env.example to .env, fill in the environment values, then run pnpm install and pnpm dev.

Do not call the demo seed endpoint on a database containing real data. It is intended only for a disposable development database.

## Vercel deployment

The `main` branch is the Production Branch for the `startup-media-platform` Vercel project. Push commits to `main` to trigger its Git-connected production deployment. Configure all production secrets in that Vercel project only; do not put secrets in this repository.
