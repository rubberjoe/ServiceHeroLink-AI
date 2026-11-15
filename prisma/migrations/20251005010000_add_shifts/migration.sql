-- Additive shift scheduling system (safe for existing production data)
-- Does NOT drop or alter existing tables/columns beyond new relations.

CREATE TABLE IF NOT EXISTS "Shift" (
    "id" TEXT NOT NULL,
    "opportunityId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "description" TEXT,
    "capacity" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Shift_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ShiftRole" (
    "id" TEXT NOT NULL,
    "shiftId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "capacity" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ShiftRole_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ShiftAssignment" (
    "id" TEXT NOT NULL,
    "shiftId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ASSIGNED',
    "notes" TEXT,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ShiftAssignment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "Shift_opportunityId_idx" ON "Shift"("opportunityId");
CREATE INDEX IF NOT EXISTS "Shift_date_idx" ON "Shift"("date");
CREATE INDEX IF NOT EXISTS "Shift_status_idx" ON "Shift"("status");
CREATE INDEX IF NOT EXISTS "ShiftRole_shiftId_idx" ON "ShiftRole"("shiftId");
CREATE INDEX IF NOT EXISTS "ShiftAssignment_shiftId_idx" ON "ShiftAssignment"("shiftId");
CREATE INDEX IF NOT EXISTS "ShiftAssignment_roleId_idx" ON "ShiftAssignment"("roleId");
CREATE INDEX IF NOT EXISTS "ShiftAssignment_studentId_idx" ON "ShiftAssignment"("studentId");
CREATE INDEX IF NOT EXISTS "ShiftAssignment_status_idx" ON "ShiftAssignment"("status");

-- Unique: one volunteer per role per shift
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ShiftAssignment_shiftId_roleId_studentId_key'
  ) THEN
    ALTER TABLE "ShiftAssignment"
      ADD CONSTRAINT "ShiftAssignment_shiftId_roleId_studentId_key"
      UNIQUE ("shiftId", "roleId", "studentId");
  END IF;
END $$;

-- FKs (idempotent)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Shift_opportunityId_fkey') THEN
    ALTER TABLE "Shift"
      ADD CONSTRAINT "Shift_opportunityId_fkey"
      FOREIGN KEY ("opportunityId") REFERENCES "VolunteerOpportunity"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ShiftRole_shiftId_fkey') THEN
    ALTER TABLE "ShiftRole"
      ADD CONSTRAINT "ShiftRole_shiftId_fkey"
      FOREIGN KEY ("shiftId") REFERENCES "Shift"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ShiftAssignment_shiftId_fkey') THEN
    ALTER TABLE "ShiftAssignment"
      ADD CONSTRAINT "ShiftAssignment_shiftId_fkey"
      FOREIGN KEY ("shiftId") REFERENCES "Shift"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ShiftAssignment_roleId_fkey') THEN
    ALTER TABLE "ShiftAssignment"
      ADD CONSTRAINT "ShiftAssignment_roleId_fkey"
      FOREIGN KEY ("roleId") REFERENCES "ShiftRole"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ShiftAssignment_studentId_fkey') THEN
    ALTER TABLE "ShiftAssignment"
      ADD CONSTRAINT "ShiftAssignment_studentId_fkey"
      FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
