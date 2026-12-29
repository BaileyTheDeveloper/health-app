import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from './prisma.service';

const exerciseSchema = z.object({
  name: z.string().trim().min(1).max(200),
  muscles: z.array(z.string().trim().min(1).max(100)).min(1).max(20),
  instructions: z.string().trim().min(1).max(5000),
  mediaReference: z.string().trim().max(1000).nullable().optional(),
});

const routineSchema = z.object({
  name: z.string().trim().min(1).max(200),
  exercises: z.array(z.object({
    exerciseId: z.string().min(1),
    sets: z.array(z.object({
      targetReps: z.number().int().positive().nullable().optional(),
      targetWeightKg: z.number().finite().nonnegative().nullable().optional(),
    })).min(1).max(20),
  })).min(1).max(50),
});

const sessionSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  routineId: z.string().min(1).nullable().optional(),
  exercises: z.array(z.object({ exerciseId: z.string().min(1) })).max(50).optional(),
});

const performedSetSchema = z.object({
  reps: z.number().int().positive().nullable().optional(),
  weightKg: z.number().finite().nonnegative().nullable().optional(),
  completed: z.boolean().optional(),
});

@Injectable()
export class WorkoutsService {
  constructor(private readonly prisma: PrismaService) {}

  private async getProfile(authSubject: string) {
    const profile = await this.prisma.userProfile.findUnique({ where: { authSubject, deletedAt: null } });
    if (!profile) throw new NotFoundException('Profile not found');
    return profile;
  }

  async listExercises(authSubject: string, query?: string) {
    const profile = await this.getProfile(authSubject);
    const normalized = query?.trim();
    return this.prisma.exercise.findMany({
      where: {
        deletedAt: null,
        OR: [{ ownerProfileId: profile.id }, { ownerProfileId: null }],
        ...(normalized ? { name: { contains: normalized, mode: 'insensitive' } } : {}),
      },
      orderBy: { name: 'asc' },
      take: 100,
    });
  }

  async createExercise(authSubject: string, input: unknown) {
    const parsed = exerciseSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profile = await this.getProfile(authSubject);
    return this.prisma.exercise.create({
      data: {
        ownerProfileId: profile.id,
        name: parsed.data.name,
        muscles: parsed.data.muscles,
        instructions: parsed.data.instructions,
        mediaReference: parsed.data.mediaReference ?? null,
        source: 'CUSTOM',
      },
    });
  }

  async createRoutine(authSubject: string, input: unknown) {
    const parsed = routineSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profile = await this.getProfile(authSubject);

    return this.prisma.$transaction(async (tx) => {
      const routine = await tx.routine.create({ data: { profileId: profile.id, name: parsed.data.name } });

      for (let exerciseIndex = 0; exerciseIndex < parsed.data.exercises.length; exerciseIndex += 1) {
        const item = parsed.data.exercises[exerciseIndex];
        const exercise = await tx.exercise.findFirst({
          where: { id: item.exerciseId, deletedAt: null, OR: [{ ownerProfileId: profile.id }, { ownerProfileId: null }] },
        });
        if (!exercise) throw new NotFoundException('Exercise not found');

        const routineExercise = await tx.routineExercise.create({
          data: { routineId: routine.id, exerciseId: exercise.id, sortOrder: exerciseIndex },
        });
        for (let setIndex = 0; setIndex < item.sets.length; setIndex += 1) {
          const set = item.sets[setIndex];
          await tx.routineSet.create({
            data: {
              routineExerciseId: routineExercise.id,
              setOrder: setIndex,
              targetReps: set.targetReps ?? null,
              targetWeightKg: set.targetWeightKg ?? null,
            },
          });
        }
      }

      return tx.routine.findUnique({
        where: { id: routine.id },
        include: { exercises: { include: { exercise: true, sets: { orderBy: { setOrder: 'asc' } } }, orderBy: { sortOrder: 'asc' } } },
      });
    });
  }

  async listRoutines(authSubject: string) {
    const profile = await this.getProfile(authSubject);
    return this.prisma.routine.findMany({
      where: { profileId: profile.id, deletedAt: null },
      include: { exercises: { include: { exercise: true, sets: { orderBy: { setOrder: 'asc' } } }, orderBy: { sortOrder: 'asc' } } },
      orderBy: { name: 'asc' },
    });
  }

