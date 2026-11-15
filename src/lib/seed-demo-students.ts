import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { calculateMatch } from "@/lib/matching";

/**
 * Demo student accounts: <firstname>@student.edu, password "CHANGE_ME_student".
 * Each one gets a different profile and is registered (applied) to the opportunities
 * that match that profile best. Additive and idempotent. Fictional people, demo use only.
 */

export const DEMO_STUDENT_PASSWORD = "CHANGE_ME_student";

const WEEKEND = { Saturday: ["morning", "afternoon"], Sunday: ["afternoon"] };
const WEEKDAY = { Monday: ["afternoon"], Wednesday: ["afternoon"], Saturday: ["morning"] };

const PLACES = {
  Wheaton: ["60187", 41.866, -88.107],
  Naperville: ["60540", 41.7508, -88.1535],
  "Glen Ellyn": ["60137", 41.8775, -88.067],
  "Downers Grove": ["60515", 41.8089, -88.0112],
  Elmhurst: ["60126", 41.8995, -87.9403],
  Lombard: ["60148", 41.88, -88.0078],
  Lisle: ["60532", 41.801, -88.074],
  Hinsdale: ["60521", 41.8009, -87.937],
} as const;

type Person = {
  name: string;
  age: number;
  city: keyof typeof PLACES;
  interests: string[];
  skills: string[];
  days: string[];
  times: Record<string, string[]>;
  travel: number;
};

const PEOPLE: Person[] = [
  { name: "Maya", age: 16, city: "Wheaton", interests: ["Animals", "Environment"], skills: ["Teamwork"], days: ["Saturday", "Sunday"], times: WEEKEND, travel: 15 },
  { name: "Priya", age: 17, city: "Naperville", interests: ["Education", "Youth"], skills: ["Communication", "Teamwork"], days: ["Monday", "Wednesday", "Saturday"], times: WEEKDAY, travel: 15 },
  { name: "Diego", age: 18, city: "Downers Grove", interests: ["Food Assistance", "Community Service"], skills: ["Teamwork"], days: ["Saturday", "Sunday"], times: WEEKEND, travel: 20 },
  { name: "Aisha", age: 17, city: "Glen Ellyn", interests: ["Healthcare", "Family Support"], skills: ["Communication"], days: ["Monday", "Wednesday", "Saturday"], times: WEEKDAY, travel: 15 },
  { name: "Tyler", age: 16, city: "Lombard", interests: ["Recreation", "Disability Services"], skills: ["Teamwork"], days: ["Saturday", "Sunday"], times: WEEKEND, travel: 12 },
  { name: "Sofia", age: 18, city: "Elmhurst", interests: ["Arts & Culture", "History"], skills: ["Communication"], days: ["Saturday", "Sunday"], times: WEEKEND, travel: 20 },
  { name: "Ethan", age: 17, city: "Lisle", interests: ["Environment", "Education"], skills: ["Teamwork", "Communication"], days: ["Saturday", "Sunday"], times: WEEKEND, travel: 15 },
  { name: "Hannah", age: 16, city: "Hinsdale", interests: ["Animals", "Youth"], skills: ["Communication"], days: ["Monday", "Wednesday", "Saturday"], times: WEEKDAY, travel: 15 },
  { name: "Marcus", age: 18, city: "Wheaton", interests: ["Veterans", "Community Service"], skills: ["Teamwork"], days: ["Saturday", "Sunday"], times: WEEKEND, travel: 25 },
  { name: "Lena", age: 17, city: "Naperville", interests: ["History", "Education"], skills: ["Communication"], days: ["Saturday", "Sunday"], times: WEEKEND, travel: 15 },
  { name: "Omar", age: 16, city: "Downers Grove", interests: ["Food Assistance", "Environment"], skills: ["Teamwork"], days: ["Monday", "Wednesday", "Saturday"], times: WEEKDAY, travel: 15 },
  { name: "Chloe", age: 18, city: "Glen Ellyn", interests: ["Youth", "Family Support", "Education"], skills: ["Communication", "Teamwork"], days: ["Saturday", "Sunday"], times: WEEKEND, travel: 20 },
];

export async function seedDemoStudents() {
  const passwordHash = await bcrypt.hash(DEMO_STUDENT_PASSWORD, 10);
  let created = 0;
  let skipped = 0;
  let registrations = 0;

  const opps = await prisma.volunteerOpportunity.findMany({
    where: { status: "OPEN" },
    include: {
      organization: true,
      categories: { include: { category: true } },
      requiredSkills: { include: { skill: true } },
    },
  });

  for (const p of PEOPLE) {
    const email = `${p.name.toLowerCase()}@student.edu`;
    let user = await prisma.user.findUnique({ where: { email }, include: { studentProfile: true } });

    if (user) {
      skipped++;
    } else {
      const [zip, lat, lng] = PLACES[p.city];
      user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          name: p.name,
          role: "STUDENT",
          status: "ACTIVE",
          studentProfile: {
            create: {
              age: p.age,
              zipCode: zip,
              city: p.city,
              state: "IL",
              latitude: lat,
              longitude: lng,
              travelDistance: p.travel,
              bio: "Fictional demo student. Not a real person.",
              interests: JSON.stringify(p.interests),
              skills: JSON.stringify(p.skills),
              preferredCategories: JSON.stringify(p.interests),
              availableDays: JSON.stringify(p.days),
              availableTimes: JSON.stringify(p.times),
            },
          },
        },
        include: { studentProfile: true },
      });
      created++;
    }

    const profile = user.studentProfile;
    if (!profile) continue;

    // Register for the 3 best-matching opportunities this student is old enough for
    const ranked = opps
      .filter((o) => (o.minAge == null || (profile.age ?? 0) >= o.minAge) && (o.maxAge == null || (profile.age ?? 0) <= o.maxAge))
      .map((o) => ({ o, m: calculateMatch(profile, o) }))
      .filter((x) => x.m.score > 0)
      .sort((a, b) => b.m.score - a.m.score)
      .slice(0, 3);

    for (const { o, m } of ranked) {
      const exists = await prisma.application.findUnique({
        where: { studentId_opportunityId: { studentId: profile.id, opportunityId: o.id } },
      });
      if (exists) continue;
      await prisma.application.create({
        data: {
          studentId: profile.id,
          opportunityId: o.id,
          status: "SUBMITTED",
          matchScore: m.score,
          matchReasons: JSON.stringify(m.reasons),
          message: "Registered automatically based on this student's profile.",
        },
      });
      registrations++;
    }
  }

  return { created, skipped, registrations };
}
