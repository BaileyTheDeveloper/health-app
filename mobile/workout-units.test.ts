import { kilogramsToPreferred, preferredToKilograms } from './App';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('./src/lib/supabase', () => ({
  supabase: { auth: { getSession: () => Promise.resolve({ data: { session: null } }) } },
}));

describe('workout mass conversion', () => {
  it('converts pounds to kilograms for storage', () => {
    expect(preferredToKilograms(100, 'LB')).toBeCloseTo(45.359237, 6);
  });

  it('converts kilograms to pounds for display', () => {
    expect(kilogramsToPreferred(45.359237, 'LB')).toBeCloseTo(100, 6);
  });

  it('keeps kilograms unchanged', () => {
    expect(preferredToKilograms(100, 'KG')).toBe(100);
    expect(kilogramsToPreferred(100, 'KG')).toBe(100);
  });
});
