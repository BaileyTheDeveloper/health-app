-- CreateTable
CREATE TABLE "Exercise" (
    "id" TEXT NOT NULL,
    "ownerProfileId" TEXT,
    "name" TEXT NOT NULL,
    "muscles" JSONB NOT NULL,
    "instructions" TEXT NOT NULL,
    "mediaReference" TEXT,
    "source" TEXT NOT NULL DEFAULT 'CUSTOM',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Exercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Routine" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Routine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoutineExercise" (
    "id" TEXT NOT NULL,
    "routineId" TEXT NOT NULL,
    "exerciseId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "RoutineExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoutineSet" (
    "id" TEXT NOT NULL,
    "routineExerciseId" TEXT NOT NULL,
    "setOrder" INTEGER NOT NULL,
    "targetReps" INTEGER,
    "targetWeightKg" DECIMAL(12,6),

    CONSTRAINT "RoutineSet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkoutSession" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "routineId" TEXT,
    "name" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "WorkoutSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SessionExercise" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "exerciseId" TEXT,
    "exerciseSnapshot" JSONB NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "SessionExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SessionSet" (
    "id" TEXT NOT NULL,
    "sessionExerciseId" TEXT NOT NULL,
    "setOrder" INTEGER NOT NULL,
    "reps" INTEGER,
    "weightKg" DECIMAL(12,6),
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "SessionSet_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Exercise_ownerProfileId_deletedAt_idx" ON "Exercise"("ownerProfileId", "deletedAt");

-- CreateIndex
CREATE INDEX "Exercise_name_idx" ON "Exercise"("name");

-- CreateIndex
CREATE INDEX "Routine_profileId_deletedAt_idx" ON "Routine"("profileId", "deletedAt");

-- CreateIndex
CREATE INDEX "RoutineExercise_routineId_sortOrder_idx" ON "RoutineExercise"("routineId", "sortOrder");

-- CreateIndex
CREATE INDEX "RoutineSet_routineExerciseId_setOrder_idx" ON "RoutineSet"("routineExerciseId", "setOrder");

-- CreateIndex
CREATE INDEX "WorkoutSession_profileId_startedAt_idx" ON "WorkoutSession"("profileId", "startedAt");

-- CreateIndex
CREATE INDEX "WorkoutSession_profileId_deletedAt_idx" ON "WorkoutSession"("profileId", "deletedAt");

-- CreateIndex
CREATE INDEX "SessionExercise_sessionId_sortOrder_idx" ON "SessionExercise"("sessionId", "sortOrder");

-- CreateIndex
CREATE INDEX "SessionSet_sessionExerciseId_setOrder_idx" ON "SessionSet"("sessionExerciseId", "setOrder");

-- AddForeignKey
ALTER TABLE "Exercise" ADD CONSTRAINT "Exercise_ownerProfileId_fkey" FOREIGN KEY ("ownerProfileId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Routine" ADD CONSTRAINT "Routine_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoutineExercise" ADD CONSTRAINT "RoutineExercise_routineId_fkey" FOREIGN KEY ("routineId") REFERENCES "Routine"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoutineExercise" ADD CONSTRAINT "RoutineExercise_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoutineSet" ADD CONSTRAINT "RoutineSet_routineExerciseId_fkey" FOREIGN KEY ("routineExerciseId") REFERENCES "RoutineExercise"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutSession" ADD CONSTRAINT "WorkoutSession_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutSession" ADD CONSTRAINT "WorkoutSession_routineId_fkey" FOREIGN KEY ("routineId") REFERENCES "Routine"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionExercise" ADD CONSTRAINT "SessionExercise_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "WorkoutSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionExercise" ADD CONSTRAINT "SessionExercise_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercise"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionSet" ADD CONSTRAINT "SessionSet_sessionExerciseId_fkey" FOREIGN KEY ("sessionExerciseId") REFERENCES "SessionExercise"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Seed text-only built-in exercises. Licensed image/media fields remain intentionally empty.
INSERT INTO "Exercise" ("id", "name", "muscles", "instructions", "source", "updatedAt") VALUES
  ('exercise-bench-press', 'Barbell Bench Press', '["chest","triceps","shoulders"]', 'Lie on a bench, lower the bar with control, and press upward.', 'BUILT_IN', CURRENT_TIMESTAMP),
  ('exercise-squat', 'Barbell Back Squat', '["quadriceps","glutes","hamstrings"]', 'Set the bar on your upper back, squat to a controlled depth, and stand.', 'BUILT_IN', CURRENT_TIMESTAMP),
  ('exercise-deadlift', 'Barbell Deadlift', '["hamstrings","glutes","back"]', 'Hinge and pull the bar close while keeping a neutral spine.', 'BUILT_IN', CURRENT_TIMESTAMP),
  ('exercise-row', 'Seated Cable Row', '["back","biceps"]', 'Pull the handle toward your torso while keeping your spine neutral.', 'BUILT_IN', CURRENT_TIMESTAMP),
  ('exercise-overhead-press', 'Overhead Press', '["shoulders","triceps"]', 'Press the bar overhead without leaning the torso backward.', 'BUILT_IN', CURRENT_TIMESTAMP),
  ('exercise-lunge', 'Walking Lunge', '["quadriceps","glutes","hamstrings"]', 'Step forward and lower until both legs are near 90 degrees.', 'BUILT_IN', CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
