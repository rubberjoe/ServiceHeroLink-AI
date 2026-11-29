import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Clear existing (for re-seed)
  await prisma.adminNotification.deleteMany();
  await prisma.adminNote.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.report.deleteMany();
  await prisma.organizationVerification.deleteMany();
  await prisma.organizationMember.deleteMany();
  await prisma.volunteerHour.deleteMany();
  await prisma.savedOpportunity.deleteMany();
  await prisma.application.deleteMany();
  await prisma.opportunitySkill.deleteMany();
  await prisma.opportunityCategory.deleteMany();
  await prisma.volunteerOpportunity.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.category.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  // Categories
  const categoryNames = [
    "STEM", "Education", "Environment", "Animals", "Food & Hunger",
    "Seniors", "Youth & Children", "Arts & Culture", "Health & Wellness",
    "Community Development", "Sports & Recreation",
  ];
  const categories = await Promise.all(
    categoryNames.map((name) =>
      prisma.category.create({ data: { name } })
    )
  );
  const catMap = Object.fromEntries(categories.map((c) => [c.name, c.id]));

  // Skills
  const skillNames = [
    "Tutoring", "Mentoring", "Coding", "Robotics", "Public Speaking",
    "Event Planning", "First Aid", "Cooking", "Gardening", "Animal Care",
    "Teaching", "Photography", "Graphic Design", "Writing", "Sports Coaching",
    "Music Instruction", "Tech Support", "Customer Service", "Fundraising",
  ];
  const skills = await Promise.all(
    skillNames.map((name) => prisma.skill.create({ data: { name } }))
  );
  const skillMap = Object.fromEntries(skills.map((s) => [s.name, s.id]));

  // Organizations
  const orgsData = [
    {
      name: "TechBridge Youth",
      description: "Empowering students through STEM education and mentoring programs across the city.",
      email: "contact@techbridge.org",
      phone: "(212) 555-0101",
      city: "New York", state: "NY", zipCode: "10001",
      latitude: 40.7505, longitude: -73.9934,
    },
    {
      name: "GreenPath Conservancy",
      description: "Protecting local parks and natural spaces through community restoration projects.",
      email: "hello@greenpath.org",
      phone: "(415) 555-0202",
      city: "San Francisco", state: "CA", zipCode: "94102",
      latitude: 37.7799, longitude: -122.4194,
    },
    {
      name: "Paws & Friends Animal Shelter",
      description: "Caring for abandoned and rescued animals while finding them forever homes.",
      email: "volunteer@pawsfriends.org",
      phone: "(312) 555-0303",
      city: "Chicago", state: "IL", zipCode: "60601",
      latitude: 41.8857, longitude: -87.6243,
    },
    {
      name: "Community Table Food Bank",
      description: "Fighting hunger by distributing food and organizing community meals.",
      email: "info@communitytable.org",
      phone: "(617) 555-0404",
      city: "Boston", state: "MA", zipCode: "02108",
      latitude: 42.3584, longitude: -71.0598,
    },
    {
      name: "SilverLinings Senior Center",
      description: "Supporting seniors with technology training, companionship, and activities.",
      email: "volunteer@silverlinings.org",
      phone: "(303) 555-0505",
      city: "Denver", state: "CO", zipCode: "80202",
      latitude: 39.7527, longitude: -104.9990,
    },
    {
      name: "City Library Network",
      description: "Public libraries offering tutoring, reading programs, and community events.",
      email: "volunteers@citylibraries.org",
      phone: "(206) 555-0606",
      city: "Seattle", state: "WA", zipCode: "98101",
      latitude: 47.6062, longitude: -122.3321,
    },
    {
      name: "Youth Sports Alliance",
      description: "Providing coaching and mentoring for youth sports programs in underserved areas.",
      email: "coach@youthsports.org",
      phone: "(404) 555-0707",
      city: "Atlanta", state: "GA", zipCode: "30303",
      latitude: 33.7550, longitude: -84.3900,
    },
    {
      name: "EcoRestore Initiative",
      description: "Hands-on environmental restoration, tree planting, and habitat recovery.",
      email: "join@ecorestore.org",
      phone: "(512) 555-0808",
      city: "Austin", state: "TX", zipCode: "78701",
      latitude: 30.2672, longitude: -97.7431,
    },
  ];

  const orgPassword = await bcrypt.hash("CHANGE_ME_org", 12);
  const organizations = [];
  for (const o of orgsData) {
    const user = await prisma.user.create({
      data: {
        email: o.email,
        passwordHash: orgPassword,
        name: o.name,
        role: "ORGANIZATION",
        organization: {
          create: {
            name: o.name,
            slug: o.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
            description: o.description,
            mission: o.description,
            email: o.email,
            phone: o.phone,
            city: o.city,
            state: o.state,
            zipCode: o.zipCode,
            latitude: o.latitude,
            longitude: o.longitude,
            verificationStatus: "VERIFIED",
            causes: JSON.stringify(["Community Service", "Education"]),
          },
        },
      },
      include: { organization: true },
    });
    organizations.push(user.organization!);
  }

  

  for (const org of organizations) {
    const owner = await prisma.organization.findUnique({ where: { id: org.id } });
    if (owner) {
      await prisma.organizationMember.upsert({
        where: { organizationId_userId: { organizationId: org.id, userId: owner.userId } },
        create: { organizationId: org.id, userId: owner.userId, role: "OWNER" },
        update: {},
      });
      await prisma.organizationVerification.create({
        data: {
          organizationId: org.id,
          status: "VERIFIED",
          reviewedAt: new Date(),
          verificationNotes: "Seeded as verified sample organization",
        },
      });
    }
  }

  // Platform admin
  // A fresh random password each time (never a fixed one written in the code)
  const adminPlain = randomBytes(12).toString("base64url");
  const adminPassword = await bcrypt.hash(adminPlain, 12);
  await prisma.user.create({
    data: {
      email: "admin@volunteermatch.local",
      passwordHash: adminPassword,
      name: "VolunteerMatch Admin",
      role: "ADMIN",
    },
  });
  console.log(`Admin: admin@volunteermatch.local / ${adminPlain} (shown once; save it now)`);

  
  for (const org of organizations) {
    const owner = await prisma.organization.findUnique({ where: { id: org.id } });
    if (owner) {
      await prisma.organizationMember.upsert({
        where: { organizationId_userId: { organizationId: org.id, userId: owner.userId } },
        create: { organizationId: org.id, userId: owner.userId, role: "OWNER" },
        update: {},
      });
      await prisma.organizationVerification.create({
        data: {
          organizationId: org.id,
          status: "VERIFIED",
          reviewedAt: new Date(),
          verificationNotes: "Seeded as verified sample organization",
        },
      });
    }
  }

  // Sample students
  const studentPassword = await bcrypt.hash("CHANGE_ME_student", 12);
  const students = [
    {
      email: "alex@student.edu",
      name: "Alex Rivera",
      age: 22,
      zipCode: "10001",
      city: "New York",
      interests: ["STEM", "Education", "Technology"],
      skills: ["Tutoring", "Coding", "Mentoring"],
      preferredCategories: ["STEM", "Education"],
      availableDays: ["Saturday", "Sunday", "Wednesday"],
      travelDistance: 20,
    },
    {
      email: "jordan@student.edu",
      name: "Jordan Lee",
      age: 35,
      zipCode: "94102",
      city: "San Francisco",
      interests: ["Environment", "Animals", "Community Service"],
      skills: ["Gardening", "Animal Care", "Event Planning"],
      preferredCategories: ["Environment", "Animals"],
      availableDays: ["Saturday", "Sunday"],
      travelDistance: 15,
    },
    {
      email: "sam@student.edu",
      name: "Sam Patel",
      age: 16,
      zipCode: "60601",
      city: "Chicago",
      interests: ["Food Assistance", "Senior Assistance", "Community Service"],
      skills: ["Cooking", "Customer Service", "Tech Support"],
      preferredCategories: ["Food & Hunger", "Seniors"],
      availableDays: ["Friday", "Saturday", "Sunday"],
      travelDistance: 25,
    },
  ];

  for (const s of students) {
    await prisma.user.create({
      data: {
        email: s.email,
        passwordHash: studentPassword,
        name: s.name,
        role: "STUDENT",
        studentProfile: {
          create: {
            age: s.age,
            zipCode: s.zipCode,
            city: s.city,
            travelDistance: s.travelDistance,
            interests: JSON.stringify(s.interests),
            skills: JSON.stringify(s.skills),
            preferredCategories: JSON.stringify(s.preferredCategories),
            availableDays: JSON.stringify(s.availableDays),
            availableTimes: JSON.stringify({
              Saturday: ["morning", "afternoon"],
              Sunday: ["afternoon"],
            }),
          },
        },
      },
    });
  }

  // Opportunities
  const now = new Date();
  const nextMonth = new Date(now);
  nextMonth.setMonth(nextMonth.getMonth() + 1);
  const nextWeek = new Date(now);
  nextWeek.setDate(nextWeek.getDate() + 7);

  const opportunities = [
    {
      orgIdx: 0,
      title: "STEM Tutoring for Middle Schoolers",
      description: "Help middle school students with math, science, and introductory coding. Work one-on-one or in small groups. Training provided. Perfect for high school students passionate about STEM.",
      requirements: "Strong academic performance in STEM subjects. Patience and clear communication.",
      city: "New York", state: "NY", zipCode: "10001",
      latitude: 40.7505, longitude: -73.9934,
      startDate: nextWeek, endDate: nextMonth,
      startTime: "15:00", endTime: "17:00",
      daysOfWeek: ["Wednesday", "Saturday"],
      spotsAvailable: 8, minAge: 15, maxAge: 19,
      categories: ["STEM", "Education"],
      skills: [{ name: "Tutoring", required: true }, { name: "Coding", required: false }, { name: "Mentoring", required: false }],
      questions: ["What STEM subjects are you strongest in?", "Have you tutored before?"],
    },
    {
      orgIdx: 0,
      title: "Robotics Mentoring Program",
      description: "Mentor elementary and middle school students building robots for competitions. Share your coding and engineering knowledge in a fun, hands-on environment.",
      requirements: "Experience with robotics clubs, Arduino, or similar preferred.",
      city: "New York", state: "NY", zipCode: "10013",
      latitude: 40.7209, longitude: -74.0007,
      startDate: nextWeek, endDate: nextMonth,
      startTime: "10:00", endTime: "13:00",
      daysOfWeek: ["Saturday"],
      spotsAvailable: 6, minAge: 16,
      categories: ["STEM", "Youth & Children"],
      skills: [{ name: "Robotics", required: true }, { name: "Coding", required: true }, { name: "Mentoring", required: false }],
      questions: ["Describe your robotics experience."],
    },
    {
      orgIdx: 1,
      title: "Park Cleanup & Habitat Restoration",
      description: "Join us for monthly park cleanups and native plant restoration. Help remove invasive species and restore local habitats. All tools provided. Great for outdoor enthusiasts!",
      requirements: "Ability to do light physical work outdoors. Closed-toe shoes required.",
      city: "San Francisco", state: "CA", zipCode: "94117",
      latitude: 37.7694, longitude: -122.4862,
      startDate: nextWeek, endDate: nextMonth,
      startTime: "09:00", endTime: "12:00",
      daysOfWeek: ["Saturday"],
      spotsAvailable: 20, minAge: 14,
      categories: ["Environment", "Community Development"],
      skills: [{ name: "Gardening", required: false }],
      questions: [],
    },
    {
      orgIdx: 1,
      title: "Tree Planting Day",
      description: "Help plant native trees in urban parks as part of our climate resilience initiative. Learn about local ecology while making a lasting impact.",
      requirements: "None — all skill levels welcome!",
      city: "San Francisco", state: "CA", zipCode: "94110",
      latitude: 37.7485, longitude: -122.4180,
      startDate: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
      endDate: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
      startTime: "08:30", endTime: "12:30",
      daysOfWeek: ["Sunday"],
      spotsAvailable: 30, minAge: 13,
      categories: ["Environment"],
      skills: [{ name: "Gardening", required: false }],
      questions: [],
    },
    {
      orgIdx: 2,
      title: "Animal Shelter Assistant",
      description: "Help care for dogs and cats at our shelter: walking dogs, socializing animals, cleaning kennels, and assisting with adoption events. Make a difference in animals' lives!",
      requirements: "Comfortable around animals. Must complete short orientation.",
      city: "Chicago", state: "IL", zipCode: "60614",
      latitude: 41.9214, longitude: -87.6513,
      startDate: nextWeek, endDate: nextMonth,
      startTime: "10:00", endTime: "14:00",
      daysOfWeek: ["Saturday", "Sunday"],
      spotsAvailable: 10, minAge: 16,
      categories: ["Animals"],
      skills: [{ name: "Animal Care", required: true }],
      questions: ["Do you have experience with dogs or cats?", "Any allergies?"],
    },
    {
      orgIdx: 3,
      title: "Food Pantry Volunteer",
      description: "Assist with sorting donations, packing food boxes, and distributing to families in need. Flexible shifts available. Training on day one.",
      requirements: "Ability to lift 20 lbs. Friendly demeanor.",
      city: "Boston", state: "MA", zipCode: "02118",
      latitude: 42.3398, longitude: -71.0707,
      startDate: nextWeek, endDate: nextMonth,
      startTime: "09:00", endTime: "12:00",
      daysOfWeek: ["Friday", "Saturday"],
      spotsAvailable: 12, minAge: 14,
      categories: ["Food & Hunger", "Community Development"],
      skills: [{ name: "Customer Service", required: false }, { name: "Cooking", required: false }],
      questions: [],
    },
    {
      orgIdx: 4,
      title: "Senior Technology Tutoring",
      description: "Teach seniors how to use smartphones, tablets, video calls, and email. One-on-one sessions that build confidence and connection. Extremely rewarding!",
      requirements: "Patience and clear communication. Basic tech knowledge.",
      city: "Denver", state: "CO", zipCode: "80203",
      latitude: 39.7312, longitude: -104.9817,
      startDate: nextWeek, endDate: nextMonth,
      startTime: "13:00", endTime: "16:00",
      daysOfWeek: ["Tuesday", "Thursday", "Saturday"],
      spotsAvailable: 8, minAge: 15,
      categories: ["Seniors", "Education"],
      skills: [{ name: "Tech Support", required: true }, { name: "Teaching", required: false }],
      questions: ["What devices are you most comfortable teaching?"],
    },
    {
      orgIdx: 5,
      title: "Library Reading Buddy",
      description: "Read with elementary school children and help them practice literacy skills. Create a love of books in a welcoming library environment.",
      requirements: "Enthusiasm for reading. Background check required (we assist).",
      city: "Seattle", state: "WA", zipCode: "98104",
      latitude: 47.6067, longitude: -122.3325,
      startDate: nextWeek, endDate: nextMonth,
      startTime: "15:30", endTime: "17:30",
      daysOfWeek: ["Monday", "Wednesday"],
      spotsAvailable: 6, minAge: 15,
      categories: ["Education", "Youth & Children"],
      skills: [{ name: "Tutoring", required: false }, { name: "Teaching", required: false }],
      questions: [],
    },
    {
      orgIdx: 6,
      title: "Youth Soccer Assistant Coach",
      description: "Help coach youth soccer teams ages 8-12. Assist with drills, games, and fostering teamwork. No prior coaching experience required — just energy and positivity!",
      requirements: "Basic knowledge of soccer. Positive attitude.",
      city: "Atlanta", state: "GA", zipCode: "30309",
      latitude: 33.7850, longitude: -84.3790,
      startDate: nextWeek, endDate: nextMonth,
      startTime: "16:00", endTime: "18:00",
      daysOfWeek: ["Tuesday", "Thursday"],
      spotsAvailable: 4, minAge: 16,
      categories: ["Sports & Recreation", "Youth & Children"],
      skills: [{ name: "Sports Coaching", required: false }, { name: "Mentoring", required: false }],
      questions: ["What sports have you played or coached?"],
    },
    {
      orgIdx: 7,
      title: "Environmental Restoration Workday",
      description: "Hands-on habitat restoration along local trails and waterways. Remove invasives, plant natives, and learn about local ecosystems. Gloves and tools provided.",
      requirements: "Comfortable with outdoor physical activity.",
      city: "Austin", state: "TX", zipCode: "78704",
      latitude: 30.2450, longitude: -97.7680,
      startDate: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
      endDate: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
      startTime: "08:00", endTime: "13:00",
      daysOfWeek: ["Saturday"],
      spotsAvailable: 25, minAge: 14,
      categories: ["Environment"],
      skills: [{ name: "Gardening", required: false }],
      questions: [],
    },
    {
      orgIdx: 3,
      title: "School Supply Drive Organizer",
      description: "Help organize and distribute school supplies to families in need before the new school year. Sorting, packing, and greeting families.",
      requirements: "Organized and friendly.",
      city: "Boston", state: "MA", zipCode: "02115",
      latitude: 42.3396, longitude: -71.0892,
      startDate: nextWeek, endDate: nextMonth,
      startTime: "10:00", endTime: "14:00",
      daysOfWeek: ["Saturday"],
      spotsAvailable: 15, minAge: 13,
      categories: ["Education", "Community Development", "Youth & Children"],
      skills: [{ name: "Event Planning", required: false }, { name: "Customer Service", required: false }],
      questions: [],
    },
    {
      orgIdx: 0,
      title: "Coding Club Facilitator",
      description: "Lead or assist coding clubs for middle schoolers using Scratch and Python. Help students build their first games and websites.",
      requirements: "Comfortable with basic programming concepts.",
      city: "New York", state: "NY", zipCode: "10003",
      latitude: 40.7310, longitude: -73.9890,
      startDate: nextWeek, endDate: nextMonth,
      startTime: "16:00", endTime: "18:00",
      daysOfWeek: ["Thursday"],
      spotsAvailable: 5, minAge: 16,
      categories: ["STEM", "Education"],
      skills: [{ name: "Coding", required: true }, { name: "Teaching", required: false }],
      questions: ["Which programming languages do you know?"],
    },
  ];

  for (const opp of opportunities) {
    const org = organizations[opp.orgIdx];
    const created = await prisma.volunteerOpportunity.create({
      data: {
        organizationId: org.id,
        title: opp.title,
        description: opp.description,
        requirements: opp.requirements,
        city: opp.city,
        state: opp.state,
        zipCode: opp.zipCode,
        latitude: opp.latitude,
        longitude: opp.longitude,
        startDate: opp.startDate,
        endDate: opp.endDate,
        startTime: opp.startTime,
        endTime: opp.endTime,
        daysOfWeek: JSON.stringify(opp.daysOfWeek),
        spotsAvailable: opp.spotsAvailable,
        minAge: opp.minAge,
        maxAge: opp.maxAge ?? null,
        status: "OPEN",
        applicationQuestions: JSON.stringify(opp.questions),
        categories: {
          create: opp.categories.map((c) => ({
            categoryId: catMap[c],
          })),
        },
        requiredSkills: {
          create: opp.skills.map((s) => ({
            skillId: skillMap[s.name],
            isRequired: s.required,
          })),
        },
      },
    });
  }

  console.log("Seed completed successfully!");
  console.log("Demo accounts (password: CHANGE_ME_student / CHANGE_ME_org):");
  console.log("  Student: alex@student.edu / CHANGE_ME_student");
  console.log("  Student: jordan@student.edu / CHANGE_ME_student");
  console.log("  Student: sam@student.edu / CHANGE_ME_student");
  console.log("  Org: contact@techbridge.org / CHANGE_ME_org");
  console.log("  (and other org emails with CHANGE_ME_org)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
