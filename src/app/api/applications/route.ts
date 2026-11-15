import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEMO_STATUS, isDemoEmail } from "@/lib/demo";
import { hasEnded } from "@/lib/listing-dates";
import { loadStudentContext, scoreListing } from "@/lib/recommend";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.studentProfileId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { opportunityId, answers, message } = await req.json();
    if (!opportunityId) {
      return NextResponse.json({ error: "Missing opportunityId" }, { status: 400 });
    }
    // Demo accounts can look around but never message real organizations
    if (isDemoEmail(session.user.email)) {
      const target = await prisma.volunteerOpportunity.findUnique({ where: { id: opportunityId }, select: { status: true } });
      if (target?.status !== DEMO_STATUS) {
        return NextResponse.json({ error: "This is a demo account, so it can't contact real organizations. Sign up free to apply!" }, { status: 403 });
      }
    }

    const existing = await prisma.application.findUnique({
      where: {
        studentId_opportunityId: {
          studentId: session.user.studentProfileId,
          opportunityId,
        },
      },
    });
    if (existing) {
      return NextResponse.json({ error: "Already applied" }, { status: 400 });
    }

    const profile = await prisma.studentProfile.findUnique({
      where: { id: session.user.studentProfileId },
    });
    const opp = await prisma.volunteerOpportunity.findUnique({
      where: { id: opportunityId },
      include: {
        categories: { include: { category: true } },
        requiredSkills: { include: { skill: true } },
      },
    });

    if (!opp || !profile) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // Block applying to past opportunities
    if (hasEnded(opp)) {
      return NextResponse.json({ error: "This event has ended" }, { status: 400 });
    }

    // Age limits are hard rules: a 16-year-old can't apply to an ages 14-15 program
    if (profile.age != null && ((opp.minAge != null && profile.age < opp.minAge) || (opp.maxAge != null && profile.age > opp.maxAge))) {
      return NextResponse.json({ error: "You're outside the age range for this opportunity." }, { status: 400 });
    }

    if (opp.status !== "OPEN" && !(opp.status === DEMO_STATUS && isDemoEmail(session.user.email))) {
      return NextResponse.json(
        { error: "This opportunity is no longer accepting applications" },
        { status: 400 }
      );
    }

    const ctx = await loadStudentContext(profile);
    const match = ctx ? scoreListing(ctx, opp) : { score: null, reasons: [] as string[] };

    const application = await prisma.application.create({
      data: {
        studentId: session.user.studentProfileId,
        opportunityId,
        status: "SUBMITTED",
        answers: answers ? JSON.stringify(answers) : null,
        message: message || null,
        matchScore: match.score,
        matchReasons: JSON.stringify(match.reasons),
      },
    });

    return NextResponse.json(application);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to apply" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.user.role === "STUDENT" && session.user.studentProfileId) {
      const apps = await prisma.application.findMany({
        where: { studentId: session.user.studentProfileId },
        include: {
          opportunity: {
            include: { organization: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json(apps);
    }

    if (session.user.role === "ORGANIZATION" && session.user.organizationId) {
      const apps = await prisma.application.findMany({
        where: {
          opportunity: { organizationId: session.user.organizationId },
        },
        include: {
          student: {
            include: { user: true },
          },
          opportunity: true,
        },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json(apps);
    }

    return NextResponse.json([]);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { applicationId, status, hours } = await req.json();
    if (!applicationId || !status) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }
    if (!["SUBMITTED", "REVIEWING", "ACCEPTED", "REJECTED", "COMPLETED"].includes(status)) {
      return NextResponse.json({ error: "Unknown status" }, { status: 400 });
    }
    const hoursNum = hours == null || hours === "" ? null : Number(hours);
    if (status === "COMPLETED" && hoursNum != null && (!Number.isFinite(hoursNum) || hoursNum <= 0 || hoursNum > 24)) {
      return NextResponse.json({ error: "Hours should be more than 0 and at most 24." }, { status: 400 });
    }

    const app = await prisma.application.findUnique({
      where: { id: applicationId },
      include: { opportunity: true },
    });

    if (!app || app.opportunity.organizationId !== session.user.organizationId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (!(ALLOWED_NEXT[app.status] ?? []).includes(status)) {
      return NextResponse.json(
        { error: app.status === "COMPLETED" ? "This application is already completed." : status === "COMPLETED" ? "Accept the application before marking it completed." : "That status change isn't allowed." },
        { status: 400 }
      );
    }

    const updated = await prisma.application.update({
      where: { id: applicationId },
      data: { status },
    });

    // If completed and hours provided, record hours
    // Only the first time it's marked completed, so hours are never recorded twice
    if (status === "COMPLETED" && app.status !== "COMPLETED" && hoursNum != null && hoursNum > 0) {
      await prisma.volunteerHour.create({
        data: {
          studentId: app.studentId,
          opportunityId: app.opportunityId,
          hours: Math.round(hoursNum * 4) / 4,
          verified: true,
        },
      });
      await prisma.studentProfile.update({
        where: { id: app.studentId },
        data: { totalHours: { increment: Math.round(hoursNum * 4) / 4 } },
      });
      // Free a spot if needed logic can go here
    }

    if (status === "ACCEPTED") {
      await prisma.volunteerOpportunity.update({
        where: { id: app.opportunityId },
        data: { spotsFilled: { increment: 1 } },
      });
    } else if (status === "REJECTED" && app.status === "ACCEPTED" && app.opportunity.spotsFilled > 0) {
      await prisma.volunteerOpportunity.update({
        where: { id: app.opportunityId },
        data: { spotsFilled: { decrement: 1 } },
      });
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

// Which status an application can move to next (completed is final; only accepted volunteers complete)
const ALLOWED_NEXT: Record<string, string[]> = {
  SUBMITTED: ["REVIEWING", "ACCEPTED", "REJECTED"],
  REVIEWING: ["ACCEPTED", "REJECTED"],
  ACCEPTED: ["COMPLETED", "REJECTED"],
  REJECTED: ["REVIEWING", "ACCEPTED"],
  COMPLETED: [],
};

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.studentProfileId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { applicationId } = await req.json();
    if (!applicationId) {
      return NextResponse.json({ error: "Missing applicationId" }, { status: 400 });
    }

    const app = await prisma.application.findUnique({
      where: { id: applicationId },
    });

    if (!app || app.studentId !== session.user.studentProfileId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (app.status === "COMPLETED") {
      return NextResponse.json(
        { error: "Cannot withdraw a completed application" },
        { status: 400 }
      );
    }

    await prisma.application.delete({ where: { id: applicationId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
