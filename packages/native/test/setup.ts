import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

export const router = { push: vi.fn(), replace: vi.fn(), back: vi.fn(), canGoBack: () => false };

vi.mock('expo-router', () => ({
  useRouter: () => router,
  useLocalSearchParams: () => ({}),
  useNavigation: () => ({ setOptions: () => {} }),
}));

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: () => ({ matches: false, addListener: () => {}, removeListener: () => {} }),
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

vi.mock('expo-localization', () => ({
  getLocales: () => [{ languageTag: 'en', languageCode: 'en' }],
}));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: {} }));
