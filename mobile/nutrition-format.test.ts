import { formatWholeNutrition } from './App';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('./src/lib/supabase', () => ({
  supabase: { auth: { getSession: () => Promise.resolve({ data: { session: null } }) } },
}));

describe('formatWholeNutrition', () => {
  it('rounds fractions to the nearest whole number', () => {
    expect(formatWholeNutrition('323.232323')).toBe('323');
    expect(formatWholeNutrition('22.5')).toBe('23');
  });

  it('keeps missing and invalid values unavailable', () => {
    expect(formatWholeNutrition(null)).toBe('—');
    expect(formatWholeNutrition(undefined)).toBe('—');
    expect(formatWholeNutrition('not-a-number')).toBe('—');
  });
});
