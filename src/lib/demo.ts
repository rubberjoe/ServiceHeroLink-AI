import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import type { CareerSkill } from "@/lib/skills";

/**
 * One-click demo accounts ("Try the demo" button, no sign-up).
 *
 * Everything lives under one private demo organization whose opportunities use status "DEMO",
 * so they never appear in public listings, search, the map or stats (those all filter on OPEN).
 * Demo users can't contact real organizations. The sandbox is rebuilt from scratch every
 * few hours, so whatever visitors click around never piles up. Set DISABLE_DEMO=true to turn it off.
 */
import { DEMO_DOMAIN, DEMO_ORG_SLUG, DEMO_STATUS } from "@/lib/demo-shared";

export { DEMO_DOMAIN, DEMO_ORG_SLUG, DEMO_STATUS, isDemoEmail } from "@/lib/demo-shared";
const RESET_AFTER_MS = 6 * 3600000;
// Sandboxes built before the last seed change are rebuilt on the next demo sign-in
const SEED_UPDATED = new Date("2026-10-20T22:27:00Z");

export const demoEnabled = () => process.env.DISABLE_DEMO !== "true";

const STUDENT_EMAIL = `student@${DEMO_DOMAIN}`;
const ORG_EMAIL = `organization@${DEMO_DOMAIN}`;
const FRIENDS = [
  { email: `maya@${DEMO_DOMAIN}`, name: "Maya Chen", age: 16, interests: ["Food Assistance", "Education"] },
  { email: `leo@${DEMO_DOMAIN}`, name: "Leo Martinez", age: 17, interests: ["Environment", "Community Service"] },
];

const DAY = 86400000;
/** Calendar date `n` days from today (shift dates are stored as UTC midnight). */
function dayFromToday(n: number) {
  const d = new Date(Date.now() + n * DAY);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const runsOn = (d: Date, days: string[]) => days.includes(WEEKDAYS[d.getUTCDay()]);
/** The first day at least `min` days away that the listing actually runs on. */
function nextOn(days: string[], min: number) {
  for (let n = min; n < min + 14; n++) if (runsOn(dayFromToday(n), days)) return dayFromToday(n);
  return dayFromToday(min);
}
/** The latest day the listing ran on before today, `weeksAgo` Monday-start weeks back (0 = this week). */
function pastOn(days: string[], weeksAgo: number) {
  const today = dayFromToday(0);
  const monday = -((today.getUTCDay() + 6) % 7) - 7 * weeksAgo;
  for (let n = Math.min(monday + 6, -1); n >= monday; n--) if (runsOn(dayFromToday(n), days)) return dayFromToday(n);
  for (let n = -1; n > -14; n--) if (runsOn(dayFromToday(n), days)) return dayFromToday(n);
  return dayFromToday(-1);
}
const shortDate = (d: Date) => d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });

type DemoTag = { skill: CareerSkill; level: 1 | 2 | 3; evidence: string };

async function categoryId(name: string) {
  return (await prisma.category.upsert({ where: { name }, update: {}, create: { name } })).id;
}
async function skillId(name: string) {
  return (await prisma.skill.upsert({ where: { name }, update: {}, create: { name } })).id;
}

async function wipe() {
  // Deleting the users cascades to the org, its opportunities, shifts, applications, ratings, notes…
  await prisma.user.deleteMany({ where: { email: { endsWith: `@${DEMO_DOMAIN}` } } });
}

async function makeStudent(email: string, name: string, extra: Record<string, unknown>, passwordHash: string) {
  return prisma.user.create({
    data: {
      email,
      name,
      passwordHash,
      role: "STUDENT",
      studentProfile: {
        create: {
          zipCode: "60187",
          city: "Wheaton",
          state: "IL",
          latitude: 41.8661,
          longitude: -88.107,
          travelDistance: 10,
          leaderboardOptIn: true,
          availableDays: JSON.stringify(["Tuesday", "Thursday", "Saturday"]),
          availableTimes: JSON.stringify({ Saturday: ["morning"], Tuesday: ["afternoon"], Thursday: ["afternoon"] }),
          ...extra,
        },
      },
    },
    include: { studentProfile: true },
  });
}

