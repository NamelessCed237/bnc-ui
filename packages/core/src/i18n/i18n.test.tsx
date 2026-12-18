import { act, render, screen, waitFor } from '@testing-library/react';
import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';
import { createBncI18n } from './createI18n';
import { I18nProvider, useLocale, useT } from './I18nProvider';
import type { I18nOptions, I18nPlatform } from './types';

/** Comme la plateforme web : la langue active se reflète sur <html>. */
const documentPlatform: I18nPlatform = {
  onApply: (loaded) => {
    document.documentElement.lang = loaded.code;
    document.documentElement.dir = loaded.dir;
  },
};

const hostOptions: I18nOptions = {
  defaultLocale: 'fr',
  detectBrowserLocale: false,
  locales: {
    // Langue ajoutée par le projet hôte, chargée à la demande, volontairement incomplète.
    es: {
      label: 'Español',
      messages: async () => ({ default: { common: { save: 'Guardar' } } }),
      dayjs: () => import('dayjs/locale/es'),
    },
    ar: { label: 'العربية', messages: { common: { save: 'حفظ' } }, dir: 'rtl' },
  },
  overrides: { fr: { common: { save: 'Valider' } } },
};

function Probe() {
  const t = useT();
  const { locale, direction, setLocale } = useLocale();
  return (
    <div>
      <span data-testid="save">{t('common.save')}</span>
      <span data-testid="cancel">{t('common.cancel')}</span>
      <span data-testid="locale">{locale}</span>
      <span data-testid="dir">{direction}</span>
      <button onClick={() => void setLocale('es')}>es</button>
      <button onClick={() => void setLocale('ar')}>ar</button>
      <button onClick={() => void setLocale('en')}>en</button>
    </div>
  );
}

describe('createBncI18n', () => {
  it('expose les langues fournies et celles du projet hôte', () => {
    const bnc = createBncI18n(hostOptions);
    expect(bnc.locales.map((l) => l.code)).toEqual(['fr', 'en', 'es', 'ar']);
    expect(bnc.locales.find((l) => l.code === 'ar')?.dir).toBe('rtl');
  });

  it('détecte la langue mémorisée puis celle du navigateur', () => {
    localStorage.setItem('bnc-locale', 'en');
    expect(createBncI18n(hostOptions).detectInitialLocale()).toBe('en');
    localStorage.setItem('bnc-locale', 'xx');
    expect(createBncI18n(hostOptions).detectInitialLocale()).toBe('fr');
  });

  it('refuse une langue non déclarée', async () => {
    await expect(createBncI18n().loadLocale('de')).rejects.toThrow(/Langue inconnue/);
  });
});

describe('I18nProvider', () => {
  it('rend directement dans la langue par défaut, avec les surcharges du projet', () => {
    render(
      <I18nProvider options={hostOptions} platform={documentPlatform}>
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByTestId('save').textContent).toBe('Valider');
    expect(screen.getByTestId('cancel').textContent).toBe('Annuler');
    expect(document.documentElement.lang).toBe('fr');
    expect(dayjs.locale()).toBe('fr');
  });

  it('charge une langue ajoutée par l’hôte, complète les clés manquantes et synchronise dayjs', async () => {
    render(
      <I18nProvider options={hostOptions} platform={documentPlatform}>
        <Probe />
      </I18nProvider>,
    );
    act(() => screen.getByText('es').click());
    await waitFor(() => expect(screen.getByTestId('locale').textContent).toBe('es'));
    expect(screen.getByTestId('save').textContent).toBe('Guardar');
    expect(screen.getByTestId('cancel').textContent).toBe('Cancel'); // repli sur l'anglais
    expect(dayjs.locale()).toBe('es');
    expect(localStorage.getItem('bnc-locale')).toBe('es');
  });

  it('passe en RTL pour une langue déclarée rtl', async () => {
    render(
      <I18nProvider options={hostOptions} platform={documentPlatform}>
        <Probe />
      </I18nProvider>,
    );
    act(() => screen.getByText('ar').click());
    await waitFor(() => expect(screen.getByTestId('dir').textContent).toBe('rtl'));
    expect(document.documentElement.dir).toBe('rtl');
    act(() => screen.getByText('en').click());
    await waitFor(() => expect(document.documentElement.dir).toBe('ltr'));
  });

  it('attend le chargement quand la langue de départ est asynchrone', async () => {
    localStorage.setItem('bnc-locale', 'es');
    render(
      <I18nProvider
        options={hostOptions}
        platform={documentPlatform}
        fallback={<span>chargement</span>}
      >
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByText('chargement')).toBeTruthy();
    await waitFor(() => expect(screen.getByTestId('save').textContent).toBe('Guardar'));
  });
});
