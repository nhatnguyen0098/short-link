-- Run once against Postgres when you have duplicate "originalUrl" (e.g. before UNIQUE).
-- Keeps the row with the smallest id per URL, deletes the rest.
-- Then you can add UNIQUE on originalUrl in the entity again if you want DB enforcement.

BEGIN;

DELETE FROM links
WHERE id IN (
  SELECT id
  FROM (
    SELECT
      id,
      ROW_NUMBER() OVER (PARTITION BY "originalUrl" ORDER BY id) AS rn
    FROM links
  ) t
  WHERE t.rn > 1
);

-- Optional: add unique constraint after cleanup (adjust name if needed):
-- ALTER TABLE links ADD CONSTRAINT "UQ_links_originalUrl" UNIQUE ("originalUrl");

COMMIT;