  async updateRoutine(authSubject: string, routineId: string, input: unknown) {
    const parsed = routineSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profile = await this.getProfile(authSubject);
    const routine = await this.prisma.routine.findFirst({ where: { id: routineId, profileId: profile.id, deletedAt: null } });
    if (!routine) throw new NotFoundException('Routine not found');

    return this.prisma.$transaction(async (tx) => {
      await tx.routineExercise.deleteMany({ where: { routineId: routine.id } });
      await tx.routine.update({ where: { id: routine.id }, data: { name: parsed.data.name } });

      for (let exerciseIndex = 0; exerciseIndex < parsed.data.exercises.length; exerciseIndex += 1) {
        const item = parsed.data.exercises[exerciseIndex];
        const exercise = await tx.exercise.findFirst({
          where: { id: item.exerciseId, deletedAt: null, OR: [{ ownerProfileId: profile.id }, { ownerProfileId: null }] },
        });
        if (!exercise) throw new NotFoundException('Exercise not found');
        const routineExercise = await tx.routineExercise.create({
          data: { routineId: routine.id, exerciseId: exercise.id, sortOrder: exerciseIndex },
        });
        for (let setIndex = 0; setIndex < item.sets.length; setIndex += 1) {
          const set = item.sets[setIndex];
          await tx.routineSet.create({
            data: {
              routineExerciseId: routineExercise.id,
              setOrder: setIndex,
              targetReps: set.targetReps ?? null,
              targetWeightKg: set.targetWeightKg ?? null,
            },
          });
        }
      }

      return tx.routine.findUnique({
        where: { id: routine.id },
        include: { exercises: { include: { exercise: true, sets: { orderBy: { setOrder: 'asc' } } }, orderBy: { sortOrder: 'asc' } } },
      });
    });
  }

  async deleteRoutine(authSubject: string, routineId: string) {
    const profile = await this.getProfile(authSubject);
    const routine = await this.prisma.routine.findFirst({ where: { id: routineId, profileId: profile.id, deletedAt: null } });
    if (!routine) throw new NotFoundException('Routine not found');
    await this.prisma.routine.update({ where: { id: routine.id }, data: { deletedAt: new Date() } });
    return { deleted: true };
  }

  async startSession(authSubject: string, input: unknown) {
    const parsed = sessionSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profile = await this.getProfile(authSubject);

    let exerciseIds: string[] = parsed.data.exercises?.map((item) => item.exerciseId) ?? [];
    let name = parsed.data.name?.trim() || 'Workout';

    if (parsed.data.routineId) {
      const routine = await this.prisma.routine.findFirst({
        where: { id: parsed.data.routineId, profileId: profile.id, deletedAt: null },
        include: { exercises: { orderBy: { sortOrder: 'asc' } } },
      });
      if (!routine) throw new NotFoundException('Routine not found');
      name = parsed.data.name?.trim() || routine.name;
      exerciseIds = routine.exercises.map((item) => item.exerciseId);
    }

    return this.prisma.$transaction(async (tx) => {
      const session = await tx.workoutSession.create({
        data: { profileId: profile.id, routineId: parsed.data.routineId ?? null, name },
      });

      for (let exerciseIndex = 0; exerciseIndex < exerciseIds.length; exerciseIndex += 1) {
        const exercise = await tx.exercise.findFirst({
          where: { id: exerciseIds[exerciseIndex], deletedAt: null, OR: [{ ownerProfileId: profile.id }, { ownerProfileId: null }] },
        });
        if (!exercise) throw new NotFoundException('Exercise not found');

        await tx.sessionExercise.create({
          data: {
            sessionId: session.id,
            exerciseId: exercise.id,
            exerciseSnapshot: { id: exercise.id, name: exercise.name, muscles: exercise.muscles, instructions: exercise.instructions },
            sortOrder: exerciseIndex,
          },
        });
      }

      return tx.workoutSession.findUnique({
        where: { id: session.id },
        include: { exercises: { include: { sets: { orderBy: { setOrder: 'asc' } } }, orderBy: { sortOrder: 'asc' } } },
      });
    });
  }

  async addPerformedSet(authSubject: string, sessionExerciseId: string, input: unknown) {
    const parsed = performedSetSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profile = await this.getProfile(authSubject);

    const sessionExercise = await this.prisma.sessionExercise.findFirst({
      where: { id: sessionExerciseId, session: { profileId: profile.id, deletedAt: null } },
      include: { sets: { orderBy: { setOrder: 'desc' }, take: 1 } },
    });
    if (!sessionExercise) throw new NotFoundException('Session exercise not found');

    const setOrder = sessionExercise.sets[0]?.setOrder + 1 || 0;
    return this.prisma.sessionSet.create({
      data: {
        sessionExerciseId: sessionExercise.id,
        setOrder,
        reps: parsed.data.reps ?? null,
        weightKg: parsed.data.weightKg ?? null,
        completedAt: parsed.data.completed ? new Date() : null,
      },
    });
  }

