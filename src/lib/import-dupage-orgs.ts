import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { canonicalCause, canonicalCauses } from "@/lib/causes";
import orgsData from "../../prisma/data/dupage-orgs.json";

/**
 * Additive import of the DuPage organizations in prisma/data/dupage-orgs.json.
 * Never deletes anything. Organizations whose exact name already exists are skipped,
 * so it is safe to run more than once. Same data as `npm run db:seed:demo` (orgs + opportunities only).
 */

const DEMO_MARKER = "[DEMO SEED]";
const DEMO_DOMAIN = "volunteermatch-demo.local";

type Opp = {
  title: string;
  description: string;
  requirements?: string;
  city: string;
  state: string;
  zipCode?: string;
  address?: string;
  minAge?: number;
  maxAge?: number;
  daysOfWeek?: string[];
  startTime?: string;
  endTime?: string;
  spotsAvailable?: number;
  categories: string[];
  skills?: string[];
  sourceUrl: string;
  latitude?: number;
  longitude?: number;
};
type Org = {
  name: string;
  description: string;
  mission?: string;
  website?: string;
  phone?: string;
  email?: string;
  address?: string;
  city: string;
  state: string;
  zipCode: string;
  latitude?: number;
  longitude?: number;
  causes: string[];
  orgType?: string;
  opportunities: Opp[];
  sourceNote: string;
};

// The listings are real, so visible text carries no marker. Where each one came from is
// recorded in the admin-only verification notes below.
const clean = (t: string) => t.replace(/\[DEMO SEED\]\s*/g, "").trim();

function slugify(name: string) {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "organization"
  );
}

async function uniqueSlug(name: string) {
  const base = slugify(name);
  for (let n = 0; n < 50; n++) {
    const candidate = n === 0 ? base : `${base}-${n}`;
    if (!(await prisma.organization.findUnique({ where: { slug: candidate } }))) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

async function ensureCategory(name: string) {
  const canon = canonicalCause(name);
  const found = await prisma.category.findUnique({ where: { name: canon } });
  if (found) return found.id;
  return (await prisma.category.create({ data: { name: canon } })).id;
}

async function ensureSkill(name: string) {
  const found = await prisma.skill.findUnique({ where: { name } });
  if (found) return found.id;
  return (await prisma.skill.create({ data: { name } })).id;
}

export async function importDupageOrgs() {
  const orgs = orgsData as unknown as Org[];
  let orgsCreated = 0;
  let orgsSkipped = 0;
  let oppsCreated = 0;

  for (const org of orgs) {
    if (await prisma.organization.findFirst({ where: { name: org.name } })) {
      orgsSkipped++;
      continue;
    }

    const slug = await uniqueSlug(org.name);
    const email = `seed+${slug}@${DEMO_DOMAIN}`;
    // Random, never-shown password: these are unclaimed public listings, not real logins.
    const password = randomBytes(24).toString("hex");
    const description = clean(org.description);

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: await bcrypt.hash(password, 10),
        name: `${org.name} (Demo)`,
        role: "ORGANIZATION",
        status: "ACTIVE",
        organization: {
          create: {
            name: org.name,
            slug,
            description,
            mission: org.mission || description,
            website: org.website || null,
            phone: org.phone || null,
            email: org.email || email,
            address: org.address || null,
            city: org.city,
            state: org.state,
            zipCode: org.zipCode,
            latitude: org.latitude ?? null,
            longitude: org.longitude ?? null,
            causes: JSON.stringify(canonicalCauses(org.causes)),
            orgType: org.orgType || "NONPROFIT",
            verificationStatus: "PENDING", // listed from public information; not yet verified
          },
        },
      },
      include: { organization: true },
    });
    const organizationId = user.organization!.id;

    await prisma.organizationMember.create({
      data: { organizationId, userId: user.id, role: "OWNER" },
    });
    await prisma.organizationVerification.create({
      data: {
        organizationId,
        status: "PENDING",
        website: org.website || null,
        officialEmail: email,
        address: org.address || null,
        missionExplain: org.mission || description,
        evidenceNotes: `${DEMO_MARKER} Imported from DuPage organization list: ${org.sourceNote}`,
        verificationNotes: `${DEMO_MARKER} Listed from public information; not yet verified by the organization or an admin`,
        reviewedAt: new Date(),
      },
    });
    orgsCreated++;

    for (const opp of org.opportunities) {
      const categoryIds = [];
      for (const c of opp.categories || []) categoryIds.push(await ensureCategory(c));
      const skillData = [];
      for (const s of opp.skills || []) skillData.push({ skillId: await ensureSkill(s), isRequired: false });

      await prisma.volunteerOpportunity.create({
        data: {
          organizationId,
          title: opp.title,
          description: `${clean(opp.description)}\n\nSource (public): ${opp.sourceUrl}`,
          requirements: opp.requirements ? clean(opp.requirements) : null,
          city: opp.city,
          state: opp.state,
          zipCode: opp.zipCode || org.zipCode,
          address: opp.address || org.address || null,
          latitude: opp.latitude ?? org.latitude ?? null,
          longitude: opp.longitude ?? org.longitude ?? null,
          minAge: opp.minAge ?? null,
          maxAge: opp.maxAge ?? null,
          daysOfWeek: opp.daysOfWeek ? JSON.stringify(opp.daysOfWeek) : null,
          startTime: opp.startTime || null,
          endTime: opp.endTime || null,
          spotsAvailable: opp.spotsAvailable ?? 10,
          status: "OPEN",
          categories: { create: categoryIds.map((categoryId) => ({ categoryId })) },
          requiredSkills: { create: skillData },
        },
      });
      oppsCreated++;
    }
  }

  return { total: orgs.length, orgsCreated, orgsSkipped, oppsCreated };
}
