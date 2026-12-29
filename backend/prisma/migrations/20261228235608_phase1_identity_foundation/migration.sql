-- CreateEnum
CREATE TYPE "MassUnit" AS ENUM ('KG', 'LB');

-- CreateEnum
CREATE TYPE "FoodUnit" AS ENUM ('GRAM', 'OZ', 'SERVING');

-- CreateEnum
CREATE TYPE "Theme" AS ENUM ('LIGHT', 'DARK', 'SYSTEM');

-- CreateTable
CREATE TABLE "UserProfile" (
    "id" TEXT NOT NULL,
    "authSubject" TEXT NOT NULL,
    "timeZone" TEXT NOT NULL DEFAULT 'UTC',
    "massUnit" "MassUnit" NOT NULL DEFAULT 'KG',
    "foodUnit" "FoodUnit" NOT NULL DEFAULT 'GRAM',
    "theme" "Theme" NOT NULL DEFAULT 'SYSTEM',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "UserProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NutritionGoal" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "effectiveDate" DATE NOT NULL,
    "calories" DECIMAL(12,6),
    "proteinG" DECIMAL(12,6),
    "carbsG" DECIMAL(12,6),
    "fatG" DECIMAL(12,6),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "NutritionGoal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserProfile_authSubject_key" ON "UserProfile"("authSubject");

-- CreateIndex
CREATE INDEX "UserProfile_deletedAt_idx" ON "UserProfile"("deletedAt");

-- CreateIndex
CREATE INDEX "NutritionGoal_profileId_effectiveDate_idx" ON "NutritionGoal"("profileId", "effectiveDate");

-- CreateIndex
CREATE INDEX "NutritionGoal_deletedAt_idx" ON "NutritionGoal"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "NutritionGoal_profileId_effectiveDate_key" ON "NutritionGoal"("profileId", "effectiveDate");

-- AddForeignKey
ALTER TABLE "NutritionGoal" ADD CONSTRAINT "NutritionGoal_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
