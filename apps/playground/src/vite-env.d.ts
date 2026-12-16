/// <reference types="vite/client" />
/// <reference types="msw/vite/client" />

interface ImportMetaEnv {
  /** URL d'une vraie API REST. Absente : faux backend MSW. */
  readonly VITE_API_URL?: string;
}