async function build() {
  // Nobody can log in with a password: the hash is of random bytes nobody knows
  const passwordHash = await bcrypt.hash(randomBytes(24).toString("hex"), 10);

  const orgUser = await prisma.user.create({ data: { email: ORG_EMAIL, name: "Pat Rivera", role: "ORGANIZATION", passwordHash } });
  const org = await prisma.organization.create({
    data: {
      userId: orgUser.id,
      slug: DEMO_ORG_SLUG,
      name: "Riverside Community Pantry (Demo)",
      tagline: "A sample organization for exploring ServiceHeroLink",
      description: "This organization is part of the ServiceHeroLink demo. Nothing here is real, so click around freely.",
      mission: "Make sure no neighbor goes hungry, with help from student volunteers.",
      city: "Wheaton",
      state: "IL",
      zipCode: "60187",
      latitude: 41.8661,
      longitude: -88.107,
      causes: JSON.stringify(["Food Assistance", "Education", "Environment"]),
      verificationStatus: "VERIFIED",
      orgType: "COMMUNITY",
      members: { create: { userId: orgUser.id, role: "OWNER" } },
    },
  });

  const [food, edu, env] = await Promise.all(["Food Assistance", "Education", "Environment"].map(categoryId));
  const [tutoring, customer, gardening] = await Promise.all(["Tutoring", "Customer Service", "Gardening"].map(skillId));
  // Skill tags are written here (not left to the tagger) so the skills chart works right after every reset.
  // Each evidence quote is copied from the description, the same rule the AI tagger has to follow.
  const opp = async (title: string, description: string, cat: string, skill: string, days: string[], startTime: string, endTime: string, tags: DemoTag[], setting: string, spotsFilled: number) => ({
    days,
    ...(await prisma.volunteerOpportunity.create({
      data: {
        organizationId: org.id,
        title,
        description,
        city: "Wheaton",
        state: "IL",
        zipCode: "60187",
        latitude: 41.8661,
        longitude: -88.107,
        minAge: 14,
        startTime,
        endTime,
        daysOfWeek: JSON.stringify(days),
        spotsAvailable: 20,
        spotsFilled,
        status: DEMO_STATUS,
        skillTags: JSON.stringify(tags.map((t) => ({ ...t, confidence: 0.9 }))),
        skillTagSource: "keywords",
        skillTaggedAt: new Date(),
        setting,
        categories: { create: [{ categoryId: cat }] },
        requiredSkills: { create: [{ skillId: skill }] },
      },
    })),
  });
  // Alex and both friends are accepted on the first three, so 3 spots are filled
  const pantry = await opp("Saturday Pantry Sorting", "Sort donations as a team, stock shelves and greet families as they shop for groceries.", food, customer, ["Saturday"], "09:00", "12:00",
    [{ skill: "Teamwork", level: 2, evidence: "Sort donations as a team" }, { skill: "Communication", level: 2, evidence: "greet families" }, { skill: "Equity & inclusion", level: 1, evidence: "families" }], "indoor", 3);
  const homework = await opp("Homework Help Club", "Tutor elementary students in reading and math after school, and explain each problem step by step.", edu, tutoring, ["Tuesday", "Thursday"], "15:30", "17:30",
    [{ skill: "Leadership", level: 2, evidence: "Tutor elementary students" }, { skill: "Communication", level: 2, evidence: "explain each problem" }, { skill: "Critical thinking", level: 1, evidence: "step by step" }], "indoor", 3);
  const garden = await opp("Community Garden Crew", "Drop in any day from 1 to 3 PM. Work with a crew to plant, weed and harvest vegetables that go straight to the pantry, and help plan what to grow next.", env, gardening, WEEKDAYS, "13:00", "15:00",
    [{ skill: "Teamwork", level: 2, evidence: "Work with a crew" }, { skill: "Critical thinking", level: 1, evidence: "plan what to grow next" }, { skill: "Career & self-development", level: 1, evidence: "plant, weed and harvest" }], "outdoor", 3);

  const student = await makeStudent(STUDENT_EMAIL, "Alex Demo", {
    age: 16,
    bio: "Junior who loves helping out on weekends.",
    school: "Wheaton Demo High School",
    interests: JSON.stringify(["Food Assistance", "Education", "Environment"]),
    skills: JSON.stringify(["Tutoring", "Customer Service"]),
    preferredCategories: JSON.stringify(["Food Assistance", "Education"]),
    hourGoal: 40,
    hourGoalLabel: "Graduation requirement",
    hourGoalDue: dayFromToday(150),
  }, passwordHash);
  const me = student.studentProfile!.id;
  const friends = await Promise.all(
    FRIENDS.map((f) => makeStudent(f.email, f.name, { age: f.age, interests: JSON.stringify(f.interests), school: "Wheaton Demo High School" }, passwordHash))
  );
  const friendIds = friends.map((f) => f.studentProfile!.id);

  for (const o of [pantry, homework, garden]) {
    await prisma.application.create({ data: { studentId: me, opportunityId: o.id, status: "ACCEPTED", matchScore: 88 } });
    for (const f of friendIds) await prisma.application.create({ data: { studentId: f, opportunityId: o.id, status: "ACCEPTED", matchScore: 75 } });
  }
  // Something for the organization to review
  await prisma.application.create({ data: { studentId: me, opportunityId: (await opp("Holiday Food Drive", "Greet donors, then pack donations together for the holiday food drive.", food, customer, ["Saturday"], "10:00", "14:00",
    [{ skill: "Communication", level: 1, evidence: "Greet donors" }, { skill: "Teamwork", level: 2, evidence: "pack donations together" }], "indoor", 0)).id, status: "SUBMITTED", message: "I'd love to help with the food drive!", matchScore: 91 } });

  const shift = async (o: { id: string; title: string }, title: string, date: Date, start: string, end: string, roles: { name: string; capacity: number }[]) =>
    prisma.shift.create({
      data: { opportunityId: o.id, title, date, startTime: start, endTime: end, roles: { create: roles } },
      include: { roles: true },
    });

  // Ten weeks of history (weeks ago, always on a day the listing runs): a 4-week current streak plus earlier shifts
  const past: [typeof pantry, string, number, string, string][] = [
    [pantry, "Pantry sorting", 10, "09:00", "12:00"],
    [homework, "Reading buddies", 9, "15:30", "17:30"],
    [garden, "Spring planting", 8, "13:00", "15:00"],
    [homework, "Math help", 6, "15:30", "17:30"],
    [pantry, "Pantry sorting", 4, "09:00", "12:00"],
    [homework, "Reading buddies", 3, "15:30", "17:30"],
    [pantry, "Family shopping help", 2, "09:00", "12:00"],
    [garden, "Harvest day", 1, "13:00", "15:00"],
    [homework, "Math help", 0, "15:30", "17:30"],
  ];
  const doneIds: string[] = [];
  for (const [o, title, w, s, e] of past) {
    const sh = await shift(o, title, pastOn(o.days, w), s, e, [{ name: "Volunteer", capacity: 4 }]);
    await prisma.shift.update({ where: { id: sh.id }, data: { status: "COMPLETED" } });
    const a = await prisma.shiftAssignment.create({ data: { shiftId: sh.id, roleId: sh.roles[0].id, studentId: me, status: "COMPLETED" } });
    doneIds.push(a.id);
    for (const f of friendIds) await prisma.shiftAssignment.create({ data: { shiftId: sh.id, roleId: sh.roles[0].id, studentId: f, status: "COMPLETED" } });
  }
  await prisma.shiftRating.create({ data: { assignmentId: doneIds[0], studentId: me, organizationId: org.id, positive: true, tags: JSON.stringify(["first_timers", "friendly"]) } });
  await prisma.shiftRating.create({ data: { assignmentId: doneIds[3], studentId: me, organizationId: org.id, positive: true, tags: JSON.stringify(["learned", "meaningful"]) } });
  for (const [i, text] of [[0, "Thank you, Alex! You made our first Saturday rush feel easy. Hope to see you again soon."], [6, "Alex, the families you helped today couldn't stop smiling. Thank you for your kindness!"]] as const) {
    await prisma.thankYouNote.create({ data: { assignmentId: doneIds[i], studentId: me, organizationId: org.id, message: text } });
  }

  // Coming up: one assigned shift, one full shift with Alex on the waitlist, one open shift to grab,
  // and a short-staffed shift tomorrow for "Help needed now"
  const nextPantry = nextOn(pantry.days, 1);
  const next = await shift(pantry, "Pantry sorting", nextPantry, "09:00", "12:00", [{ name: "Sorter", capacity: 4 }, { name: "Greeter", capacity: 2 }]);
  await prisma.shiftAssignment.create({ data: { shiftId: next.id, roleId: next.roles[0].id, studentId: me, status: "CONFIRMED" } });
  await prisma.shiftAssignment.create({ data: { shiftId: next.id, roleId: next.roles[0].id, studentId: friendIds[0], status: "ASSIGNED" } });

  const full = await shift(homework, "Reading buddies", nextOn(homework.days, 3),"15:30", "17:30", [{ name: "Reading buddy", capacity: 2 }]);
  for (const f of friendIds) await prisma.shiftAssignment.create({ data: { shiftId: full.id, roleId: full.roles[0].id, studentId: f, status: "CONFIRMED" } });
  await prisma.shiftWaitlist.create({ data: { shiftId: full.id, roleId: full.roles[0].id, studentId: me } });

  await shift(garden, "Fall cleanup", nextOn(garden.days, 8),"13:00", "15:00", [{ name: "Garden crew", capacity: 6 }]);
  const urgent = await shift(garden, "Emergency harvest before the frost", dayFromToday(1),"13:00", "15:00", [{ name: "Harvester", capacity: 5 }]);
  await prisma.shiftAssignment.create({ data: { shiftId: urgent.id, roleId: urgent.roles[0].id, studentId: friendIds[1], status: "CONFIRMED" } });

  const notes = [
    { title: `Coming up ${shortDate(nextPantry)}: Saturday Pantry Sorting`, body: "Sorter · 9:00 AM – 12:00 PM. See you there!", link: "/service/shifts" },
    { title: "Help needed: Community Garden Crew", body: "Riverside Community Pantry (Demo) needs 4 more people tomorrow, 1:00 PM – 3:00 PM", link: "/discover#help-now" },
    { title: "💌 A thank-you from Riverside Community Pantry (Demo)", body: "Alex, the families you helped today couldn't stop smiling. Thank you for your kindness!", link: "/service" },
  ];
  for (const n of notes) await prisma.adminNotification.create({ data: { userId: student.id, ...n } });
  await prisma.adminNotification.create({ data: { userId: orgUser.id, title: "New application: Holiday Food Drive", body: "Alex Demo applied (91% match).", link: "/org-dashboard/applications" } });
}

