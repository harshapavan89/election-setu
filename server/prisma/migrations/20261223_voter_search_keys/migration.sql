-- Script-agnostic search keys for voter names.
--
-- A roll is stored in Devanagari or Telugu, but campaign workers type on a
-- Latin keyboard. ILIKE '%Ramesh%' can never match 'रमेश', so the comparable
-- form is stored alongside and written by utils/translit.ts.

ALTER TABLE "voters"
  ADD COLUMN IF NOT EXISTS "nameKey" VARCHAR(160) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "relationNameKey" VARCHAR(160) NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS "voters_organizationId_nameKey_idx"
  ON "voters" ("organizationId", "nameKey");
CREATE INDEX IF NOT EXISTS "voters_organizationId_relationNameKey_idx"
  ON "voters" ("organizationId", "relationNameKey");

-- Substring search stays fast past a few thousand rows per ward.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS "voters_nameKey_trgm"
  ON "voters" USING GIN ("nameKey" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "voters_relationNameKey_trgm"
  ON "voters" USING GIN ("relationNameKey" gin_trgm_ops);

-- Existing rows are backfilled by `npm run backfill:search-keys`, which runs
-- the same transliteration the application uses. It cannot be done in SQL.
