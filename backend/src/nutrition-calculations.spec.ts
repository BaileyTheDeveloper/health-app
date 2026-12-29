import { quantityInGrams, scaleNutrition } from './nutrition-calculations';

describe('nutrition calculations', () => {
  it('scales 150 g from a 200 kcal per 100 g food', () => {
    const result = scaleNutrition({
      basisType: 'PER_100G',
      basisQuantity: '100',
      servingMassG: null,
      calories: '200',
      proteinG: '10',
      carbsG: null,
      fatG: null,
    }, 150, 'GRAM');

    expect(result.calories).toBe('300');
    expect(result.proteinG).toBe('15');
    expect(result.carbsG).toBeNull();
  });

  it('does not infer a serving mass', () => {
    expect(() => scaleNutrition({
      basisType: 'PER_SERVING',
      basisQuantity: '1',
      servingMassG: null,
      calories: '100',
      proteinG: null,
      carbsG: null,
      fatG: null,
    }, 1, 'GRAM')).toThrow('Mass quantity requires a known serving mass');
  });

  it('converts ounces to grams deterministically', () => {
    expect(quantityInGrams(1, 'OZ', null).toString()).toBe('28.349523125');
  });

  it('scales servings using known serving mass for per-serving foods', () => {
    const result = scaleNutrition({
      basisType: 'PER_SERVING',
      basisQuantity: '1',
      servingMassG: '100',
      calories: '200',
      proteinG: '10',
      carbsG: '20',
      fatG: '5',
    }, 150, 'GRAM');

    expect(result.calories).toBe('300');
    expect(result.proteinG).toBe('15');
  });
});
