/**
 * Safe production backfill for Organization.slug.
 *
 * Runs BEFORE `prisma migrate deploy`, which applies the unique index.
 *
 * - Does NOT delete or reset data
 * - Does NOT use --accept-data-loss / --force-reset
 * - Adds nullable slug column if missing (PostgreSQL)
 * - Assigns a deterministic unique slug to every organization
 * - Resolves name collisions with -1, -2, ... suffixes
 * - Safe to run repeatedly (idempotent)
 *
 * The unique constraint itself is created by:
 *   prisma/migrations/20250924200000_organization_slug_unique
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function slugify(name: string): string {
  const s = String(name || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
  return s || "organization";
}

function isPostgres(): boolean {
  const url = process.env.DATABASE_URL || "";
  return url.startsWith("postgres");
}

async function ensureSlugColumn() {
  if (!isPostgres()) {
    // SQLite: try add column; ignore if exists
    try {
      await prisma.$executeRawUnsafe(
        `ALTER TABLE "Organization" ADD COLUMN "slug" TEXT`
      );
      console.log("[prepare-org-slugs] Added Organization.slug column (sqlite)");
    } catch {
      // column likely already exists
    }
    return;
  }

  await prisma.$executeRawUnsafe(`
    ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "slug" TEXT;
  `);
  console.log("[prepare-org-slugs] Ensured Organization.slug column exists (postgres)");
}

async function loadOrganizations(): Promise<
  Array<{ id: string; name: string; slug: string | null }>
> {
  // Raw query so this works even before Prisma client schema fully matches DB
  return prisma.$queryRawUnsafe(
    `SELECT id, name, slug FROM "Organization"`
  );
}

async function main() {
  console.log("[prepare-org-slugs] Starting safe slug backfill...");

  if (!process.env.DATABASE_URL) {
    console.error("[prepare-org-slugs] DATABASE_URL is not set");
    process.exit(1);
  }

  await ensureSlugColumn();

  const orgs = await loadOrganizations();
  console.log(`[prepare-org-slugs] Found ${orgs.length} organization(s)`);

  if (orgs.length === 0) {
    console.log("[prepare-org-slugs] No organizations to backfill");
    return;
  }

  // Track reserved slugs (case-sensitive as stored)
  const reserved = new Set<string>();

  // First pass: keep existing valid unique non-empty slugs
  for (const org of orgs) {
    const s = (org.slug || "").trim();
    if (s && !reserved.has(s)) {
      reserved.add(s);
    }
  }

  // Second pass: assign missing or duplicate slugs
  for (const org of orgs) {
    const current = (org.slug || "").trim();
    const isDuplicate =
      current &&
      orgs.filter((o) => (o.slug || "").trim() === current).length > 1;
    const needsSlug = !current || isDuplicate;

    if (!needsSlug) {
      continue;
    }

    // If duplicate, only rewrite orgs after the first occurrence
    if (isDuplicate) {
      const first = orgs.find((o) => (o.slug || "").trim() === current);
      if (first && first.id === org.id) {
        reserved.add(current);
        continue; // keep first owner's slug
      }
    }

    const base = slugify(org.name);
    let candidate = base;
    let n = 0;
    while (reserved.has(candidate)) {
      n += 1;
      candidate = `${base}-${n}`;
    }

    // Deterministic fallback using short id if somehow still colliding
    if (reserved.has(candidate)) {
      candidate = `${base}-${org.id.slice(-6).toLowerCase()}`;
    }

    reserved.add(candidate);

    // Slug is [a-z0-9-] only; id is cuid — safe to interpolate after validation
    if (!/^[a-z0-9-]+$/.test(candidate)) {
      throw new Error(`Invalid slug candidate: ${candidate}`);
    }
    if (!/^[a-z0-9]+$/i.test(org.id)) {
      throw new Error(`Invalid org id: ${org.id}`);
    }
    await prisma.$executeRawUnsafe(
      `UPDATE "Organization" SET "slug" = '${candidate}' WHERE "id" = '${org.id}'`
    );

    console.log(
      `[prepare-org-slugs] Set slug "${candidate}" for org ${org.id} (${org.name})`
    );
  }

  // Verify uniqueness
  const after = await loadOrganizations();
  const slugs = after.map((o) => (o.slug || "").trim());
  const empty = slugs.filter((s) => !s);
  const seen = new Set<string>();
  const dupes: string[] = [];
  for (const s of slugs) {
    if (!s) continue;
    if (seen.has(s)) dupes.push(s);
    seen.add(s);
  }

  if (empty.length > 0) {
    throw new Error(
      `[prepare-org-slugs] ${empty.length} organization(s) still missing slug`
    );
  }
  if (dupes.length > 0) {
    throw new Error(
      `[prepare-org-slugs] Duplicate slugs remain: ${dupes.join(", ")}`
    );
  }

  console.log(
    `[prepare-org-slugs] Success: ${after.length} organization(s) have unique slugs`
  );
}

main()
  .catch((e) => {
    console.error("[prepare-org-slugs] Failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
