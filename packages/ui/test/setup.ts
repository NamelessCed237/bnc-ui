import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

type Listener = (event: MediaQueryListEvent) => void;

/** matchMedia contrôlable : `setSystemDark(true)` simule un OS passé en sombre. */
const listeners = new Set<Listener>();
let systemDark = false;

export function setSystemDark(value: boolean) {
  systemDark = value;
  listeners.forEach((listener) => listener({ matches: value } as MediaQueryListEvent));
}

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn((query: string) => ({
    get matches() {
      return query.includes('dark') ? systemDark : false;
    },
    media: query,
    onchange: null,
    addEventListener: (_: string, listener: Listener) => listeners.add(listener),
    removeEventListener: (_: string, listener: Listener) => listeners.delete(listener),
    addListener: (listener: Listener) => listeners.add(listener),
    removeListener: (listener: Listener) => listeners.delete(listener),
    dispatchEvent: () => false,
  })),
});

beforeEach(() => {
  window.localStorage.clear();
  systemDark = false;
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('dir');
  document.documentElement.removeAttribute('lang');
});

afterEach(() => {
  cleanup();
});
