import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ratingSummary } from "@/lib/ratings";
import { DEMO_ORG_SLUG, DEMO_STATUS } from "@/lib/demo";
import {
  requireSession,
  requireOrgPermission,
  sanitizeText,
  isSafeImageUrl,
  uniqueSlug,
  writeAuditLog,
} from "@/lib/permissions";

export async function GET(
  _req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const org = await prisma.organization.findUnique({
    where: { slug: params.slug },
    include: {
      opportunities: {
        where: { status: { in: params.slug === DEMO_ORG_SLUG ? ["OPEN", "CLOSED", DEMO_STATUS] : ["OPEN", "CLOSED"] } },
        orderBy: { createdAt: "desc" },
        take: 20,
        include: {
          categories: { include: { category: true } },
        },
      },
      _count: {
        select: {
          opportunities: { where: { status: "OPEN" } },
          members: true,
        },
      },
    },
  });

  if (!org || org.verificationStatus === "SUSPENDED") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Increment views (non-blocking best-effort)
  prisma.organization
    .update({
      where: { id: org.id },
      data: { profileViews: { increment: 1 } },
    })
    .catch(() => {});

  return NextResponse.json({
    ratings: await ratingSummary(org.id),
    id: org.id,
    slug: org.slug,
    name: org.name,
    tagline: org.tagline,
    description: org.description,
    mission: org.mission,
    whyVolunteer: org.whyVolunteer,
    ourImpact: org.ourImpact,
    logoUrl: org.logoUrl,
    coverUrl: org.coverUrl,
    website: org.website,
    email: org.email,
    phone: org.phone,
    city: org.city,
    state: org.state,
    zipCode: org.zipCode,
    causes: org.causes ? JSON.parse(org.causes) : [],
    socialLinks: org.socialLinks ? JSON.parse(org.socialLinks) : {},
    galleryUrls: org.galleryUrls ? JSON.parse(org.galleryUrls) : [],
    themeColor: org.themeColor,
    orgType: org.orgType,
    verificationStatus: org.verificationStatus,
    activeOpportunities: org._count.opportunities,
    memberCount: org._count.members,
    opportunities: org.opportunities.map((o) => ({
      id: o.id,
      title: o.title,
      description: o.description?.slice(0, 200),
      city: o.city,
      state: o.state,
      startDate: o.startDate,
      coverImageUrl: o.coverImageUrl,
      status: o.status,
      categories: o.categories.map((c) => c.category.name),
    })),
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const auth = await requireSession();
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const org = await prisma.organization.findUnique({
    where: { slug: params.slug },
  });
  if (!org) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const perm = await requireOrgPermission(auth.user.id, org.id, "ADMIN");
  if (perm.error) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (org.verificationStatus === "SUSPENDED") {
    return NextResponse.json(
      { error: "Organization is suspended" },
      { status: 403 }
    );
  }

  const body = await req.json();

  // Never allow client to set verificationStatus
  const data: Record<string, unknown> = {};
  if (body.name !== undefined) data.name = sanitizeText(body.name, 200);
  if (body.tagline !== undefined) data.tagline = sanitizeText(body.tagline, 200);
  if (body.description !== undefined)
    data.description = sanitizeText(body.description, 5000);
  if (body.mission !== undefined) data.mission = sanitizeText(body.mission, 5000);
  if (body.whyVolunteer !== undefined)
    data.whyVolunteer = sanitizeText(body.whyVolunteer, 5000);
  if (body.ourImpact !== undefined)
    data.ourImpact = sanitizeText(body.ourImpact, 5000);
  if (body.website !== undefined) {
    const w = String(body.website || "").slice(0, 500);
    data.website = w.startsWith("http") ? w : w ? `https://${w}` : null;
  }
  if (body.email !== undefined) data.email = sanitizeText(body.email, 200);
  if (body.phone !== undefined) data.phone = sanitizeText(body.phone, 40);
  if (body.city !== undefined) data.city = sanitizeText(body.city, 100);
  if (body.state !== undefined) data.state = sanitizeText(body.state, 50);
  if (body.zipCode !== undefined) data.zipCode = sanitizeText(body.zipCode, 10);
  if (body.orgType !== undefined) data.orgType = sanitizeText(body.orgType, 40);
  if (body.themeColor !== undefined) {
    const c = String(body.themeColor);
    data.themeColor = /^#[0-9a-fA-F]{6}$/.test(c) ? c : "#16a34a";
  }
  if (body.logoUrl !== undefined) {
    data.logoUrl = isSafeImageUrl(body.logoUrl) ? body.logoUrl : null;
  }
  if (body.coverUrl !== undefined) {
    data.coverUrl = isSafeImageUrl(body.coverUrl) ? body.coverUrl : null;
  }
  if (Array.isArray(body.causes)) {
    data.causes = JSON.stringify(
      body.causes.map((c: string) => sanitizeText(c, 50)).slice(0, 15)
    );
  }
  if (body.socialLinks && typeof body.socialLinks === "object") {
    const allowed = ["twitter", "facebook", "instagram", "linkedin"];
    const clean: Record<string, string> = {};
    for (const k of allowed) {
      if (body.socialLinks[k]) {
        clean[k] = sanitizeText(body.socialLinks[k], 300);
      }
    }
    data.socialLinks = JSON.stringify(clean);
  }
  if (Array.isArray(body.galleryUrls)) {
    data.galleryUrls = JSON.stringify(
      body.galleryUrls.filter(isSafeImageUrl).slice(0, 12)
    );
  }
  if (body.name && body.name !== org.name) {
    data.slug = await uniqueSlug(body.name, org.id);
  }

  const updated = await prisma.organization.update({
    where: { id: org.id },
    data,
  });

  await writeAuditLog({
    actorId: auth.user.id,
    action: "ORG_PROFILE_UPDATED",
    targetType: "ORGANIZATION",
    targetId: org.id,
  });

  return NextResponse.json({
    id: updated.id,
    slug: updated.slug,
    name: updated.name,
    verificationStatus: updated.verificationStatus,
  });
}
