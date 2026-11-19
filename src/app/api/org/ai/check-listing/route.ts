import { NextResponse } from "next/server";
import { orgAiAuth } from "@/lib/org-ai-auth";
import { checkListing } from "@/lib/listing-check";

// The org listing assistant: missing info + suggested skill tags. Nothing is saved here.
export async function POST(req: Request) {
  const auth = await orgAiAuth({ aiCall: true });
  if ("error" in auth) return auth.error;
  const b = await req.json().catch(() => ({}));
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
  const title = str(b.title, 200);
  const description = str(b.description, 5000);
  if (title.trim().length < 3 && description.trim().length < 20) return NextResponse.json({ error: "Add a title and description first." }, { status: 400 });
  const num = (v: unknown) => (v === "" || v == null || !Number.isFinite(Number(v)) ? null : Number(v));
  try {
    return NextResponse.json(
      await checkListing({
        title,
        description,
        requirements: str(b.requirements, 2000),
        address: str(b.address, 200),
        city: str(b.city, 100),
        zipCode: str(b.zipCode, 10),
        isRemote: b.isRemote === true,
        startDate: str(b.startDate, 30) || null,
        startTime: str(b.startTime, 10) || null,
        endTime: str(b.endTime, 10) || null,
        daysOfWeek: Array.isArray(b.daysOfWeek) ? b.daysOfWeek.filter((d: unknown) => typeof d === "string").slice(0, 7) : [],
        minAge: num(b.minAge),
        spotsAvailable: num(b.spotsAvailable),
      })
    );
  } catch {
    return NextResponse.json({ error: "The assistant couldn't check this right now. Try again." }, { status: 502 });
  }
}
