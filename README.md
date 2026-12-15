# Startup Media Platform

A bilingual English/Hindi startup media and publishing platform built with Payload CMS 3.x and Next.js.

## Starter

This repository is initialized from the official Payload website starter (`payloadcms/payload`, branch `3.x`, template `templates/with-vercel-website`). See the upstream template documentation for setup guidance.

## Environment

Create a dedicated Neon PostgreSQL database and configure `POSTGRES_URL`, `PAYLOAD_SECRET`, `PREVIEW_SECRET`, `CRON_SECRET`, and `BLOB_READ_WRITE_TOKEN` in your deployment environment. Never commit secrets.

## Local development

Use the Node.js version required by the pinned template package, install pnpm, copy `.env.example` to `.env`, fill in the new application's environment variables, then run `pnpm install` and `pnpm dev`.

Do not run the demo seed endpoint or seed script against an existing or production database. The seed flow is destructive.

## Status

Initial project setup. Review the collection configuration and enable English/Hindi localization before publishing production content.
