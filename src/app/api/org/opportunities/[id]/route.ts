import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireOrgPermission, sanitizeText, writeAuditLog } from "@/lib/permissions";
import { checkListingSafety, FLAG_LABELS, parseFlags } from "@/lib/safety";
import { getCoordsFromZip } from "@/lib/matching";
import { canonicalCause } from "@/lib/causes";
import { saveTags, tagListing } from "@/lib/skill-tagger";
import { approvedTags } from "@/lib/listing-check";
import { embed, listingEmbedText } from "@/lib/embeddings";
import { DEMO_ORG_SLUG, DEMO_STATUS } from "@/lib/demo-shared";

/**
 * An organization's own listing: load it into the edit form (GET), save edits (PUT), or
 * close / reopen / publish it (PATCH). A listing the safety check flags goes to the admin
 * review queue instead of going live, and an organization can never approve or un-remove a
 * listing itself. Demo listings stay inside the demo sandbox.
 */

async function ownListing(id: string, minRole: "VIEWER" | "EDITOR" = "EDITOR") {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  const opp = await prisma.volunteerOpportunity.findUnique({
    where: { id },
    include: {
      organization: { select: { slug: true } },
      categories: { include: { category: true } },
      requiredSkills: { include: { skill: true } },
    },
  });
  if (!opp) return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  const perm = await requireOrgPermission(session.user.id, opp.organizationId, minRole);
  if ("error" in perm && perm.error) return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { opp, userId: session.user.id, perm, isDemo: opp.status === DEMO_STATUS || opp.organization.slug === DEMO_ORG_SLUG };
}

