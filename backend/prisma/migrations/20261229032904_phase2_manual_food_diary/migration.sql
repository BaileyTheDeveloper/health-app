-- CreateEnum
CREATE TYPE "MealCategory" AS ENUM ('BREAKFAST', 'LUNCH', 'DINNER', 'SNACK');

-- CreateEnum
CREATE TYPE "FoodBasisType" AS ENUM ('PER_100G', 'PER_SERVING');

-- CreateEnum
CREATE TYPE "DiarySource" AS ENUM ('MANUAL', 'PROVIDER');

-- CreateTable
CREATE TABLE "Food" (
    "id" TEXT NOT NULL,
    "ownerProfileId" TEXT,
    "provider" TEXT NOT NULL DEFAULT 'MANUAL',
    "externalId" TEXT,
    "name" TEXT NOT NULL,
    "barcode" TEXT,
    "basisType" "FoodBasisType" NOT NULL,
    "basisQuantity" DECIMAL(12,6) NOT NULL,
    "servingMassG" DECIMAL(12,6),
    "calories" DECIMAL(12,6),
    "proteinG" DECIMAL(12,6),
    "carbsG" DECIMAL(12,6),
    "fatG" DECIMAL(12,6),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Food_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiaryEntry" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "foodId" TEXT,
    "localDate" DATE NOT NULL,
    "mealCategory" "MealCategory" NOT NULL,
    "source" "DiarySource" NOT NULL DEFAULT 'MANUAL',
    "foodSnapshot" JSONB NOT NULL,
    "quantity" DECIMAL(12,6) NOT NULL,
    "selectedUnit" "FoodUnit" NOT NULL,
    "computedNutrients" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "DiaryEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Food_ownerProfileId_deletedAt_idx" ON "Food"("ownerProfileId", "deletedAt");

-- CreateIndex
CREATE INDEX "Food_provider_externalId_idx" ON "Food"("provider", "externalId");

-- CreateIndex
CREATE INDEX "Food_barcode_idx" ON "Food"("barcode");

-- CreateIndex
CREATE INDEX "DiaryEntry_profileId_localDate_mealCategory_idx" ON "DiaryEntry"("profileId", "localDate", "mealCategory");

-- CreateIndex
CREATE INDEX "DiaryEntry_profileId_deletedAt_idx" ON "DiaryEntry"("profileId", "deletedAt");

-- AddForeignKey
ALTER TABLE "Food" ADD CONSTRAINT "Food_ownerProfileId_fkey" FOREIGN KEY ("ownerProfileId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiaryEntry" ADD CONSTRAINT "DiaryEntry_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiaryEntry" ADD CONSTRAINT "DiaryEntry_foodId_fkey" FOREIGN KEY ("foodId") REFERENCES "Food"("id") ON DELETE SET NULL ON UPDATE CASCADE;
