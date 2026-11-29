/**
 * VolunteerMatch — DuPage County, Illinois DEMO / SEED DATA
 * ========================================================
 * SAFE / IDEMPOTENT seed script. Does NOT:
 *   - truncate tables
 *   - delete existing users, organizations, or opportunities
 *   - reset the database
 *
 * Identifies its own records via stable emails / slugs:
 *   - Students:  *.student.seed@volunteermatch-demo.local
 *   - Orgs:      seed+{slug}@volunteermatch-demo.local
 *   - Admin:     admin.seed@volunteermatch-demo.local
 *   - Orgs/opps descriptions include marker: [DEMO SEED]
 *
 * Demo student password (all students): CHANGE_ME_seed_student
 * Demo org accounts get random passwords (unclaimed listings); reset via an admin if needed.
 *
 * Run explicitly (never on every deploy):
 *   npx tsx prisma/seed-dupage-demo.ts
 *   npm run db:seed:demo
 *
 * Sources: official org websites and public volunteer pages (listed per org).
 */

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import orgsData from "./data/dupage-orgs.json";

const prisma = new PrismaClient();

const DEMO_MARKER = "[DEMO SEED]";
const STUDENT_PASSWORD = "CHANGE_ME_seed_student";
const STUDENT_DOMAIN = "volunteermatch-demo.local";

function slugify(name: string): string {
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

function normalizeOrgPassword(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/['']/g, "")
      .replace(/[^a-z0-9]/g, "") + "123"
  );
}

function seedOrgEmail(slug: string): string {
  return `seed+${slug}@${STUDENT_DOMAIN}`;
}

type OppSeed = {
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

type OrgSeed = {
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
  opportunities: OppSeed[];
  sourceNote: string;
};

/** DuPage-area organizations and their volunteer opportunities. */
// Organization data lives in prisma/data/dupage-orgs.json (editable by hand or with
// org-editor.html in the project root). The demo marker is added if it was removed.
const withMarker = (text: string) =>
  text.includes(DEMO_MARKER) ? text : `${DEMO_MARKER} ${text}`;

const ORGS: OrgSeed[] = (orgsData as unknown as OrgSeed[]).map((o) => ({
  ...o,
  description: withMarker(o.description),
  opportunities: o.opportunities.map((opp) => ({
    ...opp,
    description: withMarker(opp.description),
  })),
}));


const FIRST_NAMES = [
  "Alex", "Tim", "Jeff", "Mike", "Sam", "Chris", "Jake", "Ben", "Ryan", "Ethan",
  "Noah", "Liam", "Daniel", "Matt", "Andrew", "Josh", "Tyler", "Nathan", "Adam", "Dylan",
  "Luke", "Owen", "Jack", "Max", "Evan", "Aiden", "Connor", "Brandon", "Logan", "Mason",
  "Jordan", "Casey", "Riley", "Taylor", "Morgan", "Avery", "Quinn", "Reese", "Skyler", "Cameron",
  "Harper", "Parker", "Drew", "Jamie", "Kelly", "Pat", "Robin", "Sidney", "Tracy", "Devon",
  "Charlie", "Frankie", "Joey", "Tommy", "Bobby", "Ricky", "Johnny", "Billy", "Eddie", "Andy",
];

const LAST_NAMES = [
  "Harper", "Brooks", "Coleman", "Foster", "Griffin", "Hayes", "Jenkins", "Keller", "Lawson", "Meyer",
  "Nolan", "Owens", "Porter", "Reed", "Sutton", "Tucker", "Vaughn", "Walsh", "York", "Zimmerman",
  "Bennett", "Carter", "Diaz", "Ellis", "Ford", "Gibson", "Hunt", "Ingram", "Jones", "King",
  "Lane", "Moore", "Nelson", "Ortiz", "Price", "Quinn", "Ross", "Sanders", "Turner", "Underwood",
];

const ZIP_CITIES: { city: string; zip: string; lat: number; lng: number }[] = [
  { city: "Glen Ellyn", zip: "60137", lat: 41.8775, lng: -88.0670 },
  { city: "Wheaton", zip: "60187", lat: 41.8660, lng: -88.1070 },
  { city: "Naperville", zip: "60540", lat: 41.7508, lng: -88.1535 },
  { city: "Lombard", zip: "60148", lat: 41.8800, lng: -88.0078 },
  { city: "Downers Grove", zip: "60515", lat: 41.8089, lng: -88.0112 },
  { city: "Elmhurst", zip: "60126", lat: 41.8995, lng: -87.9403 },
  { city: "Lisle", zip: "60532", lat: 41.8010, lng: -88.0740 },
  { city: "Carol Stream", zip: "60188", lat: 41.9125, lng: -88.1348 },
  { city: "Woodridge", zip: "60517", lat: 41.7469, lng: -88.0503 },
  { city: "Hinsdale", zip: "60521", lat: 41.8009, lng: -87.9370 },
];

async function ensureCategory(name: string): Promise<string> {
  const existing = await prisma.category.findUnique({ where: { name } });
  if (existing) return existing.id;
  const created = await prisma.category.create({
    data: { name, description: `${DEMO_MARKER} category` },
  });
  return created.id;
}

async function ensureSkill(name: string): Promise<string> {
  const existing = await prisma.skill.findUnique({ where: { name } });
  if (existing) return existing.id;
  const created = await prisma.skill.create({
    data: { name, description: `${DEMO_MARKER} skill` },
  });
  return created.id;
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = slugify(base);
  let n = 0;
  while (true) {
    const candidate = n === 0 ? slug : `${slug}-${n}`;
    const found = await prisma.organization.findUnique({ where: { slug: candidate } });
    if (!found) return candidate;
    // If existing org is our seed (email pattern), reuse
    const owner = await prisma.user.findFirst({
      where: { organization: { slug: candidate }, email: { contains: `@${STUDENT_DOMAIN}` } },
    });
    if (owner) return candidate;
    n++;
    if (n > 50) return `${slug}-${Date.now().toString(36)}`;
  }
}

async function seedAdmin() {
  const email = `admin.seed@${STUDENT_DOMAIN}`;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`  Admin already exists: ${email}`);
    return;
  }
  // A fresh random password each time (never a fixed one written in the code)
  const password = randomBytes(12).toString("base64url");
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.create({
    data: {
      email,
      passwordHash,
      name: "Demo Admin",
      role: "ADMIN",
      status: "ACTIVE",
    },
  });
  console.log(`  Created demo admin: ${email} / ${password} (shown once; save it now)`);
}

