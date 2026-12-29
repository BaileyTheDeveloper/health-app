import { OpenFoodFactsAdapter } from './open-food-facts.adapter';

describe('OpenFoodFactsAdapter', () => {
  afterEach(() => jest.restoreAllMocks());

  it('maps barcode results without fabricating missing nutrients', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify({
      status: 1,
      product: {
        code: '012345',
        product_name: 'Test food',
        nutriments: { 'energy-kcal_100g': '200', proteins_100g: '10' },
      },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }));

    const result = await new OpenFoodFactsAdapter().lookupBarcode('012345');
    expect(result).toEqual({
      externalId: '012345',
      name: 'Test food',
      barcode: '012345',
      basisType: 'PER_100G',
      basisQuantity: 100,
      servingMassG: null,
      calories: 200,
      proteinG: 10,
      carbsG: null,
      fatG: null,
    });
  });

  it('returns no result for an unknown barcode', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify({ status: 0 }), { status: 200 }));
    await expect(new OpenFoodFactsAdapter().lookupBarcode('000000')).resolves.toBeNull();
  });
});
