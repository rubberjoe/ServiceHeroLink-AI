import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { forget, memoryState, setMemoryOn } from "@/lib/hero/memory";

export const dynamic = "force-dynamic";

async function studentId() {
  const session = await getServerSession(authOptions);
  return session?.user?.studentProfileId ?? null;
}

// What ServiceHero AI remembers, and whether memory is on
export async function GET() {
  const id = await studentId();
  if (!id) return NextResponse.json({ error: "Students only" }, { status: 401 });
  return NextResponse.json(await memoryState(id));
}

// { on: boolean } turns memory on or off (off also clears it)
export async function PUT(req: Request) {
  const id = await studentId();
  if (!id) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (typeof b.on !== "boolean") return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  await setMemoryOn(id, b.on);
  return NextResponse.json(await memoryState(id));
}

// ?id=<memory id> forgets one item; ?id=all forgets everything
export async function DELETE(req: Request) {
  const id = await studentId();
  if (!id) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const which = new URL(req.url).searchParams.get("id") ?? "";
  if (!which) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  await forget(id, which === "all" ? "all" : which);
  return NextResponse.json(await memoryState(id));
}
