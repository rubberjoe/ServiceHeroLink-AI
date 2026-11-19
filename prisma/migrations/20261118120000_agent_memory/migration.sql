-- Additive only: the older site on the same database ignores these.
ALTER TABLE "StudentProfile" ADD COLUMN IF NOT EXISTS "aiMemoryOn" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS "AgentMemory" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "fact" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AgentMemory_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AgentMemory_studentId_idx" ON "AgentMemory"("studentId");
DO $$ BEGIN
  ALTER TABLE "AgentMemory" ADD CONSTRAINT "AgentMemory_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
