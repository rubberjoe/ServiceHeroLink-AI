-- pgvector: vector search inside Postgres for the matching engine and Hero AI.
-- Types and operators are schema-qualified (public.vector) so the migration also works when
-- it runs in another schema (the test copy).
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA public;

ALTER TABLE "VolunteerOpportunity" ADD COLUMN "embeddingVec" public.vector(384);
ALTER TABLE "StudentProfile" ADD COLUMN "embeddingVec" public.vector(384);

-- The app keeps writing the Float[] column; this trigger keeps the vector copy in sync.
CREATE OR REPLACE FUNCTION shl_sync_embedding_vec() RETURNS trigger AS $$
BEGIN
  IF NEW."embedding" IS NOT NULL AND array_length(NEW."embedding", 1) = 384 THEN
    NEW."embeddingVec" := NEW."embedding"::public.vector;
  ELSE
    NEW."embeddingVec" := NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "VolunteerOpportunity_embedding_vec"
  BEFORE INSERT OR UPDATE OF "embedding" ON "VolunteerOpportunity"
  FOR EACH ROW EXECUTE FUNCTION shl_sync_embedding_vec();
CREATE TRIGGER "StudentProfile_embedding_vec"
  BEFORE INSERT OR UPDATE OF "embedding" ON "StudentProfile"
  FOR EACH ROW EXECUTE FUNCTION shl_sync_embedding_vec();

UPDATE "VolunteerOpportunity" SET "embeddingVec" = "embedding"::public.vector WHERE array_length("embedding", 1) = 384;
UPDATE "StudentProfile" SET "embeddingVec" = "embedding"::public.vector WHERE array_length("embedding", 1) = 384;

-- Approximate nearest-neighbour index (cosine distance)
CREATE INDEX "VolunteerOpportunity_embeddingVec_hnsw" ON "VolunteerOpportunity" USING hnsw ("embeddingVec" public.vector_cosine_ops);

-- CreateTable
CREATE TABLE "AiEvent" (
    "id" TEXT NOT NULL,
    "feature" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "ok" BOOLEAN NOT NULL,
    "fallback" BOOLEAN NOT NULL DEFAULT false,
    "ms" INTEGER NOT NULL,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AiEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AiEvent_createdAt_idx" ON "AiEvent"("createdAt");
CREATE INDEX "AiEvent_feature_idx" ON "AiEvent"("feature");

-- CreateTable
CREATE TABLE "RecruitmentMessage" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "opportunityId" TEXT NOT NULL,
    "sentById" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "recipients" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RecruitmentMessage_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "RecruitmentMessage_organizationId_idx" ON "RecruitmentMessage"("organizationId");
CREATE INDEX "RecruitmentMessage_opportunityId_idx" ON "RecruitmentMessage"("opportunityId");
ALTER TABLE "RecruitmentMessage" ADD CONSTRAINT "RecruitmentMessage_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RecruitmentMessage" ADD CONSTRAINT "RecruitmentMessage_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "VolunteerOpportunity"("id") ON DELETE CASCADE ON UPDATE CASCADE;
