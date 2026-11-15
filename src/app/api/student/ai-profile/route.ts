import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { profileFromText } from "@/lib/profile-from-text";
import { CAUSES } from "@/lib/causes";
import { SKILLS } from "@/lib/utils";

// Reads a student's own description and suggests profile fields. Nothing is saved here;
// the student reviews the suggestions and saves them through /api/student/quickstart.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.studentProfileId) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const text = typeof b.text === "string" ? b.text.trim().slice(0, 800) : "";
  if (text.length < 8) return NextResponse.json({ error: "Tell us a little more about yourself." }, { status: 400 });

  // Skills students can say they have: the profile list plus any skill an organization added
  const dbSkills = await prisma.skill.findMany({ select: { name: true }, orderBy: { name: "asc" } });
  const skills = Array.from(new Set([...SKILLS, ...dbSkills.map((s) => s.name)]));
  const profile = await profileFromText(text, CAUSES, skills);
  return NextResponse.json(profile);
}
