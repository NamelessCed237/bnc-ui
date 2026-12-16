import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

type Listener = (event: MediaQueryListEvent) => void;

/** matchMedia contrôlable : `setSystemDark(true)` simule un OS passé en sombre. */
const listeners = new Set<Listener>();
let systemDark = false;
const SCREEN_WIDTH = 1280;

export function setSystemDark(value: boolean) {
  systemDark = value;
  listeners.forEach((listener) => listener({ matches: value } as MediaQueryListEvent));
}

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn((query: string) => ({
    get matches() {
      if (query.includes('prefers-color-scheme')) return query.includes('dark') && systemDark;
      // Breakpoints antd : écran de bureau simulé (1280 px).
      const min = /min-width:\s*(\d+)px/.exec(query);
      const max = /max-width:\s*(\d+)px/.exec(query);
      return (!min || SCREEN_WIDTH >= Number(min[1])) && (!max || SCREEN_WIDTH <= Number(max[1]));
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

// jsdom ne fournit pas ResizeObserver, utilisé par le Menu et les Tabs d'antd.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
