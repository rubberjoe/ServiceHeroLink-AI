import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { allowAiCall } from "@/lib/ai";
import { coachReflection } from "@/lib/reflections";

// Questions that help a student make a reflection more specific. Never writes it for them.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const id = session?.user?.studentProfileId;
  if (!id) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const text = typeof b.text === "string" ? b.text.trim().slice(0, 1500) : "";
  if (text.length < 10) return NextResponse.json({ error: "Write a sentence first, then ask for coaching." }, { status: 400 });
  if (!allowAiCall(`coach:${id}`, 6, 80)) return NextResponse.json({ error: "Try again in a minute." }, { status: 429 });
  return NextResponse.json(await coachReflection(text));
}
