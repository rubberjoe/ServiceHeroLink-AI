/**
 * Production-safe database deploy for VolunteerMatch.
 *
 * Handles two cases:
 *
 * A) EXISTING production DB (created with prisma db push, has tables, no migration history)
 *    1. Mark baseline migration as already applied (no SQL re-run)
 *    2. Backfill unique Organization.slug values
 *    3. migrate deploy → applies only the slug unique migration
 *
 * B) FRESH empty database
 *    1. migrate deploy → creates full schema (baseline) + unique index
 *    2. prepare-org-slugs is a no-op (no orgs yet)
 *
 * Never resets, truncates, or deletes application data.
 */
import { execSync } from "child_process";
import { PrismaClient } from "@prisma/client";

const BASELINE = "20250924120000_baseline";
const prisma = new PrismaClient();

async function bootstrapAdmin() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";

  if (!email || !password) {
    console.log(
      "[db-deploy] ADMIN_EMAIL / ADMIN_PASSWORD not set — skipping admin bootstrap"
    );
    return;
  }

  if (password.length < 8) {
    console.warn(
      "[db-deploy] ADMIN_PASSWORD is shorter than 8 characters — skipping admin bootstrap"
    );
    return;
  }

  const bcryptMod = await import("bcryptjs");
  const hashFn =
    typeof bcryptMod.hash === "function"
      ? bcryptMod.hash
      : (bcryptMod as { default: { hash: typeof bcryptMod.hash } }).default.hash;
  const passwordHash = await hashFn(password, 12);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    await prisma.user.update({
      where: { email },
      data: {
        role: "ADMIN",
        status: "ACTIVE",
        passwordHash,
        name: existing.name || "VolunteerMatch Admin",
      },
    });
    console.log(`[db-deploy] Admin user updated: ${email}`);
  } else {
    await prisma.user.create({
      data: {
        email,
        passwordHash,
        name: "VolunteerMatch Admin",
        role: "ADMIN",
        status: "ACTIVE",
      },
    });
    console.log(`[db-deploy] Admin user created: ${email}`);
  }
}


function run(cmd: string) {
  console.log(`[db-deploy] $ ${cmd}`);
  execSync(cmd, { stdio: "inherit", env: process.env });
}

async function tableExists(table: string): Promise<boolean> {
  const rows = await prisma.$queryRawUnsafe<Array<{ exists: boolean }>>(
    `SELECT EXISTS (
       SELECT 1 FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = $1
     ) AS exists`,
    table
  );
  return !!rows[0]?.exists;
}

async function migrationApplied(name: string): Promise<boolean> {
  const hasTable = await tableExists("_prisma_migrations");
  if (!hasTable) return false;
  const rows = await prisma.$queryRawUnsafe<Array<{ c: bigint }>>(
    `SELECT COUNT(*)::bigint AS c FROM "_prisma_migrations" WHERE "migration_name" = $1`,
    name
  );
  return Number(rows[0]?.c || 0) > 0;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("[db-deploy] DATABASE_URL is required");
    process.exit(1);
  }

  const hasOrganization = await tableExists("Organization");
  console.log(`[db-deploy] Organization table exists: ${hasOrganization}`);

  if (hasOrganization) {
    // Existing production-style database
    const baselineDone = await migrationApplied(BASELINE);
    if (!baselineDone) {
      console.log(
        `[db-deploy] Baselining existing database: marking ${BASELINE} as already applied`
      );
      // Official Prisma baseline for non-empty DBs without migration history
      run(`npx prisma migrate resolve --applied ${BASELINE}`);
    } else {
      console.log(`[db-deploy] Baseline ${BASELINE} already recorded`);
    }

    // Ensure unique non-null slugs before unique index migration
    console.log("[db-deploy] Running prepare-org-slugs...");
    run(`npx tsx scripts/prepare-org-slugs.ts`);
  } else {
    console.log(
      "[db-deploy] Empty database detected — migrate deploy will create schema from baseline"
    );
  }

  console.log("[db-deploy] Running prisma migrate deploy...");
  run(`npx prisma migrate deploy`);

  // Optional: create/promote admin from env (no Shell required)
  await bootstrapAdmin();

  // Add the DuPage County organizations + opportunities (additive, skips names that
  // already exist, never deletes). Set SKIP_DUPAGE_IMPORT=true to turn this off.
  // A failure here is logged but never fails the deploy.
  if (process.env.SKIP_DUPAGE_IMPORT === "true") {
    console.log("[db-deploy] SKIP_DUPAGE_IMPORT=true — skipping DuPage organization import");
  } else {
    try {
      const { importDupageOrgs } = await import("../src/lib/import-dupage-orgs");
      const r = await importDupageOrgs();
      console.log(
        `[db-deploy] DuPage import: ${r.orgsCreated} organizations added (${r.oppsCreated} opportunities), ${r.orgsSkipped} already existed`
      );
    } catch (e) {
      console.warn("[db-deploy] DuPage import failed (deploy continues):", e);
    }
  }

  // Data fixes + the AI pipeline. Each step is safe to repeat and never fails the deploy.
  //  - remove "[DEMO SEED]" from text people see, merge duplicate category names
  //  - tag every listing with the career skills it builds (AI when ANTHROPIC_API_KEY is set,
  //    keyword rules otherwise; keyword-only listings are upgraded once the key is added)
  //  - embed listings for meaning-based matching (also downloads the model into .models/)
  const steps: [string, () => Promise<unknown>][] = [
    ["Remove demo markers", async () => (await import("../src/lib/data-cleanup")).removeDemoMarkers()],
    ["Merge duplicate categories", async () => (await import("../src/lib/data-cleanup")).canonicalizeCategories()],
    ["Fill age limits from listing text", async () => (await import("../src/lib/data-cleanup")).fillAgeLimits()],
    ["Fix student locations from exact ZIPs", async () => (await import("../src/lib/data-cleanup")).fixStudentLocations()],
    ["Tag listing skills", async () => (await import("../src/lib/skill-tagger")).tagAllListings()],
    ["Embed listings", async () => (await import("../src/lib/embeddings")).embedAllListings()],
    ["Train demand model (if missing or a week old)", async () => {
      const { trained, report } = await (await import("../src/lib/demand")).ensureDemandModel();
      return trained ? `trained on ${report.dataSource} data: ${report.chosen}, test MAE ${report.candidates.find((c) => c.name === report.chosen && c.params === report.chosenParams)?.testMAE}` : "up to date";
    }],
  ];
  for (const [label, step] of steps) {
    try {
      const t0 = Date.now();
      const r = await step();
      console.log(`[db-deploy] ${label}: ${JSON.stringify(r)} (${Math.round((Date.now() - t0) / 1000)}s)`);
    } catch (e) {
      console.warn(`[db-deploy] ${label} failed (deploy continues):`, e);
    }
  }

  // Opt-in: demo students (name@student.edu / CHANGE_ME_student). Set SEED_DEMO_STUDENTS=true to run.
  if (process.env.SEED_DEMO_STUDENTS === "true") {
    try {
      const { seedDemoStudents } = await import("../src/lib/seed-demo-students");
      const r = await seedDemoStudents();
      console.log(`[db-deploy] Demo students: ${r.created} created, ${r.skipped} existed, ${r.registrations} registrations added`);
    } catch (e) {
      console.warn("[db-deploy] Demo student seeding failed (deploy continues):", e);
    }
  }

  console.log("[db-deploy] Database deploy complete");
}

main()
  .catch((e) => {
    console.error("[db-deploy] Failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
