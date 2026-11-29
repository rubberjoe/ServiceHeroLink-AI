# Deploying ServiceHeroLink AI

## Production URL

**Live site:** `https://serviceherolink-ai.onrender.com`

Set these on Render (**Build** and **Runtime**), then **redeploy**:

```text
NEXTAUTH_URL=https://serviceherolink-ai.onrender.com
NEXT_PUBLIC_APP_URL=https://serviceherolink-ai.onrender.com
APP_URL=https://serviceherolink-ai.onrender.com
NEXTAUTH_SECRET=<long random string>
DATABASE_URL=<your postgres url>
```

Verify: `GET https://serviceherolink-ai.onrender.com/api/health`

The site's own address comes from `RENDER_EXTERNAL_URL`, which Render sets for each service. If one of
the URL settings points at a different `*.onrender.com` name, `next.config.mjs` and `src/lib/app-url.ts`
replace it with the site's own address, so sign-in and links still work. Fixing the setting on Render is
still cleaner.

## Render deployment

1. Use PostgreSQL (`provider = "postgresql"` is already set in schema).
2. Env vars (set for **Build** and **Runtime** on Render):
   - `DATABASE_URL` — Postgres connection string
   - `NEXTAUTH_SECRET` — long random string (≥32 chars)
   - `NEXTAUTH_URL` — **canonical public URL** users use (custom domain preferred), e.g. `https://www.example.com` — **not** a hard-coded old service name
   - `NEXT_PUBLIC_APP_URL` — same canonical URL (embedded at **build** time; change requires redeploy)

   After changing URL env vars you **must** trigger a new deploy. Runtime-only changes do not update `NEXT_PUBLIC_*` values baked into the client bundle.

   Check config (safe): `GET /api/health` returns whether vars are set and the resolved hostname only.
3. **Build command (production with existing data):**
   ```bash
   npm install && npx prisma generate && npm run db:safe-push && npm run build
   ```
   `db:safe-push` runs:
   1. `scripts/prepare-org-slugs.ts` — backfills unique non-null slugs for existing orgs
   2. `prisma migrate deploy` — applies the idempotent migration that creates
      `Organization_slug_key` (UNIQUE) without dropping tables or deleting rows

   Do **not** use `prisma db push --force-reset` or `--accept-data-loss`.

4. Start: `npm run start`
5. Seed only on empty databases: `npx tsx prisma/seed.ts`

## Database migrations (production)

Production databases that were originally created with `prisma db push` are **baselined**
on first deploy via `scripts/db-deploy.ts`:

1. Detects existing `Organization` table
2. Marks `20250924120000_baseline` as already applied (does not re-create tables)
3. Runs `prepare-org-slugs.ts` to ensure unique non-null slugs
4. Runs `prisma migrate deploy` to apply only pending migrations (slug unique index)

Render build command:

```bash
npm install && npx prisma generate && npm run db:safe-push && npm run build
```

## Creating an admin (no Shell)

On Render → **Environment**, set:

- `ADMIN_EMAIL` — your email
- `ADMIN_PASSWORD` — at least 8 characters

Redeploy. The deploy script creates or promotes that user to `ADMIN`.

Then open `/login`, sign in, and go to `/admin`.

After it works, you can delete `ADMIN_PASSWORD` from Environment (optional) so the password is not kept in plain env vars.
