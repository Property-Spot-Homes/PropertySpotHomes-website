# Property Spot Homes Website

Web application for **Property Spot Homes Private Limited** (`propertyspothomes.com`, MahaRERA `A041242604001`), built for residential and commercial property discovery across the Palghar, Boisar, Virar, Nalasopara, Vasai, Naigaon, Mira-Bhayandar, and Andheri corridor in Maharashtra, India.

The site runs on Next.js 15 (App Router) and TypeScript, backed by Supabase (PostgreSQL + Auth), Cloudflare R2 media storage, and Cloudflare Workers via `@opennextjs/cloudflare`.

## Stack

- **Framework & UI**: Next.js 15 (`App Router`), React 18, TypeScript, Tailwind CSS, `lucide-react`
- **Validation & Visualization**: Zod v4, Leaflet (custom tile basemaps), Recharts
- **Database & Auth**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- **Media Storage**: Cloudflare R2 (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`)
- **AI Chat Assistant**: Cloudflare Workers AI (`@cf/meta/llama-3.3-70b-instruct-fp8-fast` with `@cf/meta/llama-3.2-3b-instruct` fallback)
- **Deployment Target**: Cloudflare Workers (`@opennextjs/cloudflare` + `wrangler`) with Durable Objects cache (`DOQueueHandler`, `DOShardedTagCache`) and R2 incremental cache

## Features

- **Property & Project Discovery (`/`, `/buy`, `/rent`, `/properties-in-[slug]`)**: Filter listings by locality, budget, property category (`Apartment`, `Row House`, `Bungalow`, `Plot`, `Commercial`, `Shop`), configuration, and possession status.
- **Project & Unit Pages (`/projects/[slug]`, `/property/[slug]`)**: Multi-configuration switcher, categorized photo galleries, floor plans, brochure downloads, video walkthrough embeds/uploads with effective-media inheritance, and lead enquiry submission.
- **Member Access Control**: Corporate and informational pages (`/about`, `/careers`, `/contact`, `/blog`, `/help`) remain public, while unit pricing, carpet areas, galleries, MahaRERA IDs, coordinates, `/api/properties` raw attributes, and `/api/chat` require a signed-in Supabase session.
- **Localities & Price Insights (`/localities`, `/price-insights/[locality]`)**: Locality directory plus locality asking-price histograms, price trends, rental supply, heatmaps, and developer activity (toggled from the admin panel).
- **Careers & Help Desk (`/careers`, `/careers/[id]`, `/help`, `/profile`)**: Job details, PDF/image resume submission (`POST /api/careers/apply`), member profile settings, saved properties, and support tickets.
- **Admin Dashboard (`/admin/*`)**: Role-verified console (`owner`, `editor`, `admin`) for managing projects, properties, developers, localities, enquiries, careers, blog posts, CMS pages, market insights, users, and site settings.

## Repository Layout

```text
src/
  app/
    (public routes)    /, /buy, /rent, /localities, /projects/[slug], /property/[slug],
                       /properties-in-[slug], /price-insights/[locality], /about,
                       /about/directors/[slug], /blog, /blog/[slug], /careers, /careers/[id],
                       /contact, /help, /profile, /login, /register, /auth/reset-password
    admin/             Role-protected admin workspace (/admin/dashboard, projects, properties,
                       enquiries, developers, localities, blog, pages, insights, settings, users)
    api/               REST handlers (/api/properties, /api/chat, /api/careers/apply,
                       /api/profile/avatar, /api/insights/[locality]/*, /api/cron/price-snapshots,
                       /api/admin/*)
  components/          Feature and shared UI components
  lib/                 Server queries, Zod schemas, SEO metadata, R2 helpers, chat retrieval, tests
  utils/supabase/      Browser, SSR, public, middleware, and admin-verified Supabase clients
public/                Static brand assets, icons, Open Graph image, fallback imagery
custom-worker.ts       Cloudflare Worker entrypoint (HTTP handler + scheduled weekly cron trigger)
open-next.config.ts    OpenNext Cloudflare R2 and Durable Objects cache configuration
wrangler.jsonc         Wrangler bindings, Durable Objects, cron schedule, and production vars
```

> **Note on `.gitignore`:** Environment files (`.env*`, `.dev.vars*`), internal planning docs (`/docs/`), SQL migrations/seeds (`/supabase/`), utility scripts (`/scripts/`), root audit reports, and agent configs (`/.agents/`) are excluded from Git tracking. Keep `.env.example` and `.dev.vars.example` tracked for onboarding.

## Local Setup

### Prerequisites

- Node.js `>= 20` and `npm`
- A Supabase project configured with the application schema and storage/auth settings
- A Cloudflare R2 bucket and API credentials (for property, blog, resume, and avatar uploads)

### Installation

1. Clone the repository and install dependencies:

   ```bash
   npm install
   ```

2. Create local environment files from the templates:

   ```bash
   cp .env.example .env.local
   cp .dev.vars.example .dev.vars
   ```

3. Fill in `.env.local` (for Next.js dev/build) and `.dev.vars` (for Wrangler / Cloudflare local preview).

4. Start the development server:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`.

## Environment Variables

Refer to [.env.example](./.env.example) and [.dev.vars.example](./.dev.vars.example) for templates.

| Variable | Purpose | Required |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Yes |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public Supabase client key (`sb_publishable_*` or anon JWT) | Yes |
| `SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase elevated key | Yes (server) |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Cloudflare R2 S3 credentials | Yes (uploads) |
| `R2_BUCKET_NAME`, `NEXT_PUBLIC_R2_PUBLIC_URL` | R2 bucket name and public CDN base URL | Yes (uploads) |
| `NEXT_PUBLIC_MAP_TILE_URL`, `NEXT_PUBLIC_MAP_ATTRIBUTION` | Leaflet basemap tile template & attribution | Production |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_AI_API_TOKEN`, `CLOUDFLARE_AI_MODEL` | Cloudflare Workers AI chat credentials & model ID | For `/api/chat` |
| `CLOUDFLARE_AI_GATEWAY_TOKEN` | Optional Cloudflare AI Gateway bearer token | Optional |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_*`) | Shared sliding-window rate limiter store (falls back to in-memory) | Optional |
| `CRON_SECRET` | Bearer secret protecting `GET /api/cron/price-snapshots` | Production cron |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin (defaults to `https://propertyspothomes.com`) | Optional |
| `NEXT_PUBLIC_GA4_MEASUREMENT_ID` | Google Analytics 4 measurement ID | Optional |
| `NEXT_PUBLIC_ENQUIRY_EMAIL`, `NEXT_PUBLIC_NEWSLETTER_EMAIL`, `NEXT_PUBLIC_SUPPORT_EMAIL` | Notification address metadata | Optional |
| `INSIGHTS_API_KEY` | External market-insights provider credential | Optional |

### Map Tile Providers (Production)

The Property Rates Heatmap uses Leaflet and reads basemap settings from `NEXT_PUBLIC_MAP_TILE_URL` and `NEXT_PUBLIC_MAP_ATTRIBUTION`. In local development only, an unset tile URL falls back to `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`. Set an explicit commercial/free-tier provider in production:

- **CARTO Basemaps**:
  - `NEXT_PUBLIC_MAP_TILE_URL="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"`
  - `NEXT_PUBLIC_MAP_ATTRIBUTION="&copy; OpenStreetMap contributors &copy; CARTO"`
- **MapTiler Cloud**:
  - `NEXT_PUBLIC_MAP_TILE_URL="https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=YOUR_KEY"`
  - `NEXT_PUBLIC_MAP_ATTRIBUTION="&copy; MapTiler &copy; OpenStreetMap contributors"`
- **Stadia Maps**:
  - `NEXT_PUBLIC_MAP_TILE_URL="https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png?api_key=YOUR_KEY"`
  - `NEXT_PUBLIC_MAP_ATTRIBUTION="&copy; Stadia Maps &copy; OpenMapTiles &copy; OpenStreetMap contributors"`
- **Jawg Maps**:
  - `NEXT_PUBLIC_MAP_TILE_URL="https://tile.jawg.io/jawg-light/{z}/{x}/{y}{r}.png?access-token=YOUR_TOKEN"`
  - `NEXT_PUBLIC_MAP_ATTRIBUTION="&copy; JawgMaps &copy; OpenStreetMap contributors"`
- **Protomaps**: Self-host a `.pmtiles` archive in Cloudflare R2.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start local Next.js development server |
| `npm run build` | Build Next.js production bundle |
| `npm run start` | Serve production build locally with `next start` |
| `npm run lint` | Run ESLint via `next lint` |
| `npm test` | Run unit & integration tests with Node's native test runner (`node --test`) |
| `npm run preview` | Build OpenNext Cloudflare bundle and preview locally with Wrangler |
| `npm run cf:build` | Build OpenNext Cloudflare output (`.open-next/`) without deploying |
| `npm run cf:deploy` | Deploy an already-built `.open-next/` bundle to Cloudflare Workers |
| `npm run deploy` | Build and deploy Worker to Cloudflare (`opennextjs-cloudflare deploy`) |
| `npm run cf-typegen` | Generate `cloudflare-env.d.ts` from `wrangler.jsonc` |

## Cloudflare Workers Deployment

- **Workers Builds (Git CI) settings**: In Cloudflare Dashboard (`Workers & Pages -> Settings -> Build`), set:
  - **Build command**: `npm run cf:build` (must run `opennextjs-cloudflare build`, not just `next build`)
  - **Deploy command**: `npm run cf:deploy` (or keep `npx wrangler deploy`, which automatically delegates to `opennextjs-cloudflare deploy` once `.open-next/` exists)
  - Alternatively, leave **Build command** empty and set **Deploy command** to `npm run deploy`.

- **Entrypoint**: [custom-worker.ts](./custom-worker.ts) forwards HTTP requests to `.open-next/worker.js` and exposes the scheduled cron handler (`0 3 * * 1`) for weekly price snapshot updates at `/api/cron/price-snapshots`.
- **Bindings**: [wrangler.jsonc](./wrangler.jsonc) defines the `NEXT_INC_CACHE_R2_BUCKET` R2 binding, `DOQueueHandler` / `DOShardedTagCache` Durable Objects, `ASSETS`, and `IMAGES`.
- **Secrets**: Upload sensitive variables (`SUPABASE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `CLOUDFLARE_AI_API_TOKEN`, `CRON_SECRET`, etc.) via `wrangler secret put` or the Cloudflare Dashboard rather than committing them to `wrangler.jsonc`.

## License

Copyright (c) 2026 Property Spot Homes Private Limited. All rights reserved. See [LICENSE](./LICENSE).