async function seedStudents(count: number) {
  const passwordHash = await bcrypt.hash(STUDENT_PASSWORD, 12);
  let created = 0;
  let skipped = 0;
  for (let i = 0; i < count; i++) {
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[i % LAST_NAMES.length];
    const email = `${first.toLowerCase()}.${last.toLowerCase()}.student.seed.${i}@${STUDENT_DOMAIN}`;
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      skipped++;
      continue;
    }
    const loc = ZIP_CITIES[i % ZIP_CITIES.length];
    const interests = ["Community Service", "Education", "Environment", "Animals", "Food Assistance"];
    const picked = interests.slice(0, 2 + (i % 3));
    await prisma.user.create({
      data: {
        email,
        passwordHash,
        name: `${first} ${last}`,
        role: "STUDENT",
        status: "ACTIVE",
        studentProfile: {
          create: {
            age: 16 + (i % 10),
            zipCode: loc.zip,
            city: loc.city,
            state: "IL",
            latitude: loc.lat,
            longitude: loc.lng,
            travelDistance: 10 + (i % 20),
            bio: `${DEMO_MARKER} Fictional student demo account for VolunteerMatch testing. Not a real person.`,
            interests: JSON.stringify(picked),
            skills: JSON.stringify(["Teamwork", "Communication"].slice(0, 1 + (i % 2))),
            preferredCategories: JSON.stringify(picked),
            availableDays: JSON.stringify(["Saturday", "Sunday", "Wednesday"].slice(0, 2 + (i % 2))),
            availableTimes: JSON.stringify({ Saturday: ["morning", "afternoon"], Sunday: ["afternoon"] }),
          },
        },
      },
    });
    created++;
  }
  console.log(`  Students created: ${created}, skipped (already exist): ${skipped}`);
  return created;
}

