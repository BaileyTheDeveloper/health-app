import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import Decimal from 'decimal.js';
import { z } from 'zod';
import { scaleNutrition } from './nutrition-calculations';
import { PrismaService } from './prisma.service';

const createFoodSchema = z.object({
  name: z.string().trim().min(1).max(200),
  barcode: z.string().trim().max(100).nullable().optional(),
  basisType: z.enum(['PER_100G', 'PER_SERVING']),
  basisQuantity: z.number().finite().positive().default(100),
  servingMassG: z.number().finite().positive().nullable().optional(),
  calories: z.number().finite().nonnegative().nullable().optional(),
  proteinG: z.number().finite().nonnegative().nullable().optional(),
  carbsG: z.number().finite().nonnegative().nullable().optional(),
  fatG: z.number().finite().nonnegative().nullable().optional(),
});

const diarySchema = z.object({
  foodId: z.string().min(1),
  localDate: z.iso.date(),
  mealCategory: z.enum(['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK']),
  quantity: z.number().finite().positive(),
  selectedUnit: z.enum(['GRAM', 'OZ', 'SERVING']),
});

@Injectable()
export class NutritionService {
  constructor(private readonly prisma: PrismaService) {}

  private async getProfile(authSubject: string) {
    const profile = await this.prisma.userProfile.findUnique({ where: { authSubject, deletedAt: null } });
    if (!profile) throw new NotFoundException('Profile not found');
    return profile;
  }

  async createFood(authSubject: string, input: unknown) {
    const parsed = createFoodSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profile = await this.getProfile(authSubject);

    if (parsed.data.basisType === 'PER_100G' && parsed.data.basisQuantity !== 100) {
      throw new BadRequestException('PER_100G foods must use a basis quantity of 100');
    }

    return this.prisma.food.create({
      data: {
        ownerProfileId: profile.id,
        provider: 'MANUAL',
        name: parsed.data.name,
        barcode: parsed.data.barcode ?? null,
        basisType: parsed.data.basisType,
        basisQuantity: parsed.data.basisQuantity,
        servingMassG: parsed.data.servingMassG,
        calories: parsed.data.calories,
        proteinG: parsed.data.proteinG,
        carbsG: parsed.data.carbsG,
        fatG: parsed.data.fatG,
      },
    });
  }

  async listFoods(authSubject: string) {
    const profile = await this.getProfile(authSubject);
    return this.prisma.food.findMany({
      where: { deletedAt: null, OR: [{ ownerProfileId: profile.id }, { ownerProfileId: null }] },
      orderBy: { name: 'asc' },
      take: 100,
    });
  }

  async addEntry(authSubject: string, input: unknown) {
    const parsed = diarySchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profile = await this.getProfile(authSubject);

    const food = await this.prisma.food.findFirst({
      where: {
        id: parsed.data.foodId,
        deletedAt: null,
        OR: [{ ownerProfileId: profile.id }, { ownerProfileId: null }],
      },
    });
    if (!food) throw new NotFoundException('Food not found');

    const snapshot = {
      id: food.id,
      name: food.name,
      provider: food.provider,
      basisType: food.basisType,
      basisQuantity: food.basisQuantity.toString(),
      servingMassG: food.servingMassG?.toString() ?? null,
      calories: food.calories?.toString() ?? null,
      proteinG: food.proteinG?.toString() ?? null,
      carbsG: food.carbsG?.toString() ?? null,
      fatG: food.fatG?.toString() ?? null,
    };

    const computed = scaleNutrition(snapshot, parsed.data.quantity, parsed.data.selectedUnit);

    return this.prisma.diaryEntry.create({
      data: {
        profileId: profile.id,
        foodId: food.id,
        localDate: new Date(`${parsed.data.localDate}T00:00:00.000Z`),
        mealCategory: parsed.data.mealCategory,
        source: food.provider === 'MANUAL' ? 'MANUAL' : 'PROVIDER',
        foodSnapshot: snapshot,
        quantity: parsed.data.quantity,
        selectedUnit: parsed.data.selectedUnit,
        computedNutrients: computed,
      },
    });
  }

  async listEntries(authSubject: string, localDate: string) {
    const parsed = z.iso.date().safeParse(localDate);
    if (!parsed.success) throw new BadRequestException('A valid localDate is required');
    const profile = await this.getProfile(authSubject);

    const entries = await this.prisma.diaryEntry.findMany({
      where: {
        profileId: profile.id,
        localDate: new Date(`${parsed.data}T00:00:00.000Z`),
        deletedAt: null,
      },
      orderBy: [{ mealCategory: 'asc' }, { createdAt: 'asc' }],
    });

    const totals = entries.reduce((sum, entry) => {
      const nutrients = entry.computedNutrients as Record<string, string | null>;
      sum.calories = sum.calories.plus(nutrients.calories ?? '0');
      sum.proteinG = sum.proteinG.plus(nutrients.proteinG ?? '0');
      sum.carbsG = sum.carbsG.plus(nutrients.carbsG ?? '0');
      sum.fatG = sum.fatG.plus(nutrients.fatG ?? '0');
      return sum;
    }, {
      calories: new Decimal(0),
      proteinG: new Decimal(0),
      carbsG: new Decimal(0),
      fatG: new Decimal(0),
    });

    return {
      entries,
      totals: {
        calories: totals.calories.toDecimalPlaces(6).toString(),
        proteinG: totals.proteinG.toDecimalPlaces(6).toString(),
        carbsG: totals.carbsG.toDecimalPlaces(6).toString(),
        fatG: totals.fatG.toDecimalPlaces(6).toString(),
      },
    };
  }

  async updateEntry(authSubject: string, entryId: string, input: unknown) {
    const parsed = z.object({
      quantity: z.number().finite().positive(),
      selectedUnit: z.enum(['GRAM', 'OZ', 'SERVING']).optional(),
      mealCategory: z.enum(['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK']).optional(),
      localDate: z.iso.date().optional(),
    }).safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profile = await this.getProfile(authSubject);

    const entry = await this.prisma.diaryEntry.findFirst({
      where: { id: entryId, profileId: profile.id, deletedAt: null },
    });
    if (!entry) throw new NotFoundException('Diary entry not found');

    const selectedUnit = parsed.data.selectedUnit ?? entry.selectedUnit;
    const snapshot = entry.foodSnapshot as {
      basisType: 'PER_100G' | 'PER_SERVING';
      basisQuantity: string;
      servingMassG: string | null;
      calories: string | null;
      proteinG: string | null;
      carbsG: string | null;
      fatG: string | null;
    };
    const computed = scaleNutrition(snapshot, parsed.data.quantity, selectedUnit);

    return this.prisma.diaryEntry.update({
      where: { id: entry.id },
      data: {
        quantity: parsed.data.quantity,
        selectedUnit,
        mealCategory: parsed.data.mealCategory ?? entry.mealCategory,
        localDate: parsed.data.localDate ? new Date(`${parsed.data.localDate}T00:00:00.000Z`) : entry.localDate,
        computedNutrients: computed,
      },
    });
  }

  async deleteEntry(authSubject: string, entryId: string) {
    const profile = await this.getProfile(authSubject);
    const entry = await this.prisma.diaryEntry.findFirst({
      where: { id: entryId, profileId: profile.id, deletedAt: null },
      select: { id: true },
    });
    if (!entry) throw new NotFoundException('Diary entry not found');
    await this.prisma.diaryEntry.update({ where: { id: entry.id }, data: { deletedAt: new Date() } });
    return { deleted: true };
  }
}