  async completeSession(authSubject: string, sessionId: string) {
    const profile = await this.getProfile(authSubject);
    const session = await this.prisma.workoutSession.findFirst({ where: { id: sessionId, profileId: profile.id, deletedAt: null } });
    if (!session) throw new NotFoundException('Workout session not found');
    return this.prisma.workoutSession.update({
      where: { id: session.id },
      data: { endedAt: new Date() },
      include: { exercises: { include: { sets: { orderBy: { setOrder: 'asc' } } }, orderBy: { sortOrder: 'asc' } } },
    });
  }

  async listHistory(authSubject: string) {
    const profile = await this.getProfile(authSubject);
    return this.prisma.workoutSession.findMany({
      where: { profileId: profile.id, deletedAt: null },
      include: { exercises: { include: { sets: { orderBy: { setOrder: 'asc' } } }, orderBy: { sortOrder: 'asc' } } },
      orderBy: { startedAt: 'desc' },
      take: 100,
    });
  }

  async listPersonalRecords(authSubject: string) {
    const profile = await this.getProfile(authSubject);
    const sessions = await this.prisma.workoutSession.findMany({
      where: { profileId: profile.id, deletedAt: null, endedAt: { not: null } },
      include: { exercises: { include: { sets: true } } },
    });

    const completedSets: CompletedWorkoutSet[] = [];
    for (const session of sessions) {
      for (const exercise of session.exercises) {
        const snapshot = exercise.exerciseSnapshot as { id?: string; name?: string };
        const exerciseId = snapshot.id ?? exercise.exerciseId ?? exercise.id;
        const exerciseName = snapshot.name ?? 'Exercise';
        for (const set of exercise.sets) {
          if (!set.completedAt) continue;
          completedSets.push({
            exerciseId,
            exerciseName,
            reps: set.reps,
            weightKg: set.weightKg === null ? null : Number(set.weightKg),
          });
        }
      }
    }

    return calculatePersonalRecords(completedSets);
  }

  async updateSessionNote(authSubject: string, sessionId: string, note: unknown) {
    const parsed = z.object({ note: z.string().trim().max(5000).nullable() }).safeParse(note);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profile = await this.getProfile(authSubject);
    const session = await this.prisma.workoutSession.findFirst({ where: { id: sessionId, profileId: profile.id, deletedAt: null } });
    if (!session) throw new NotFoundException('Workout session not found');
    return this.prisma.workoutSession.update({ where: { id: session.id }, data: { note: parsed.data.note } });
  }

  async updateExerciseNote(authSubject: string, sessionExerciseId: string, note: unknown) {
    const parsed = z.object({ note: z.string().trim().max(5000).nullable() }).safeParse(note);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profile = await this.getProfile(authSubject);
    const exercise = await this.prisma.sessionExercise.findFirst({ where: { id: sessionExerciseId, session: { profileId: profile.id, deletedAt: null } } });
    if (!exercise) throw new NotFoundException('Session exercise not found');
    return this.prisma.sessionExercise.update({ where: { id: exercise.id }, data: { note: parsed.data.note } });
  }
}

export type CompletedWorkoutSet = {
  exerciseId: string;
  exerciseName: string;
  reps: number | null;
  weightKg: number | null;
};

export function calculatePersonalRecords(sets: CompletedWorkoutSet[]) {
  const records = new Map<string, {
    exerciseId: string;
    exerciseName: string;
    maxWeightKg: number | null;
    maxReps: number | null;
    maxRepsWeightKg: number | null;
    estimated1RmKg: number | null;
  }>();

  for (const set of sets) {
    if (set.weightKg === null && set.reps === null) continue;
    const current = records.get(set.exerciseId) ?? {
      exerciseId: set.exerciseId,
      exerciseName: set.exerciseName,
      maxWeightKg: null,
      maxReps: null,
      maxRepsWeightKg: null,
      estimated1RmKg: null,
    };

    if (set.weightKg !== null && (current.maxWeightKg === null || set.weightKg > current.maxWeightKg)) {
      current.maxWeightKg = set.weightKg;
    }
    if (set.reps !== null && (current.maxReps === null || set.reps > current.maxReps)) {
      current.maxReps = set.reps;
      current.maxRepsWeightKg = set.weightKg;
    }
    if (set.reps !== null && set.weightKg !== null) {
      const estimated = set.weightKg * (1 + set.reps / 30);
      if (current.estimated1RmKg === null || estimated > current.estimated1RmKg) {
        current.estimated1RmKg = estimated;
      }
    }
    records.set(set.exerciseId, current);
  }

  return [...records.values()].map((record) => ({
    ...record,
    estimated1RmKg: record.estimated1RmKg === null ? null : Number(record.estimated1RmKg.toFixed(2)),
  }));
}