async function seedOrganizations() {
  let orgsCreated = 0;
  let orgsSkipped = 0;
  let oppsCreated = 0;
  let oppsSkipped = 0;

  for (const org of ORGS) {
    const baseSlug = slugify(org.name);
    const email = seedOrgEmail(baseSlug);

    // Idempotent: skip if seed email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
      include: { organization: true },
    });

    let organizationId: string;
    let slug: string;

    if (existingUser?.organization) {
      organizationId = existingUser.organization.id;
      slug = existingUser.organization.slug;
      orgsSkipped++;
      console.log(`  Org exists: ${org.name} (${slug})`);
    } else if (existingUser && !existingUser.organization) {
      // Unusual — user without org; skip to avoid damage
      console.warn(`  Skip ${email}: user exists without organization`);
      orgsSkipped++;
      continue;
    } else {
      slug = await uniqueSlug(org.name);
      // Ensure slug unique email if slug adjusted
      const finalEmail = seedOrgEmail(slug);
      const passwordHash = await bcrypt.hash(randomBytes(24).toString("hex"), 12); // random: unclaimed listing

      const user = await prisma.user.create({
        data: {
          email: finalEmail,
          passwordHash,
          name: `${org.name} (Demo)`,
          role: "ORGANIZATION",
          status: "ACTIVE",
          organization: {
            create: {
              name: org.name,
              slug,
              description: org.description,
              mission: org.mission || org.description,
              website: org.website || null,
              phone: org.phone || null,
              email: org.email || finalEmail,
              address: org.address || null,
              city: org.city,
              state: org.state,
              zipCode: org.zipCode,
              latitude: org.latitude ?? null,
              longitude: org.longitude ?? null,
              causes: JSON.stringify([...org.causes, "DEMO_SEED"]),
              orgType: org.orgType || "NONPROFIT",
              verificationStatus: "PENDING",
            },
          },
        },
        include: { organization: true },
      });

      organizationId = user.organization!.id;

      await prisma.organizationMember.upsert({
        where: {
          organizationId_userId: {
            organizationId,
            userId: user.id,
          },
        },
        create: {
          organizationId,
          userId: user.id,
          role: "OWNER",
        },
        update: {},
      });

      await prisma.organizationVerification.create({
        data: {
          organizationId,
          status: "PENDING",
          website: org.website || null,
          officialEmail: finalEmail,
          address: org.address || null,
          missionExplain: org.mission || org.description,
          evidenceNotes: `${DEMO_MARKER} Seeded from public sources: ${org.sourceNote}`,
          verificationNotes: `${DEMO_MARKER} Listed from public information; not yet verified`,
          reviewedAt: new Date(),
        },
      });

      orgsCreated++;
      console.log(`  Org created: ${org.name} → ${finalEmail} (random password; unclaimed listing)`);
    }

    // Opportunities — idempotent by title + organizationId
    for (const opp of org.opportunities) {
      const existingOpp = await prisma.volunteerOpportunity.findFirst({
        where: {
          organizationId,
          title: opp.title,
        },
      });
      if (existingOpp) {
        oppsSkipped++;
        continue;
      }

      const categoryIds: string[] = [];
      for (const c of opp.categories) {
        categoryIds.push(await ensureCategory(c));
      }
      const skillData: { skillId: string; isRequired: boolean }[] = [];
      for (const s of opp.skills || []) {
        skillData.push({ skillId: await ensureSkill(s), isRequired: false });
      }

      const desc = `${opp.description}\n\nSource (public): ${opp.sourceUrl}\n${DEMO_MARKER}`;

      await prisma.volunteerOpportunity.create({
        data: {
          organizationId,
          title: opp.title,
          description: desc,
          requirements: opp.requirements
            ? `${opp.requirements}\n${DEMO_MARKER}`
            : `${DEMO_MARKER}`,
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
          categories: {
            create: categoryIds.map((categoryId) => ({ categoryId })),
          },
          requiredSkills: {
            create: skillData,
          },
        },
      });
      oppsCreated++;
    }
  }

  return { orgsCreated, orgsSkipped, oppsCreated, oppsSkipped };
}


