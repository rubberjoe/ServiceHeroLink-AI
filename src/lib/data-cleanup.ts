import { prisma } from "@/lib/prisma";
import { canonicalCause, canonicalCauses } from "@/lib/causes";

/**
 * One-time, idempotent data fixes run on every deploy (scripts/db-deploy.ts).
 * They never delete a listing, organization or student.
 */

/**
 * Quick fix 1: the imported listings are real, but their visible text started with
 * "[DEMO SEED]", which made them look fake. Remove it from text people see. Where the data
 * came from stays recorded in the admin-only verification notes.
 */
export async function removeDemoMarkers() {
  const strip = (table: string, column: string) =>
    prisma.$executeRawUnsafe(
      `UPDATE "${table}" SET "${column}" = NULLIF(btrim(regexp_replace("${column}", '\\s*\\[DEMO SEED\\]\\s*', ' ', 'g')), '') WHERE "${column}" LIKE '%[DEMO SEED]%'`
    );
  const counts = await Promise.all([
    strip("VolunteerOpportunity", "description"),
    strip("VolunteerOpportunity", "requirements"),
    strip("Organization", "description"),
    strip("Category", "description"),
    strip("Skill", "description"),
    strip("StudentProfile", "bio"),
    strip("Application", "message"),
  ]);
  // A listing description is required; never leave one empty
  await prisma.$executeRawUnsafe(`UPDATE "VolunteerOpportunity" SET "description" = "title" WHERE "description" IS NULL`);
  return counts.reduce((a, b) => a + b, 0);
}

/**
 * Quick fix 3: merge category names that mean the same thing (Food Security → Food
 * Assistance, Arts → Arts & Culture, Sports/Recreation → Sports & Recreation, ...), so the
 * balance score and filters count one thing once.
 */
export async function canonicalizeCategories() {
  const cats = await prisma.category.findMany();
  let merged = 0;
  for (const cat of cats) {
    const target = canonicalCause(cat.name);
    if (target === cat.name) continue;
    const canon = await prisma.category.upsert({ where: { name: target }, update: {}, create: { name: target } });
    const links = await prisma.opportunityCategory.findMany({ where: { categoryId: cat.id } });
    for (const link of links) {
      const exists = await prisma.opportunityCategory.findUnique({
        where: { opportunityId_categoryId: { opportunityId: link.opportunityId, categoryId: canon.id } },
      });
      await prisma.opportunityCategory.delete({ where: { opportunityId_categoryId: { opportunityId: link.opportunityId, categoryId: cat.id } } });
      if (!exists) await prisma.opportunityCategory.create({ data: { opportunityId: link.opportunityId, categoryId: canon.id } });
    }
    await prisma.category.delete({ where: { id: cat.id } });
    merged++;
  }

  // Organization causes are stored as a JSON list of names. Imported ones also carried a
  // "DEMO_SEED" entry that showed up as a cause chip on organization pages; drop it.
  const orgs = await prisma.organization.findMany({ where: { causes: { not: null } }, select: { id: true, causes: true } });
  for (const o of orgs) {
    try {
      const list = JSON.parse(o.causes || "[]");
      if (!Array.isArray(list)) continue;
      const next = canonicalCauses(list.filter((x): x is string => typeof x === "string" && x !== "DEMO_SEED"));
      if (JSON.stringify(next) !== JSON.stringify(list)) {
        await prisma.organization.update({ where: { id: o.id }, data: { causes: JSON.stringify(next) } });
      }
    } catch {}
  }
  return merged;
}

/**
 * Age limits that are written in a listing's text but missing from its age fields, so the
 * age filter can use them: "Ages 14–15", "16+", "must be at least 16". A listing that asks
 * volunteers to drive gets a minimum of 18 if it gives no age. Only fills empty fields.
 */
export function agesFromText(text: string): { minAge: number | null; maxAge: number | null } {
  const t = text.replace(/[–—]/g, "-");
  const range = /\bages?\s*(1[3-9]|[2-9]\d)\s*(?:-|to)\s*(1[3-9]|[2-9]\d)\b/i.exec(t);
  if (range && Number(range[1]) <= Number(range[2])) return { minAge: Number(range[1]), maxAge: Number(range[2]) };
  const min =
    /\b(?:ages?|individuals|volunteers)\s*(1[3-9]|[2-9]\d)\s*\+/i.exec(t) ??
    // "at least 16" only when it's about age, not "lift at least 15 lbs"
    /\b(?:minimum age(?: of)?|(?:must|should) be(?: at least)?|at least)\s*(1[3-9]|[2-9]\d)(?=\s*(?:years?|yrs?|y\/o|to\b|or older|and older|\(|[.,;)]|$))/i.exec(t) ??
    /\b(1[3-9]|[2-9]\d)\s*(?:years? (?:old )?)?(?:and|or) (?:older|up)\b/i.exec(t);
  if (min) return { minAge: Number(min[1]), maxAge: null };
  if (/\b(?:drivers? needed|volunteer drivers?|valid driver'?s licen[cs]e|delivery drivers?|must (?:have a car|drive))\b/i.test(t)) return { minAge: 18, maxAge: null };
  return { minAge: null, maxAge: null };
}

export async function fillAgeLimits() {
  const rows = await prisma.volunteerOpportunity.findMany({
    where: { minAge: null },
    select: { id: true, title: true, description: true, requirements: true, maxAge: true },
  });
  let filled = 0;
  for (const r of rows) {
    const found = agesFromText([r.title, r.description, r.requirements].filter(Boolean).join(". "));
    if (found.minAge == null) continue;
    await prisma.volunteerOpportunity.update({
      where: { id: r.id },
      data: { minAge: found.minAge, ...(r.maxAge == null && found.maxAge != null ? { maxAge: found.maxAge } : {}) },
    });
    filled++;
  }
  return filled;
}

/**
 * Students saved before the exact ZIP table got the 3-digit-prefix point (a Glen Ellyn student
 * was placed in downtown Chicago). Move them to their ZIP's real center. Listings already have
 * real coordinates and are left alone.
 */
export async function fixStudentLocations() {
  const { ZIP5_COORDS } = await import("@/lib/matching");
  let fixed = 0;
  for (const [zip, c] of Object.entries(ZIP5_COORDS)) {
    fixed += await prisma.studentProfile.updateMany({
      where: {
        zipCode: zip,
        OR: [{ latitude: null }, { longitude: null }, { latitude: { lt: c.lat - 0.02 } }, { latitude: { gt: c.lat + 0.02 } }, { longitude: { lt: c.lng - 0.02 } }, { longitude: { gt: c.lng + 0.02 } }],
      },
      data: { latitude: c.lat, longitude: c.lng },
    }).then((r) => r.count);
  }
  return fixed;
}
