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

## Newsroom and content collaboration

### Editorial collections
- Posts: original editorial stories with English/Hindi localization, draft review and SEO fields.
- Videos: YouTube/Vimeo interviews, explainers, event videos, podcasts and shorts. Imported channel videos are drafts until an editor approves them.
- News Sources: publisher-approved RSS feeds, GNews/NewsAPI queries and YouTube channel IDs.
- News Inbox: discovered headlines, short excerpts, canonical links, publisher attribution and editorial verification status.
- Subscribers: newsletter signups, consent and double-opt-in confirmation status.

### News ingestion
Add a source in Admin → Newsroom → News Sources. Then call the protected ingestion endpoint:

```http
POST /api/news/ingest
Authorization: Bearer $NEWS_INGEST_SECRET
Content-Type: application/json

{"sourceId": 1}
```

Omit `sourceId` to fetch all active sources. The endpoint stores short excerpts and source metadata in News Inbox; it does not copy full articles. YouTube channel RSS imports are created as video drafts. Editors must verify and approve material before publication.

### Partner collaboration endpoints
- `GET /api/partners/news?lang=en&limit=20&since=2026-12-01T00:00:00Z` — authenticated JSON metadata for published Startup Media stories.
- `GET /api/feeds/news.xml?lang=en` — public RSS 2.0 feed.
- Use `lang=hi` for Hindi. Partner JSON access requires `Authorization: Bearer $PARTNER_API_KEY`.
- Responses contain titles, short excerpts, authors, categories, dates, image URLs and canonical links. They do not include the complete article body. Any reuse of story text or images needs appropriate permission and attribution.

### Retrieval-augmented search (RAG)
- Set `OPENAI_API_KEY` and `RAG_API_KEY` in the Vercel project as Sensitive server-side values.
- The Payload post hook indexes chunks from published original articles in Neon pgvector, separately for English and Hindi. Sample articles are intentionally excluded.
- `POST /api/rag/reindex` rebuilds the index for published articles. It requires `Authorization: Bearer $RAG_API_KEY` and accepts an optional JSON body such as `{"limit":40}`.
- `POST /api/rag/query` accepts `{"query":"...","locale":"en","limit":5}` with the same bearer header. It returns ranked excerpts and citation URLs for a downstream RAG application to use.
- The retrieval endpoint returns source passages and citations, not a generated answer. A partner application should pass those passages to its approved language model and display the returned citations.

### Environment variables for these services
- `NEWS_INGEST_SECRET` — protect the ingestion endpoint.
- `GNEWS_API_KEY` — optional GNews discovery provider.
- `NEWSAPI_API_KEY` — optional NewsAPI development/testing provider; check its plan's production-use terms before enabling.
- `PARTNER_API_KEY` — authenticate partner JSON requests.
- `OPENAI_API_KEY` — generate multilingual embeddings.
- `RAG_API_KEY` — authenticate RAG indexing and retrieval endpoints.
- `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, `EDITORIAL_NOTIFICATION_EMAIL` — invitation and subscriber email.

All API keys must be added to the new Vercel project as server-side Sensitive environment variables. Never add them to GitHub or any `NEXT_PUBLIC_*` variable.


## Community, mobile carousels and push notifications

- The founder community lives at `/community`; readers can create an account at `/community/join`.
- Community ideas, comments, likes, topic preferences, view counts and push subscriptions are stored in the dedicated Startup Media Neon database, not in public client-side storage.
- Follow the Firebase and Android setup checklist in [docs/COMMUNITY_AND_PUSH_SETUP.md](docs/COMMUNITY_AND_PUSH_SETUP.md).
- Approved RSS feeds, GNews and NewsAPI sources can be configured under `/admin/collections/news-sources`. The newsroom inbox receives headlines and short excerpts for editorial review; the site should link to the publisher's original article.