async function seedDemoShifts() {
  // Idempotent: create sample shifts for first few seed orgs that have OPEN opps
  const seedOrgs = await prisma.organization.findMany({
    where: {
      user: { email: { endsWith: "@volunteermatch-demo.local" } },
    },
    include: {
      opportunities: { where: { status: "OPEN" }, take: 1 },
    },
    take: 5,
  });

  const students = await prisma.studentProfile.findMany({
    where: { user: { email: { endsWith: "@volunteermatch-demo.local" } } },
    take: 10,
  });

  let shiftsCreated = 0;
  let assignsCreated = 0;

  for (const org of seedOrgs) {
    const opp = org.opportunities[0];
    if (!opp) continue;

    const existing = await prisma.shift.findFirst({
      where: { opportunityId: opp.id, title: "Morning Volunteer Shift" },
    });
    if (existing) continue;

    const nextSat = new Date();
    nextSat.setUTCDate(nextSat.getUTCDate() + ((6 - nextSat.getUTCDay() + 7) % 7 || 7));
    nextSat.setUTCHours(0, 0, 0, 0);

    const shift = await prisma.shift.create({
      data: {
        opportunityId: opp.id,
        title: "Morning Volunteer Shift",
        date: nextSat,
        startTime: "09:00",
        endTime: "11:00",
        description: "[DEMO SEED] Sample morning shift",
        capacity: 8,
        status: "OPEN",
        roles: {
          create: [
            { name: "Food Sorting", description: "Sort and stock donations", capacity: 4 },
            { name: "Check-In", description: "Greet volunteers and guests", capacity: 1 },
            { name: "Donation Intake", description: "Receive incoming donations", capacity: 2 },
          ],
        },
      },
      include: { roles: true },
    });
    shiftsCreated++;

    // Accept applications + assign first few students
    for (let i = 0; i < Math.min(3, students.length); i++) {
      const st = students[i];
      await prisma.application.upsert({
        where: {
          studentId_opportunityId: {
            studentId: st.id,
            opportunityId: opp.id,
          },
        },
        create: {
          studentId: st.id,
          opportunityId: opp.id,
          status: "ACCEPTED",
          message: "[DEMO SEED] auto-accepted for shift demo",
        },
        update: { status: "ACCEPTED" },
      });

      const role = shift.roles[i % shift.roles.length];
      try {
        await prisma.shiftAssignment.create({
          data: {
            shiftId: shift.id,
            roleId: role.id,
            studentId: st.id,
            status: i === 0 ? "CONFIRMED" : "ASSIGNED",
          },
        });
        assignsCreated++;
      } catch {
        // unique violation — already assigned
      }
    }
  }

  console.log(`  Demo shifts created: ${shiftsCreated}, assignments: ${assignsCreated}`);
}

async function main() {
  console.log("====================================================");
  console.log("VolunteerMatch DuPage DEMO SEED (safe / additive)");
  console.log("Does NOT delete or reset existing production data");
  console.log("====================================================");

  console.log("\n[1] Demo admin");
  await seedAdmin();

  console.log("\n[2] Student demo accounts");
  const students = await seedStudents(60);

  console.log("\n[3] Organizations + opportunities");
  const { orgsCreated, orgsSkipped, oppsCreated, oppsSkipped } =
    await seedOrganizations();

  console.log("\n[4] Demo shifts & assignments");
  await seedDemoShifts();

  console.log("\n====================================================");
  console.log("SEED COMPLETE");
  console.log(`  Students created:        ${students}`);
  console.log(`  Organizations created:   ${orgsCreated} (skipped ${orgsSkipped})`);
  console.log(`  Opportunities created:   ${oppsCreated} (skipped ${oppsSkipped})`);
  console.log(`  Student password:        ${STUDENT_PASSWORD}`);
  console.log(`  Org password pattern:    {normalizedname}123`);
  console.log(`  Identify seed rows:      email *@${STUDENT_DOMAIN} or text "${DEMO_MARKER}"`);
  console.log("====================================================");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
