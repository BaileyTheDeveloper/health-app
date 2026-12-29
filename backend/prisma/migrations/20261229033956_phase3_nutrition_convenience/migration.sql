-- CreateTable
CREATE TABLE "FavoriteFood" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "foodId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "FavoriteFood_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MealPreset" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "MealPreset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MealPresetItem" (
    "id" TEXT NOT NULL,
    "presetId" TEXT NOT NULL,
    "foodId" TEXT NOT NULL,
    "quantity" DECIMAL(12,6) NOT NULL,
    "selectedUnit" "FoodUnit" NOT NULL,
    "nutrientSnapshot" JSONB NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MealPresetItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FavoriteFood_profileId_deletedAt_idx" ON "FavoriteFood"("profileId", "deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "FavoriteFood_profileId_foodId_key" ON "FavoriteFood"("profileId", "foodId");

-- CreateIndex
CREATE INDEX "MealPreset_profileId_deletedAt_idx" ON "MealPreset"("profileId", "deletedAt");

-- CreateIndex
CREATE INDEX "MealPresetItem_presetId_sortOrder_idx" ON "MealPresetItem"("presetId", "sortOrder");

-- AddForeignKey
ALTER TABLE "FavoriteFood" ADD CONSTRAINT "FavoriteFood_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FavoriteFood" ADD CONSTRAINT "FavoriteFood_foodId_fkey" FOREIGN KEY ("foodId") REFERENCES "Food"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MealPreset" ADD CONSTRAINT "MealPreset_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MealPresetItem" ADD CONSTRAINT "MealPresetItem_presetId_fkey" FOREIGN KEY ("presetId") REFERENCES "MealPreset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MealPresetItem" ADD CONSTRAINT "MealPresetItem_foodId_fkey" FOREIGN KEY ("foodId") REFERENCES "Food"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
