import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ratingSummary } from "@/lib/ratings";
import { getCoordsFromZip, haversineDistance } from "@/lib/matching";
import { loadStudentContext, scoreListing, SCORING_INCLUDE } from "@/lib/recommend";
import { parseSkillTags } from "@/lib/skills";
import { stripDemoMarker } from "@/lib/utils";
import { hasEnded } from "@/lib/listing-dates";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const opp = await prisma.volunteerOpportunity.findUnique({
      where: { id: params.id },
      include: SCORING_INCLUDE,
    });

    if (!opp) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    let matchScore: number | null = null;
    let fitScore: number | null = null;
    let growthScore: number | null = null;
    let hiddenBecause: string | null = null;
    let outsideAge = false;
    let matchReasons: string[] = [];
    let matchBreakdown: { label: string; earned: number; weight: number }[] = [];
    let distance: number | null = null;
    let hasApplied = false;
    let isSaved = false;
    let applicationStatus: string | null = null;

    if (session?.user?.studentProfileId) {
      const ctx = await loadStudentContext(session.user.studentProfileId);
      const profile = ctx?.profile;
      if (ctx && profile) {
        const scored = scoreListing(ctx, opp);
        matchScore = scored.score;
        fitScore = scored.fit;
        growthScore = scored.growth;
        matchReasons = scored.reasons;
        matchBreakdown = scored.breakdown;
        // Opened directly (e.g. from a link): show it, but say why it's left out of recommendations
        hiddenBecause = scored.hiddenBecause;
        outsideAge = scored.outsideAge;

        if (!opp.isRemote && profile.zipCode && opp.zipCode) {
          const s = getCoordsFromZip(profile.zipCode);
          const o =
            opp.latitude && opp.longitude
              ? { lat: opp.latitude, lng: opp.longitude }
              : getCoordsFromZip(opp.zipCode);
          if (s && o) distance = haversineDistance(s.lat, s.lng, o.lat, o.lng);
        }

        const app = await prisma.application.findUnique({
          where: {
            studentId_opportunityId: {
              studentId: profile.id,
              opportunityId: opp.id,
            },
          },
        });
        if (app) {
          hasApplied = true;
          applicationStatus = app.status;
        }

        const saved = await prisma.savedOpportunity.findUnique({
          where: {
            studentId_opportunityId: {
              studentId: profile.id,
              opportunityId: opp.id,
            },
          },
        });
        isSaved = !!saved;
      }
    }

    return NextResponse.json({
      id: opp.id,
      title: opp.title,
      description: stripDemoMarker(opp.description),
      requirements: stripDemoMarker(opp.requirements) || null,
      organization: {
        id: opp.organization.id,
        name: opp.organization.name,
        slug: (opp.organization as any).slug,
        description: stripDemoMarker(opp.organization.description),
        email: opp.organization.email,
        phone: opp.organization.phone,
        city: opp.organization.city,
        state: opp.organization.state,
        ratings: await ratingSummary(opp.organization.id),
      },
      city: opp.city,
      state: opp.state,
      zipCode: opp.zipCode,
      startDate: opp.startDate,
      endDate: opp.endDate,
      startTime: opp.startTime,
      endTime: opp.endTime,
      daysOfWeek: opp.daysOfWeek ? JSON.parse(opp.daysOfWeek) : [],
      spotsAvailable: opp.spotsAvailable,
      spotsFilled: opp.spotsFilled,
      minAge: opp.minAge,
      maxAge: opp.maxAge,
      isRemote: opp.isRemote,
      status: opp.status,
      applicationQuestions: opp.applicationQuestions
        ? JSON.parse(opp.applicationQuestions)
        : [],
      categories: opp.categories.map((c) => c.category.name),
      skills: opp.requiredSkills.map((s) => ({
        name: s.skill.name,
        required: s.isRequired,
      })),
      careerSkills: parseSkillTags(opp.skillTags),
      skillTagSource: opp.skillTagSource,
      setting: opp.setting,
      matchScore,
      fitScore,
      growthScore,
      hiddenBecause,
      outsideAge,
      hasEnded: hasEnded(opp),
      matchReasons,
      matchBreakdown,
      distance,
      hasApplied,
      isSaved,
      applicationStatus,
      verificationStatus: (opp.organization as any).verificationStatus,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
