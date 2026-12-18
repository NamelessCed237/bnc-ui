import type { PartialMessages } from './types';

export {
  applyLocale,
  createBncI18n,
  DEFAULT_LOCALE_STORAGE_KEY,
  type BncI18n,
  type LocaleInfo,
} from './createI18n';
export {
  I18nProvider,
  useLocale,
  useT,
  type I18nProviderProps,
  type LocaleContextValue,
  type TranslateFn,
} from './I18nProvider';
export { en } from './locales/en';
export { fr } from './locales/fr';
export type {
  DeepPartial,
  I18nOptions,
  I18nPlatform,
  LoadedLocale,
  LocaleDefinition,
  MaybeLoader,
  MessageKey,
  Messages,
  PartialMessages,
  TextDirection,
} from './types';

/** Aide au typage d'un fichier de traduction du projet hôte. */
export function defineMessages(messages: PartialMessages): PartialMessages {
  return messages;
}
