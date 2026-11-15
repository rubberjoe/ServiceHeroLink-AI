import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/permissions";
import { importDupageOrgs } from "@/lib/import-dupage-orgs";

export const maxDuration = 60;

// Admin-only, additive import of the DuPage organizations (never deletes data).
export async function POST() {
  const auth = await requireAdmin();
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  try {
    const result = await importDupageOrgs();
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    console.error("import-dupage-orgs failed", e);
    return NextResponse.json({ error: "Import failed — see server logs." }, { status: 500 });
  }
}
