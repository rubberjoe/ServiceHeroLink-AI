import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { uniqueSlug, writeAuditLog, sanitizeText } from "@/lib/permissions";
import { Prisma } from "@prisma/client";
import { ADULT_AGE, CONSENT_REQUIRED, MIN_AGE, TOO_YOUNG } from "@/lib/consent";

const registerSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(6).max(200),
  name: z.string().min(2).max(120),
  role: z.enum(["STUDENT", "ORGANIZATION"]),
  age: z.number().int().min(MIN_AGE, TOO_YOUNG).max(120).optional(),
  parentConsent: z.boolean().optional(),
  zipCode: z.string().max(10).optional(),
  orgName: z.string().min(2).max(200).optional(),
});

function logRegisterError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    console.error("[register] Prisma error", {
      code: error.code,
      meta: error.meta,
      // message can contain table/column names — useful for ops, no secrets
      message: String(error.message).slice(0, 300),
    });
    return;
  }
  if (error instanceof z.ZodError) {
    console.error("[register] Validation error", error.errors[0]?.message);
    return;
  }
  console.error(
    "[register] Unexpected error",
    error instanceof Error ? error.message.slice(0, 300) : "unknown"
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = registerSchema.parse(body);

    // Never allow client to register as ADMIN
    if (data.role !== "STUDENT" && data.role !== "ORGANIZATION") {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase() },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    const email = data.email.toLowerCase();
    const name = sanitizeText(data.name, 120);

    if (data.role === "STUDENT") {
      if (data.age === undefined) {
        return NextResponse.json({ error: "Please enter your age." }, { status: 400 });
      }
      const minor = data.age < ADULT_AGE;
      if (minor && data.parentConsent !== true) {
        return NextResponse.json({ error: CONSENT_REQUIRED }, { status: 400 });
      }
      const user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          name,
          role: "STUDENT",
          status: "ACTIVE",
          studentProfile: {
            create: {
              age: data.age,
              parentConsentAt: minor ? new Date() : null,
              zipCode: data.zipCode || "",
              travelDistance: 15,
              interests: "[]",
              skills: "[]",
              preferredCategories: "[]",
              availableDays: "[]",
              availableTimes: "{}",
            },
          },
        },
        select: { id: true, email: true, name: true, role: true },
      });
      return NextResponse.json(user);
    }

    // Organization registration — starts PENDING
    if (!data.orgName && !data.name) {
      return NextResponse.json(
        { error: "Organization name is required" },
        { status: 400 }
      );
    }
    const orgName = sanitizeText(data.orgName || data.name, 200);
    const slug = await uniqueSlug(orgName);

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          name,
          role: "ORGANIZATION",
          status: "ACTIVE",
          organization: {
            create: {
              name: orgName,
              slug,
              email,
              zipCode: data.zipCode || "",
              verificationStatus: "PENDING",
            },
          },
        },
        include: { organization: true },
      });

      const org = user.organization!;

      await tx.organizationMember.create({
        data: {
          organizationId: org.id,
          userId: user.id,
          role: "OWNER",
        },
      });

      await tx.organizationVerification.create({
        data: {
          organizationId: org.id,
          status: "PENDING",
          officialEmail: email,
        },
      });

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: org.id,
        verificationStatus: "PENDING" as const,
      };
    });

    // Non-fatal audit (must not block registration)
    try {
      await writeAuditLog({
        actorId: result.id,
        action: "ORGANIZATION_REGISTERED",
        targetType: "ORGANIZATION",
        targetId: result.organizationId,
        metadata: { name: orgName, slug },
      });
    } catch (e) {
      console.error(
        "[register] audit log skipped",
        e instanceof Error ? e.message.slice(0, 200) : "unknown"
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    logRegisterError(error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.errors[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return NextResponse.json(
          { error: "Email already registered" },
          { status: 400 }
        );
      }
      // Schema drift / missing column or table
      if (error.code === "P2021" || error.code === "P2022") {
        return NextResponse.json(
          {
            error:
              "Service temporarily unavailable. Please try again shortly.",
          },
          { status: 503 }
        );
      }
    }

    return NextResponse.json(
      { error: "Registration failed" },
      { status: 500 }
    );
  }
}
