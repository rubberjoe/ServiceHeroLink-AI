import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/permissions";
import { seedDemoStudents } from "@/lib/seed-demo-students";

export const maxDuration = 60;

// Admin-only, additive: creates demo students and registers them for matching opportunities.
export async function POST() {
  const auth = await requireAdmin();
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  try {
    return NextResponse.json({ ok: true, ...(await seedDemoStudents()) });
  } catch (e) {
    console.error("seed-demo-students failed", e);
    return NextResponse.json({ error: "Failed — see server logs." }, { status: 500 });
  }
}
