import { calculatePersonalRecords, WorkoutsService } from './workouts.service';

describe('WorkoutsService', () => {
  it('creates a custom exercise owned by the authenticated profile', async () => {
    const prisma = {
      userProfile: { findUnique: jest.fn().mockResolvedValue({ id: 'profile-1' }) },
      exercise: { create: jest.fn().mockResolvedValue({ id: 'exercise-1', name: 'Custom Press' }) },
    };
    const service = new WorkoutsService(prisma as never);

    await expect(service.createExercise('auth-1', {
      name: 'Custom Press',
      muscles: ['chest'],
      instructions: 'Press with control.',
    })).resolves.toEqual({ id: 'exercise-1', name: 'Custom Press' });

    expect(prisma.exercise.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ ownerProfileId: 'profile-1', name: 'Custom Press', source: 'CUSTOM' }),
    });
  });

  it('rejects invalid custom exercise input', async () => {
    const prisma = { userProfile: { findUnique: jest.fn() }, exercise: { create: jest.fn() } };
    const service = new WorkoutsService(prisma as never);

    await expect(service.createExercise('auth-1', {
      name: '',
      muscles: [],
      instructions: '',
    })).rejects.toMatchObject({ status: 400 });
  });

  it('calculates all personal-record types', () => {
    const records = calculatePersonalRecords([
      { exerciseId: 'bench', exerciseName: 'Bench Press', reps: 8, weightKg: 100 },
      { exerciseId: 'bench', exerciseName: 'Bench Press', reps: 5, weightKg: 110 },
      { exerciseId: 'bench', exerciseName: 'Bench Press', reps: 12, weightKg: 90 },
    ]);

    expect(records).toEqual([{
      exerciseId: 'bench',
      exerciseName: 'Bench Press',
      maxWeightKg: 110,
      maxReps: 12,
      maxRepsWeightKg: 90,
      estimated1RmKg: 128.33,
    }]);
  });
});
