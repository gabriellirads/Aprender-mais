CREATE TYPE "AccountRole" AS ENUM ('STUDENT', 'TEACHER');
ALTER TABLE "User" ADD COLUMN "role" "AccountRole";
-- Preserve the accounts of users who published a teacher profile in V3.
UPDATE "User" AS u SET "role" = CASE WHEN EXISTS (
  SELECT 1 FROM "Teacher" AS t WHERE t."id" = u."id"
) THEN 'TEACHER'::"AccountRole" ELSE 'STUDENT'::"AccountRole" END;
ALTER TABLE "User" ALTER COLUMN "role" SET NOT NULL;
