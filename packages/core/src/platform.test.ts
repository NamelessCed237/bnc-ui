import { afterEach, describe, expect, it, vi } from 'vitest';
import { createBncI18n, applyLocale } from './i18n/createI18n';
import { filterKind, toCrudFilters } from './list/filters';
import { memoryDataProvider } from './providers/memory';
import { defaultStorage, memoryStorage } from './storage';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('stockage', () => {
  it('utilise localStorage dans un navigateur', () => {
    expect(defaultStorage()).toBe(window.localStorage);
  });

  it('se replie sur la mémoire sans localStorage (React Native)', () => {
    vi.stubGlobal('localStorage', undefined);
    const storage = defaultStorage();
    storage.setItem('a', '1');
    expect(storage.getItem('a')).toBe('1');
    expect(storage).not.toBe(window.localStorage);
  });
});

describe('i18n et plateforme', () => {
  it('lit la langue mémorisée dans le stockage de la plateforme', () => {
    const storage = memoryStorage({ 'bnc-locale': 'en' });
    const bnc = createBncI18n({ defaultLocale: 'fr' }, { storage });
    expect(bnc.detectInitialLocale()).toBe('en');
  });

  it("prend les langues préférées de l'appareil fournies par la plateforme", () => {
    const bnc = createBncI18n(
      { defaultLocale: 'fr' },
      { storage: memoryStorage(), preferredLocales: () => ['de-DE', 'en-GB'] },
    );
    expect(bnc.detectInitialLocale()).toBe('en');
  });

  it('ajoute les réglages de la plateforme aux langues fournies et appelle onApply', () => {
    const onApply = vi.fn();
    const bnc = createBncI18n(
      {},
      { storage: memoryStorage(), locales: { fr: { antd: { web: true } } }, onApply },
    );
    const loaded = bnc.loadLocaleSync('fr')!;
    expect(loaded.antdLocale).toEqual({ web: true });
    applyLocale(bnc, loaded);
    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({ code: 'fr', dir: 'ltr' }));
    expect(bnc.i18n.t('common.save')).toBe('Enregistrer');
  });
});

describe('provider mémoire sans API du navigateur', () => {
  it('fonctionne sans structuredClone ni crypto.randomUUID', async () => {
    vi.stubGlobal('structuredClone', undefined);
    vi.stubGlobal('crypto', undefined);
    const db = memoryDataProvider({ notes: [{ id: 'a', title: 'Un' }] });
    const created = await db.create<{ id: string; title: string }>({
      resource: 'notes',
      variables: { title: 'Deux' },
    });
    expect(typeof created.data.id).toBe('string');
    expect(created.data.id).not.toBe('a');
    expect((await db.getList({ resource: 'notes' })).total).toBe(2);
  });

  it('garde ses données dans le stockage fourni', async () => {
    const storage = memoryStorage();
    const first = memoryDataProvider({ notes: [] }, { persistKey: 'db', storage });
    await first.create({ resource: 'notes', variables: { title: 'Gardée' } });
    const second = memoryDataProvider({ notes: [] }, { persistKey: 'db', storage });
    expect((await second.getList({ resource: 'notes' })).data).toEqual([
      expect.objectContaining({ title: 'Gardée' }),
    ]);
  });
});

describe('filtres déduits des types', () => {
  it('choisit le filtre selon le type du champ', () => {
    expect(filterKind({ type: 'money', filterable: true })).toBe('range');
    expect(filterKind({ type: 'datetime', filterable: true })).toBe('date-range');
    expect(filterKind({ type: 'relation', filterable: true })).toBe('relation');
    expect(filterKind({ type: 'text' })).toBeNull();
  });

  it('convertit les valeurs en filtres du data provider', () => {
    expect(
      toCrudFilters(
        { price: [10, 50], status: ['draft'] },
        { price: { type: 'money' }, status: { type: 'select' } },
      ),
    ).toEqual([
      { field: 'price', operator: 'between', value: [10, 50] },
      { field: 'status', operator: 'in', value: ['draft'] },
    ]);
  });
});
