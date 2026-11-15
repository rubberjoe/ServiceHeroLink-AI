import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { findSimilarListings } from "@/lib/flyer-match";
import { cleanPlanInput } from "@/lib/personal-plans";

// Looks for listings already on the site that match a flyer the student found.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.studentProfileId) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const cleaned = cleanPlanInput(await req.json().catch(() => ({})));
  if ("error" in cleaned) return NextResponse.json(cleaned, { status: 400 });
  const p = cleaned.plan;
  const matches = await findSimilarListings({
    title: p.title,
    organizationName: p.organizationName ?? undefined,
    description: p.description ?? undefined,
    city: p.city ?? undefined,
    zipCode: p.zipCode ?? undefined,
    startDate: p.date ? p.date.toISOString().slice(0, 10) : undefined,
    categories: p.categories,
  });
  return NextResponse.json({ matches });
}
