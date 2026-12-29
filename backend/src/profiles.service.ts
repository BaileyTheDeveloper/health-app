import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FoodUnit, MassUnit, Theme } from '@prisma/client';
import { z } from 'zod';
import { PrismaService } from './prisma.service';

const preferencesSchema = z.object({
  timeZone: z.string().min(1).max(100),
  massUnit: z.enum(['KG', 'LB']),
  foodUnit: z.enum(['GRAM', 'OZ', 'SERVING']),
  theme: z.enum(['LIGHT', 'DARK', 'SYSTEM']),
  restTimerSeconds: z.number().int().min(15).max(3600).optional().default(90),
});

const goalSchema = z.object({
  effectiveDate: z.iso.date(),
  calories: z.number().finite().nonnegative().nullable().optional(),
  proteinG: z.number().finite().nonnegative().nullable().optional(),
  carbsG: z.number().finite().nonnegative().nullable().optional(),
  fatG: z.number().finite().nonnegative().nullable().optional(),
});

@Injectable()
export class ProfilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async getOrCreate(authSubject: string) {
    return this.prisma.userProfile.upsert({
      where: { authSubject },
      create: { authSubject },
      update: {},
      include: { goals: { where: { deletedAt: null }, orderBy: { effectiveDate: 'desc' }, take: 10 } },
    });
  }

  async updatePreferences(authSubject: string, input: unknown) {
    const parsed = preferencesSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    const profile = await this.prisma.userProfile.findUnique({ where: { authSubject } });
    if (!profile || profile.deletedAt) throw new BadRequestException('Profile not found');

    return this.prisma.userProfile.update({
      where: { id: profile.id },
      data: {
        timeZone: parsed.data.timeZone,
        massUnit: parsed.data.massUnit as MassUnit,
        foodUnit: parsed.data.foodUnit as FoodUnit,
        theme: parsed.data.theme as Theme,
        restTimerSeconds: parsed.data.restTimerSeconds,
      },
    });
  }

  async upsertGoal(authSubject: string, input: unknown) {
    const parsed = goalSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    const profile = await this.prisma.userProfile.findUnique({ where: { authSubject } });
    if (!profile || profile.deletedAt) throw new BadRequestException('Profile not found');

    const effectiveDate = new Date(`${parsed.data.effectiveDate}T00:00:00.000Z`);
    return this.prisma.nutritionGoal.upsert({
      where: { profileId_effectiveDate: { profileId: profile.id, effectiveDate } },
      create: {
        profileId: profile.id,
        effectiveDate,
        calories: parsed.data.calories,
        proteinG: parsed.data.proteinG,
        carbsG: parsed.data.carbsG,
        fatG: parsed.data.fatG,
      },
      update: {
        calories: parsed.data.calories,
        proteinG: parsed.data.proteinG,
        carbsG: parsed.data.carbsG,
        fatG: parsed.data.fatG,
        deletedAt: null,
      },
    });
  }

  async softDelete(authSubject: string) {
    const supabaseUrl = this.config.get<string>('SUPABASE_URL')?.replace(/\/$/, '');
    const serviceRoleKey = this.config.get<string>('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceRoleKey) {
      throw new ServiceUnavailableException('Account deletion is not configured');
    }

    const response = await fetch(`${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(authSubject)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${serviceRoleKey}`,
        apikey: serviceRoleKey,
      },
    });
    if (!response.ok) {
      throw new BadRequestException('Unable to delete the authentication account');
    }

    const profile = await this.prisma.userProfile.findUnique({
      where: { authSubject },
      select: { id: true },
    });
    if (profile) {
      const deletedAt = new Date();
      await this.prisma.$transaction([
        this.prisma.nutritionGoal.updateMany({ where: { profileId: profile.id, deletedAt: null }, data: { deletedAt } }),
        this.prisma.userProfile.update({ where: { id: profile.id }, data: { deletedAt } }),
      ]);
    }
    return { deleted: true };
  }
}
