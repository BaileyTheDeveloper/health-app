import { TrackingService } from './tracking.service';

describe('TrackingService', () => {
  it('upserts a body-weight entry for the authenticated profile', async () => {
    const prisma = {
      userProfile: { findUnique: jest.fn().mockResolvedValue({ id: 'profile-1' }) },
      bodyWeightEntry: { upsert: jest.fn().mockResolvedValue({ id: 'weight-1' }) },
    };
    const service = new TrackingService(prisma as never);

    await expect(service.upsertBodyWeight('auth-1', {
      localDate: '2026-12-29',
      weightKg: 72.5,
    })).resolves.toEqual({ id: 'weight-1' });
  });

  it('rejects invalid water amounts', async () => {
    const prisma = { userProfile: { findUnique: jest.fn() }, waterEntry: { upsert: jest.fn() } };
    const service = new TrackingService(prisma as never);

    await expect(service.upsertWater('auth-1', {
      localDate: '2026-12-29',
      amountMl: -1,
    })).rejects.toMatchObject({ status: 400 });
  });
});
