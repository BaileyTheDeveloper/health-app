import Decimal from 'decimal.js';

export type NutritionValues = {
  calories: string | null;
  proteinG: string | null;
  carbsG: string | null;
  fatG: string | null;
};

export type FoodForCalculation = {
  basisType: 'PER_100G' | 'PER_SERVING';
  basisQuantity: string | number | Decimal;
  servingMassG: string | number | Decimal | null;
  calories: string | number | Decimal | null;
  proteinG: string | number | Decimal | null;
  carbsG: string | number | Decimal | null;
  fatG: string | number | Decimal | null;
};

const GRAMS_PER_OZ = new Decimal('28.349523125');

export function quantityInGrams(quantity: number, unit: 'GRAM' | 'OZ' | 'SERVING', servingMassG: Decimal | null): Decimal {
  if (!Number.isFinite(quantity) || quantity < 0) throw new Error('Quantity must be a nonnegative finite number');
  if (unit === 'GRAM') return new Decimal(quantity);
  if (unit === 'OZ') return new Decimal(quantity).mul(GRAMS_PER_OZ);
  if (!servingMassG) throw new Error('Serving quantity requires a known serving mass');
  return new Decimal(quantity).mul(servingMassG);
}

export function scaleNutrition(food: FoodForCalculation, quantity: number, unit: 'GRAM' | 'OZ' | 'SERVING'): NutritionValues {
  const servingMass = food.servingMassG === null ? null : new Decimal(food.servingMassG.toString());
  let factor: Decimal;

  if (food.basisType === 'PER_100G') {
    if (unit === 'SERVING' && !servingMass) throw new Error('Serving quantity requires a known serving mass');
    const grams = quantityInGrams(quantity, unit, servingMass);
    factor = grams.div(new Decimal(food.basisQuantity.toString()));
  } else {
    if (unit === 'SERVING') {
      factor = new Decimal(quantity).div(new Decimal(food.basisQuantity.toString()));
    } else {
      if (!servingMass) throw new Error('Mass quantity requires a known serving mass');
      const grams = unit === 'GRAM' ? new Decimal(quantity) : new Decimal(quantity).mul(GRAMS_PER_OZ);
      factor = grams.div(servingMass).div(new Decimal(food.basisQuantity.toString()));
    }
  }

  const scale = (value: string | number | Decimal | null): string | null =>
    value === null ? null : new Decimal(value.toString()).mul(factor).toDecimalPlaces(6).toString();

  return {
    calories: scale(food.calories),
    proteinG: scale(food.proteinG),
    carbsG: scale(food.carbsG),
    fatG: scale(food.fatG),
  };
}