const list = (raw: string | null): string[] => {
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const r = await ownListing(params.id, "VIEWER");
  if (r.error) return r.error;
  const o = r.opp;
  return NextResponse.json({
    status: o.status,
    form: {
      title: o.title,
      description: o.description,
      requirements: o.requirements ?? "",
      address: o.address ?? "",
      city: o.city ?? "",
      state: o.state ?? "",
      zipCode: o.zipCode ?? "",
      startDate: o.startDate ? o.startDate.toISOString().slice(0, 10) : "",
      startTime: o.startTime ?? "",
      endTime: o.endTime ?? "",
      daysOfWeek: list(o.daysOfWeek),
      spotsAvailable: o.spotsAvailable,
      minAge: o.minAge ?? 14,
      maxAge: o.maxAge != null ? String(o.maxAge) : "",
      categories: o.categories.map((c) => c.category.name),
      requiredSkills: o.requiredSkills.filter((s) => s.isRequired).map((s) => s.skill.name),
      preferredSkills: o.requiredSkills.filter((s) => !s.isRequired).map((s) => s.skill.name),
      questions: list(o.applicationQuestions).join("\n"),
    },
  });
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const r = await ownListing(params.id);
  if (r.error) return r.error;
  const { opp, userId, perm, isDemo } = r;
  if (opp.status === "REMOVED") {
    return NextResponse.json({ error: "An admin removed this listing, so it can't be edited." }, { status: 400 });
  }
  if (perm.org?.verificationStatus === "SUSPENDED") {
    return NextResponse.json({ error: "Organization is suspended and cannot edit opportunities" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const title = sanitizeText(body.title, 200);
  const description = sanitizeText(body.description, 10000);
  if (!title || !description) return NextResponse.json({ error: "Title and description required" }, { status: 400 });
  const requirements = body.requirements ? sanitizeText(body.requirements, 5000) : null;
  const address = body.address ? sanitizeText(body.address, 200) : null;
  const zipCode = body.zipCode ? sanitizeText(body.zipCode, 10) : null;
  const coords = zipCode ? getCoordsFromZip(zipCode) : null;
  const startDate = typeof body.startDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.startDate) ? new Date(body.startDate) : null;
  const hhmm = (t: unknown) => (typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t) ? t : null);
  const startTime = hhmm(body.startTime);
  const endTime = hhmm(body.endTime);
  if (startTime && endTime && endTime <= startTime) return NextResponse.json({ error: "The end time needs to be after the start time." }, { status: 400 });
  const spotsAvailable = Math.min(500, Math.max(1, Number(body.spotsAvailable) || 10));
  if (spotsAvailable < opp.spotsFilled) {
    return NextResponse.json({ error: `${opp.spotsFilled} volunteers are already signed up, so spots can't go below ${opp.spotsFilled}.` }, { status: 400 });
  }
  const age = (a: unknown) => (a === "" || a == null ? null : Math.min(100, Math.max(13, Number(a) || 13)));
  const minAge = age(body.minAge);
  const maxAge = age(body.maxAge);
  if (minAge != null && maxAge != null && maxAge < minAge) return NextResponse.json({ error: "Max age can't be below min age." }, { status: 400 });

  const categoryIds: string[] = [];
  for (const name of Array.isArray(body.categories) ? body.categories.slice(0, 5) : []) {
    const n = canonicalCause(sanitizeText(String(name), 50));
    if (!n) continue;
    const cat = (await prisma.category.findUnique({ where: { name: n } })) ?? (await prisma.category.create({ data: { name: n } }));
    if (!categoryIds.includes(cat.id)) categoryIds.push(cat.id);
  }
  const skillData: { skillId: string; isRequired: boolean }[] = [];
  for (const s of Array.isArray(body.skills) ? body.skills.slice(0, 20) : []) {
    const name = sanitizeText(String(s?.name ?? s), 50);
    if (!name) continue;
    const skill = (await prisma.skill.findUnique({ where: { name } })) ?? (await prisma.skill.create({ data: { name } }));
    if (!skillData.some((x) => x.skillId === skill.id)) skillData.push({ skillId: skill.id, isRequired: !!s?.required });
  }

  // Edited text gets the same safety check as a new listing
  const safety = await checkListingSafety({ title, description, requirements, address });
  let status = opp.status;
  if (!isDemo) {
    if (safety.flagged && (status === "OPEN" || status === "FILLED")) status = "PENDING_REVIEW";
    else if (!safety.flagged && status === "PENDING_REVIEW") status = "OPEN";
  }

  await prisma.$transaction([
    prisma.opportunityCategory.deleteMany({ where: { opportunityId: opp.id } }),
    prisma.opportunitySkill.deleteMany({ where: { opportunityId: opp.id } }),
    prisma.volunteerOpportunity.update({
      where: { id: opp.id },
      data: {
        title,
        description,
        requirements,
        address,
        city: body.city ? sanitizeText(body.city, 100) : null,
        state: body.state ? sanitizeText(body.state, 50) : null,
        zipCode,
        latitude: coords?.lat ?? opp.latitude,
        longitude: coords?.lng ?? opp.longitude,
        startDate,
        startTime,
        endTime,
        daysOfWeek: Array.isArray(body.daysOfWeek) ? JSON.stringify(body.daysOfWeek.filter((d: unknown) => typeof d === "string")) : null,
        spotsAvailable,
        minAge,
        maxAge,
        status,
        safetyFlags: safety.flags.length ? JSON.stringify(safety.flags) : null,
        applicationQuestions: Array.isArray(body.applicationQuestions)
          ? JSON.stringify((body.applicationQuestions as unknown[]).map((q) => sanitizeText(String(q), 300)).filter(Boolean).slice(0, 10))
          : null,
        categories: { create: categoryIds.map((categoryId) => ({ categoryId })) },
        requiredSkills: { create: skillData },
      },
    }),
  ]);

  // The text changed, so the skill tags and meaning vector are refreshed too
  const approved = approvedTags(body.approvedSkillTags, { title, description, requirements });
  await (approved?.length ? Promise.resolve({ tags: approved, setting: "unknown" as const, source: "org" as const }) : tagListing({ title, description, requirements }))
    .then((t) => saveTags(opp.id, t))
    .catch((err) => console.error("Re-tagging edited listing failed:", err));
  await embed([listingEmbedText({ title, description })])
    .then((v) => v && prisma.volunteerOpportunity.update({ where: { id: opp.id }, data: { embedding: v[0] } }))
    .catch((err) => console.error("Re-embedding edited listing failed:", err));

  await writeAuditLog({
    actorId: userId,
    action: "OPPORTUNITY_EDITED",
    targetType: "OPPORTUNITY",
    targetId: opp.id,
    metadata: { from: opp.status, to: status, flags: safety.flags.map((f) => f.type) },
  }).catch(() => {});

  return NextResponse.json({
    status,
    pendingReview: status === "PENDING_REVIEW",
    safetyFlags: safety.flags.map((f) => ({ label: FLAG_LABELS[f.type], evidence: f.evidence })),
  });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const r = await ownListing(params.id);
  if (r.error) return r.error;
  const { opp, userId, isDemo } = r;

  const { action } = (await req.json().catch(() => ({}))) as { action?: string };
  let status: string;
  if (action === "close" && (opp.status === "OPEN" || opp.status === "FILLED" || opp.status === DEMO_STATUS)) {
    status = "CLOSED";
  } else if (action === "open" && (opp.status === "CLOSED" || opp.status === "DRAFT" || opp.status === "FILLED")) {
    // A demo listing reopens inside the demo sandbox, never as a public listing
    status = isDemo ? DEMO_STATUS : parseFlags(opp.safetyFlags).length ? "PENDING_REVIEW" : "OPEN";
  } else {
    const why: Record<string, string> = {
      PENDING_REVIEW: "This listing is waiting for an admin's safety review.",
      REMOVED: "An admin removed this listing. Contact support if you think that's a mistake.",
      ARCHIVED: "This listing is archived.",
      OPEN: "This listing is already open.",
      [DEMO_STATUS]: "This listing is already open.",
      CLOSED: "This listing is already closed.",
    };
    return NextResponse.json({ error: why[opp.status] ?? "That change isn't possible for this listing." }, { status: 400 });
  }

  await prisma.volunteerOpportunity.update({ where: { id: opp.id }, data: { status } });
  await writeAuditLog({
    actorId: userId,
    action: status === "CLOSED" ? "OPPORTUNITY_CLOSED" : "OPPORTUNITY_OPENED",
    targetType: "OPPORTUNITY",
    targetId: opp.id,
    metadata: { from: opp.status, to: status },
  }).catch(() => {});

  return NextResponse.json({ status });
}

/** Delete a listing for good, but only while nobody has applied or signed up for a shift. */
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const r = await ownListing(params.id);
  if (r.error) return r.error;
  const { opp, userId } = r;

  const [applications, signups, waitlist] = await Promise.all([
    prisma.application.count({ where: { opportunityId: opp.id } }),
    prisma.shiftAssignment.count({ where: { shift: { opportunityId: opp.id } } }),
    prisma.shiftWaitlist.count({ where: { shift: { opportunityId: opp.id } } }),
  ]);
  if (applications + signups + waitlist > 0) {
    return NextResponse.json(
      { error: "Students have already signed up for this listing, so it can't be deleted. Close it instead." },
      { status: 400 }
    );
  }

  await prisma.volunteerOpportunity.delete({ where: { id: opp.id } });
  await writeAuditLog({
    actorId: userId,
    action: "OPPORTUNITY_DELETED",
    targetType: "OPPORTUNITY",
    targetId: opp.id,
    metadata: { title: opp.title },
  }).catch(() => {});
  return NextResponse.json({ ok: true });
}
