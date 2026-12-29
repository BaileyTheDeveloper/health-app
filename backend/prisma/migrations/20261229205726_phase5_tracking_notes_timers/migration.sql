-- AlterTable
ALTER TABLE "SessionExercise" ADD COLUMN     "note" TEXT;

-- AlterTable
ALTER TABLE "UserProfile" ADD COLUMN     "restTimerSeconds" INTEGER NOT NULL DEFAULT 90;

-- AlterTable
ALTER TABLE "WorkoutSession" ADD COLUMN     "note" TEXT;

-- CreateTable
CREATE TABLE "BodyWeightEntry" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "localDate" DATE NOT NULL,
    "weightKg" DECIMAL(12,6) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "BodyWeightEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WaterEntry" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "localDate" DATE NOT NULL,
    "amountMl" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "WaterEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BodyWeightEntry_profileId_localDate_idx" ON "BodyWeightEntry"("profileId", "localDate");

-- CreateIndex
CREATE UNIQUE INDEX "BodyWeightEntry_profileId_localDate_key" ON "BodyWeightEntry"("profileId", "localDate");

-- CreateIndex
CREATE INDEX "WaterEntry_profileId_localDate_idx" ON "WaterEntry"("profileId", "localDate");

-- CreateIndex
CREATE UNIQUE INDEX "WaterEntry_profileId_localDate_key" ON "WaterEntry"("profileId", "localDate");

-- AddForeignKey
ALTER TABLE "BodyWeightEntry" ADD CONSTRAINT "BodyWeightEntry_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WaterEntry" ADD CONSTRAINT "WaterEntry_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
