import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from './prisma.service';

const dateSchema = z.iso.date();

@Injectable()
export class TrackingService {
  constructor(private readonly prisma: PrismaService) {}

  private async getProfile(authSubject: string) {
    const profile = await this.prisma.userProfile.findUnique({ where: { authSubject, deletedAt: null } });
    if (!profile) throw new NotFoundException('Profile not found');
    return profile;
  }

  async upsertBodyWeight(authSubject: string, input: unknown) {
    const parsed = z.object({
      localDate: dateSchema,
      weightKg: z.number().finite().positive(),
    }).safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profile = await this.getProfile(authSubject);
    const localDate = new Date(`${parsed.data.localDate}T00:00:00.000Z`);
    return this.prisma.bodyWeightEntry.upsert({
      where: { profileId_localDate: { profileId: profile.id, localDate } },
      create: { profileId: profile.id, localDate, weightKg: parsed.data.weightKg },
      update: { weightKg: parsed.data.weightKg, deletedAt: null },
    });
  }

  async listBodyWeights(authSubject: string) {
    const profile = await this.getProfile(authSubject);
    return this.prisma.bodyWeightEntry.findMany({
      where: { profileId: profile.id, deletedAt: null },
      orderBy: { localDate: 'asc' },
      take: 365,
    });
  }

  async upsertWater(authSubject: string, input: unknown) {
    const parsed = z.object({
      localDate: dateSchema,
      amountMl: z.number().int().nonnegative().max(100000),
    }).safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profile = await this.getProfile(authSubject);
    const localDate = new Date(`${parsed.data.localDate}T00:00:00.000Z`);
    return this.prisma.waterEntry.upsert({
      where: { profileId_localDate: { profileId: profile.id, localDate } },
      create: { profileId: profile.id, localDate, amountMl: parsed.data.amountMl },
      update: { amountMl: parsed.data.amountMl, deletedAt: null },
    });
  }

  async listWater(authSubject: string) {
    const profile = await this.getProfile(authSubject);
    return this.prisma.waterEntry.findMany({
      where: { profileId: profile.id, deletedAt: null },
      orderBy: { localDate: 'asc' },
      take: 365,
    });
  }

  async progress(authSubject: string) {
    const profile = await this.getProfile(authSubject);
    const [bodyWeights, water, sessions] = await Promise.all([
      this.prisma.bodyWeightEntry.findMany({ where: { profileId: profile.id, deletedAt: null }, orderBy: { localDate: 'asc' }, take: 30 }),
      this.prisma.waterEntry.findMany({ where: { profileId: profile.id, deletedAt: null }, orderBy: { localDate: 'asc' }, take: 30 }),
      this.prisma.workoutSession.findMany({
        where: { profileId: profile.id, deletedAt: null, endedAt: { not: null } },
        include: { exercises: { include: { sets: true } } },
        orderBy: { endedAt: 'asc' },
        take: 30,
      }),
    ]);

    const workoutVolume = sessions.map((session) => {
      let volumeKg = 0;
      for (const exercise of session.exercises) {
        for (const set of exercise.sets) {
          if (!set.completedAt) continue;
          volumeKg += set.reps && set.weightKg ? set.reps * Number(set.weightKg) : 0;
        }
      }
      return { date: session.endedAt?.toISOString().slice(0, 10) ?? session.startedAt.toISOString().slice(0, 10), volumeKg: Number(volumeKg.toFixed(2)) };
    });

    return { bodyWeights, water, workoutVolume };
  }
}
