-- Engagement pack: goals, school leaderboard, counselor links, reminders, waitlists,
-- ratings, thank-you notes, push subscriptions, Discover skips.
-- Additive and idempotent: never drops or rewrites existing data.

-- ========== StudentProfile ==========
ALTER TABLE "StudentProfile" ADD COLUMN IF NOT EXISTS "school" TEXT;
ALTER TABLE "StudentProfile" ADD COLUMN IF NOT EXISTS "leaderboardOptIn" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "StudentProfile" ADD COLUMN IF NOT EXISTS "hourGoal" DOUBLE PRECISION;
ALTER TABLE "StudentProfile" ADD COLUMN IF NOT EXISTS "hourGoalLabel" TEXT;
ALTER TABLE "StudentProfile" ADD COLUMN IF NOT EXISTS "hourGoalDue" TIMESTAMP(3);
ALTER TABLE "StudentProfile" ADD COLUMN IF NOT EXISTS "recordToken" TEXT;
ALTER TABLE "StudentProfile" ADD COLUMN IF NOT EXISTS "urgentAlerts" BOOLEAN NOT NULL DEFAULT true;
CREATE UNIQUE INDEX IF NOT EXISTS "StudentProfile_recordToken_key" ON "StudentProfile"("recordToken");

-- ========== ShiftAssignment reminders ==========
ALTER TABLE "ShiftAssignment" ADD COLUMN IF NOT EXISTS "remindedDayAt" TIMESTAMP(3);
ALTER TABLE "ShiftAssignment" ADD COLUMN IF NOT EXISTS "remindedHourAt" TIMESTAMP(3);

-- ========== Shift urgent alerts ==========
ALTER TABLE "Shift" ADD COLUMN IF NOT EXISTS "urgentAlertAt" TIMESTAMP(3);

-- ========== PushSubscription ==========
CREATE TABLE IF NOT EXISTS "PushSubscription" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PushSubscription_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "PushSubscription_endpoint_key" ON "PushSubscription"("endpoint");
CREATE INDEX IF NOT EXISTS "PushSubscription_userId_idx" ON "PushSubscription"("userId");

-- ========== ShiftWaitlist ==========
CREATE TABLE IF NOT EXISTS "ShiftWaitlist" (
    "id" TEXT NOT NULL,
    "shiftId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ShiftWaitlist_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ShiftWaitlist_shiftId_roleId_studentId_key" ON "ShiftWaitlist"("shiftId", "roleId", "studentId");
CREATE INDEX IF NOT EXISTS "ShiftWaitlist_shiftId_roleId_createdAt_idx" ON "ShiftWaitlist"("shiftId", "roleId", "createdAt");

-- ========== OpportunitySkip ==========
CREATE TABLE IF NOT EXISTS "OpportunitySkip" (
    "studentId" TEXT NOT NULL,
    "opportunityId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OpportunitySkip_pkey" PRIMARY KEY ("studentId", "opportunityId")
);

-- ========== ShiftRating ==========
CREATE TABLE IF NOT EXISTS "ShiftRating" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "positive" BOOLEAN NOT NULL,
    "tags" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ShiftRating_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ShiftRating_assignmentId_key" ON "ShiftRating"("assignmentId");
CREATE INDEX IF NOT EXISTS "ShiftRating_organizationId_idx" ON "ShiftRating"("organizationId");

-- ========== ThankYouNote ==========
CREATE TABLE IF NOT EXISTS "ThankYouNote" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ThankYouNote_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ThankYouNote_assignmentId_key" ON "ThankYouNote"("assignmentId");
CREATE INDEX IF NOT EXISTS "ThankYouNote_studentId_idx" ON "ThankYouNote"("studentId");

-- FKs (idempotent)

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PushSubscription_userId_fkey') THEN
    ALTER TABLE "PushSubscription"
      ADD CONSTRAINT "PushSubscription_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ShiftWaitlist_shiftId_fkey') THEN
    ALTER TABLE "ShiftWaitlist"
      ADD CONSTRAINT "ShiftWaitlist_shiftId_fkey"
      FOREIGN KEY ("shiftId") REFERENCES "Shift"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ShiftWaitlist_roleId_fkey') THEN
    ALTER TABLE "ShiftWaitlist"
      ADD CONSTRAINT "ShiftWaitlist_roleId_fkey"
      FOREIGN KEY ("roleId") REFERENCES "ShiftRole"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ShiftWaitlist_studentId_fkey') THEN
    ALTER TABLE "ShiftWaitlist"
      ADD CONSTRAINT "ShiftWaitlist_studentId_fkey"
      FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'OpportunitySkip_studentId_fkey') THEN
    ALTER TABLE "OpportunitySkip"
      ADD CONSTRAINT "OpportunitySkip_studentId_fkey"
      FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'OpportunitySkip_opportunityId_fkey') THEN
    ALTER TABLE "OpportunitySkip"
      ADD CONSTRAINT "OpportunitySkip_opportunityId_fkey"
      FOREIGN KEY ("opportunityId") REFERENCES "VolunteerOpportunity"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ShiftRating_assignmentId_fkey') THEN
    ALTER TABLE "ShiftRating"
      ADD CONSTRAINT "ShiftRating_assignmentId_fkey"
      FOREIGN KEY ("assignmentId") REFERENCES "ShiftAssignment"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ShiftRating_studentId_fkey') THEN
    ALTER TABLE "ShiftRating"
      ADD CONSTRAINT "ShiftRating_studentId_fkey"
      FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ShiftRating_organizationId_fkey') THEN
    ALTER TABLE "ShiftRating"
      ADD CONSTRAINT "ShiftRating_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ThankYouNote_assignmentId_fkey') THEN
    ALTER TABLE "ThankYouNote"
      ADD CONSTRAINT "ThankYouNote_assignmentId_fkey"
      FOREIGN KEY ("assignmentId") REFERENCES "ShiftAssignment"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ThankYouNote_studentId_fkey') THEN
    ALTER TABLE "ThankYouNote"
      ADD CONSTRAINT "ThankYouNote_studentId_fkey"
      FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ThankYouNote_organizationId_fkey') THEN
    ALTER TABLE "ThankYouNote"
      ADD CONSTRAINT "ThankYouNote_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