let building: Promise<void> | null = null;

/** Make sure a fresh demo sandbox exists; rebuild it when it's missing, broken or old. */
export async function ensureDemo() {
  const org = await prisma.organization.findUnique({ where: { slug: DEMO_ORG_SLUG }, select: { createdAt: true } });
  // build() writes the organization's notification last, so it only exists when a build finished
  const complete = await prisma.adminNotification.count({ where: { user: { email: ORG_EMAIL } } });
  // Sandboxes built before the seed wrote skill tags have none: rebuild those right away
  const tagged = await prisma.volunteerOpportunity.count({ where: { organization: { slug: DEMO_ORG_SLUG }, skillTags: { not: null } } });
  if (org && complete > 0 && tagged > 0 && org.createdAt > SEED_UPDATED && Date.now() - org.createdAt.getTime() < RESET_AFTER_MS) return;
  // One rebuild at a time per server; a second click waits for the first
  building ??= (async () => {
    try {
      await wipe();
      await build();
    } catch (e) {
      await wipe().catch(() => {}); // never leave a half-built sandbox behind
      throw e;
    } finally {
      building = null;
    }
  })();
  await building;
}

/** The user the demo sign-in should log in as. */
export async function demoUser(role: "student" | "organization") {
  await ensureDemo();
  return prisma.user.findUnique({
    where: { email: role === "organization" ? ORG_EMAIL : STUDENT_EMAIL },
    include: { studentProfile: true, organization: true },
  });
}
