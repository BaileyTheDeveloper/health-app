export type ProviderFood = {
  externalId: string;
  name: string;
  barcode: string | null;
  basisType: 'PER_100G';
  basisQuantity: 100;
  servingMassG: number | null;
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
};

function nullableNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function normalizeProduct(product: Record<string, unknown>): ProviderFood | null {
  const externalId = typeof product.code === 'string' ? product.code : typeof product._id === 'string' ? product._id : null;
  const name = typeof product.product_name === 'string' && product.product_name.trim()
    ? product.product_name.trim()
    : typeof product.product_name_en === 'string' ? product.product_name_en.trim() : null;
  if (!externalId || !name) return null;

  const nutrients = (product.nutriments ?? {}) as Record<string, unknown>;
  return {
    externalId,
    name,
    barcode: typeof product.code === 'string' ? product.code : null,
    basisType: 'PER_100G',
    basisQuantity: 100,
    servingMassG: null,
    calories: nullableNumber(nutrients['energy-kcal_100g']),
    proteinG: nullableNumber(nutrients.proteins_100g),
    carbsG: nullableNumber(nutrients.carbohydrates_100g),
    fatG: nullableNumber(nutrients.fat_100g),
  };
}

export class OpenFoodFactsAdapter {
  private async request(url: string): Promise<unknown> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'HealthApp/1.0 (nutrition diary)' },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Open Food Facts returned ${response.status}`);
      return await response.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  async lookupBarcode(barcode: string): Promise<ProviderFood | null> {
    const payload = await this.request(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json`) as {
      status?: number;
      product?: Record<string, unknown>;
    };
    if (payload.status !== 1 || !payload.product) return null;
    return normalizeProduct(payload.product);
  }

  async search(query: string): Promise<ProviderFood[]> {
    const params = new URLSearchParams({
      search_terms: query,
      search_simple: '1',
      action: 'process',
      json: '1',
      page_size: '20',
      fields: 'code,product_name,product_name_en,nutriments',
    });
    const payload = await this.request(`https://world.openfoodfacts.org/cgi/search.pl?${params.toString()}`) as {
      products?: Record<string, unknown>[];
    };
    return (payload.products ?? []).map(normalizeProduct).filter((food): food is ProviderFood => food !== null);
  }
}
