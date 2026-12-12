# Los Toneles — food-delivery & POS

Next.js 16 (App Router) + React 19 + Prisma 7 (PostgreSQL) + NextAuth v4.
Customer-facing storefront and menu, cart/checkout, admin POS register with
cash sessions, orders, stats dashboard, and an installable PWA.

## Prerequisites

- **Node.js 22.x** (see `engines` in `package.json`; Prisma 7 requires ≥20.19)
- PostgreSQL reachable via the env vars below (Vercel Postgres/Neon in production)

## Getting started

```bash
cp .env.example .env   # then fill in real values — never commit .env
npm ci                 # postinstall runs `prisma generate`
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Required environment variables

See `.env.example` for the full list. Highlights:

- `POSTGRES_PRISMA_URL` (pooled, runtime) and `POSTGRES_URL_NON_POOLING`
  (direct, used by the Prisma CLI via `prisma.config.ts`)
- `NEXTAUTH_SECRET`, `GOOGLE_ID`, `GOOGLE_SECRET` (Google OAuth)
- `BLOB_READ_WRITE_TOKEN` (Vercel Blob product-image uploads)
- `CRON_SECRET` — **required**: `/api/cron/cancel-orders` fails closed (500)
  when it is not set

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | development server |
| `npm run build` | `prisma generate` → generate `public/sw.js` → `next build` |
| `npm run start` | production server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit tests (`src/**/*.test.ts`) |

CI (`.github/workflows/ci.yml`) runs typecheck, lint, tests, and build on
every push to `remediation`/`Production`.

## Database

- Schema: `prisma/schema.prisma`; CLI config: `prisma.config.ts`
- Migrations: `prisma/migrations/` (squashed baseline as of Dec 2026;
  pre-baseline history archived in `docs/db/migrations-archive/`)
- Fresh database: `npx prisma migrate deploy`
- Existing production database: follow `docs/db/PROD-MIGRATION-RUNBOOK.md`

## Notes

- Order totals are **always recomputed server-side** from DB prices
  (`src/lib/order-lines.ts`); clients send ids/quantities/option titles only.
  Prices are tax-inclusive; money is handled in integer cents (`src/lib/money.ts`).
- All write endpoints validate input with Zod schemas in `src/lib/schemas/`.
- The service worker is generated at build time from
  `public/sw.template.js` (`scripts/generate-sw.mjs`) so each deploy gets a
  fresh cache namespace.
- Remediation plan & status: `docs/remediation/` (`STATE.md` first).
