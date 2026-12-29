import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import Decimal from 'decimal.js';
import { z } from 'zod';
import { OpenFoodFactsAdapter } from './open-food-facts.adapter';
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
  private readonly provider = new OpenFoodFactsAdapter();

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

    let computed;
    try {
      computed = scaleNutrition(snapshot, parsed.data.quantity, parsed.data.selectedUnit);
    } catch (error) {
      throw new BadRequestException(error instanceof Error ? error.message : 'Unable to calculate nutrition');
    }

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
    let computed;
    try {
      computed = scaleNutrition(snapshot, parsed.data.quantity, selectedUnit);
    } catch (error) {
      throw new BadRequestException(error instanceof Error ? error.message : 'Unable to calculate nutrition');
    }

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

  async searchProvider(authSubject: string, query: string) {
    await this.getProfile(authSubject);
    const parsed = z.string().trim().min(1).max(200).safeParse(query);
    if (!parsed.success) throw new BadRequestException('A search query is required');
    try {
      return await this.provider.search(parsed.data);
    } catch {
      return { unavailable: true, foods: [] };
    }
  }

  async lookupBarcode(authSubject: string, barcode: string) {
    await this.getProfile(authSubject);
    const parsed = z.string().trim().min(1).max(100).safeParse(barcode);
    if (!parsed.success) throw new BadRequestException('A barcode is required');
    try {
      const food = await this.provider.lookupBarcode(parsed.data);
      return food ? { unavailable: false, food } : { unavailable: false, food: null };
    } catch {
      return { unavailable: true, food: null };
    }
  }

  async importProviderFood(authSubject: string, input: unknown) {
    await this.getProfile(authSubject);
    const parsed = z.object({
      externalId: z.string().trim().min(1).max(200),
      name: z.string().trim().min(1).max(200),
      barcode: z.string().trim().max(100).nullable().optional(),
      calories: z.number().finite().nonnegative().nullable().optional(),
      proteinG: z.number().finite().nonnegative().nullable().optional(),
      carbsG: z.number().finite().nonnegative().nullable().optional(),
      fatG: z.number().finite().nonnegative().nullable().optional(),
    }).safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    return this.prisma.food.upsert({
      where: { id: `provider-${parsed.data.externalId}` },
      create: {
        id: `provider-${parsed.data.externalId}`,
        ownerProfileId: null,
        provider: 'OPEN_FOOD_FACTS',
        externalId: parsed.data.externalId,
        name: parsed.data.name,
        barcode: parsed.data.barcode ?? null,
        basisType: 'PER_100G',
        basisQuantity: 100,
        servingMassG: null,
        calories: parsed.data.calories,
        proteinG: parsed.data.proteinG,
        carbsG: parsed.data.carbsG,
        fatG: parsed.data.fatG,
      },
      update: {
        name: parsed.data.name,
        barcode: parsed.data.barcode ?? null,
        calories: parsed.data.calories,
        proteinG: parsed.data.proteinG,
        carbsG: parsed.data.carbsG,
        fatG: parsed.data.fatG,
      },
    });
  }

  async favoriteFood(authSubject: string, foodId: string) {
    const profile = await this.getProfile(authSubject);
    const food = await this.prisma.food.findFirst({
      where: { id: foodId, deletedAt: null, OR: [{ ownerProfileId: profile.id }, { ownerProfileId: null }] },
    });
    if (!food) throw new NotFoundException('Food not found');
    return this.prisma.favoriteFood.upsert({
      where: { profileId_foodId: { profileId: profile.id, foodId } },
      create: { profileId: profile.id, foodId },
      update: { deletedAt: null },
    });
  }

  async unfavoriteFood(authSubject: string, foodId: string) {
    const profile = await this.getProfile(authSubject);
    await this.prisma.favoriteFood.updateMany({
      where: { profileId: profile.id, foodId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    return { unfavorited: true };
  }

  async listFavorites(authSubject: string) {
    const profile = await this.getProfile(authSubject);
    const favorites = await this.prisma.favoriteFood.findMany({
      where: { profileId: profile.id, deletedAt: null },
      include: { food: true },
      orderBy: { createdAt: 'desc' },
    });
    return favorites.map((favorite) => favorite.food);
  }

  async createPreset(authSubject: string, input: unknown) {
    const parsed = z.object({
      name: z.string().trim().min(1).max(200),
      description: z.string().trim().max(500).nullable().optional(),
      items: z.array(z.object({
        foodId: z.string().min(1),
        quantity: z.number().finite().positive(),
        unit: z.enum(['GRAM', 'OZ', 'SERVING']),
      })).min(1).max(50),
    }).safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profile = await this.getProfile(authSubject);

    return this.prisma.$transaction(async (tx) => {
      const preset = await tx.mealPreset.create({
        data: { profileId: profile.id, name: parsed.data.name, description: parsed.data.description ?? null },
      });

      for (let index = 0; index < parsed.data.items.length; index += 1) {
        const item = parsed.data.items[index];
        const food = await tx.food.findFirst({
          where: { id: item.foodId, deletedAt: null, OR: [{ ownerProfileId: profile.id }, { ownerProfileId: null }] },
        });
        if (!food) throw new NotFoundException('Preset food not found');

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
        const nutrients = scaleNutrition(snapshot, item.quantity, item.unit);

        await tx.mealPresetItem.create({
          data: {
            presetId: preset.id,
            foodId: food.id,
            quantity: item.quantity,
            selectedUnit: item.unit,
            nutrientSnapshot: nutrients,
            sortOrder: index,
          },
        });
      }

      return tx.mealPreset.findUnique({ where: { id: preset.id }, include: { items: { include: { food: true }, orderBy: { sortOrder: 'asc' } } } });
    });
  }

  async listPresets(authSubject: string) {
    const profile = await this.getProfile(authSubject);
    return this.prisma.mealPreset.findMany({
      where: { profileId: profile.id, deletedAt: null },
      include: { items: { include: { food: true }, orderBy: { sortOrder: 'asc' } } },
      orderBy: { name: 'asc' },
    });
  }

  async deletePreset(authSubject: string, presetId: string) {
    const profile = await this.getProfile(authSubject);
    const preset = await this.prisma.mealPreset.findFirst({ where: { id: presetId, profileId: profile.id, deletedAt: null } });
    if (!preset) throw new NotFoundException('Preset not found');
    await this.prisma.mealPreset.update({ where: { id: preset.id }, data: { deletedAt: new Date() } });
    return { deleted: true };
  }

  async logPreset(authSubject: string, presetId: string, input: unknown) {
    const parsed = z.object({ localDate: z.iso.date(), mealCategory: z.enum(['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK']) }).safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const profile = await this.getProfile(authSubject);
    const preset = await this.prisma.mealPreset.findFirst({
      where: { id: presetId, profileId: profile.id, deletedAt: null },
      include: { items: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!preset) throw new NotFoundException('Preset not found');

    const entries = [];
    for (const item of preset.items) {
      entries.push(await this.addEntry(authSubject, {
        foodId: item.foodId,
        localDate: parsed.data.localDate,
        mealCategory: parsed.data.mealCategory,
        quantity: item.quantity.toNumber(),
        selectedUnit: item.selectedUnit,
      }));
    }
    return { logged: entries.length, entries };
  }
}
