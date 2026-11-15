
-- Apply unique constraint on Organization.slug after values are backfilled.
-- Idempotent and safe for existing production rows.

-- Residual empty/null safety net (prepare-org-slugs should already have filled these)
UPDATE "Organization"
SET "slug" = 'org-' || REPLACE("id", '-', '')
WHERE "slug" IS NULL OR TRIM("slug") = '';

-- Ensure NOT NULL
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'Organization'
      AND column_name = 'slug'
      AND is_nullable = 'YES'
  ) THEN
    ALTER TABLE "Organization" ALTER COLUMN "slug" SET NOT NULL;
  END IF;
END $$;

-- Unique index (idempotent)
CREATE UNIQUE INDEX IF NOT EXISTS "Organization_slug_key" ON "Organization"("slug");
