import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCoordsFromZip } from "@/lib/matching";
import { cleanGoalSkills } from "@/lib/skills";
import { describeRules, parseStoredRules, rulesFromText } from "@/lib/avoid";
import { embedProfile } from "@/lib/embeddings";
import { stripDemoMarker } from "@/lib/utils";
import { ageChangeError } from "@/lib/consent";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.studentProfileId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await prisma.studentProfile.findUnique({
    where: { id: session.user.studentProfileId },
    include: { user: { select: { name: true, email: true } } },
  });

  if (!profile) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // recordToken is a secret link; the student fetches it from /api/student/record-link instead
  const { recordToken: _token, ...safe } = profile;
  return NextResponse.json({
    ...safe,
    interests: profile.interests ? JSON.parse(profile.interests) : [],
    skills: profile.skills ? JSON.parse(profile.skills) : [],
    preferredCategories: profile.preferredCategories
      ? JSON.parse(profile.preferredCategories)
      : [],
    availableDays: profile.availableDays ? JSON.parse(profile.availableDays) : [],
    availableTimes: profile.availableTimes
      ? JSON.parse(profile.availableTimes)
      : {},
    goalSkills: cleanGoalSkills(safeJson(profile.goalSkills, [])),
    avoidText: profile.avoidText ?? "",
    avoidRules: describeRules(parseStoredRules(profile.avoidRules)),
    bio: stripDemoMarker(profile.bio),
    embedding: undefined,
    name: profile.user.name,
    email: profile.user.email,
  });
}

export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.studentProfileId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  // Avoid: the AI (or keyword reader) turns the words into rules once, here; matching applies them.
  let avoid: { avoidText?: string | null; avoidRules?: string | null } = {};
  let avoidSource: string | null = null;
  if (typeof body.avoidText === "string") {
    const text = body.avoidText.trim().slice(0, 500);
    const parsed = await rulesFromText(text);
    avoidSource = text ? parsed.source : null;
    avoid = { avoidText: text || null, avoidRules: text ? JSON.stringify(parsed.rules) : null };
  }
  const coords = body.zipCode ? getCoordsFromZip(body.zipCode) : null;

  if (body.age !== undefined && body.age !== null) {
    const now = await prisma.studentProfile.findUnique({
      where: { id: session.user.studentProfileId },
      select: { age: true, parentConsentAt: true },
    });
    const problem = now ? ageChangeError(Number(body.age), now) : null;
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  }

  const profile = await prisma.studentProfile.update({
    where: { id: session.user.studentProfileId },
    data: {
      age: body.age ?? undefined,
      zipCode: body.zipCode ?? undefined,
      city: body.city ?? undefined,
      state: body.state ?? undefined,
      latitude: coords?.lat ?? undefined,
      longitude: coords?.lng ?? undefined,
      travelDistance: body.travelDistance ?? undefined,
      bio: body.bio ?? undefined,
      interests: body.interests ? JSON.stringify(body.interests) : undefined,
      skills: body.skills ? JSON.stringify(body.skills) : undefined,
      preferredCategories: body.preferredCategories
        ? JSON.stringify(body.preferredCategories)
        : undefined,
      availableDays: body.availableDays
        ? JSON.stringify(body.availableDays)
        : undefined,
      availableTimes: body.availableTimes
        ? JSON.stringify(body.availableTimes)
        : undefined,
      school: typeof body.school === "string" ? body.school.trim().slice(0, 80) || null : undefined,
      leaderboardOptIn: typeof body.leaderboardOptIn === "boolean" ? body.leaderboardOptIn : undefined,
      urgentAlerts: typeof body.urgentAlerts === "boolean" ? body.urgentAlerts : undefined,
      goalSkills: Array.isArray(body.goalSkills) ? JSON.stringify(cleanGoalSkills(body.goalSkills)) : undefined,
      ...avoid,
    },
  });

  // Refresh the meaning vector used for matching (feature 4). Never blocks saving.
  await embedProfile(profile.id).catch((err) => console.error("Profile embedding failed:", err));

  if (body.name) {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { name: body.name },
    });
  }

  return NextResponse.json({
    ok: true,
    goalSkills: cleanGoalSkills(safeJson(profile.goalSkills, [])),
    avoidRules: describeRules(parseStoredRules(profile.avoidRules)),
    avoidSource,
  });
}

function safeJson<T>(raw: string | null | undefined, fallback: T): T {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
