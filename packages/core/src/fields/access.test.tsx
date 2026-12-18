import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useColumnVisibility } from '../list/columns';
import { memoryStorage } from '../storage';
import { BncConfigProvider } from '../config';
import { canEditField, canViewField, filterVisibleFields } from './access';
import type { AnyField } from './helpers';

const stock: AnyField = { type: 'number', access: { view: ['admin', 'editor'], edit: ['admin'] } };
const secret: AnyField = { type: 'text', access: ['admin'] };
const name: AnyField = { type: 'text' };

describe('accès aux champs', () => {
  it('sans règle, tout le monde voit et modifie', () => {
    expect(canViewField(name, [])).toBe(true);
    expect(canEditField(name, [])).toBe(true);
  });

  it('une règle seule vaut pour la lecture et la modification', () => {
    expect(canViewField(secret, ['editor'])).toBe(false);
    expect(canViewField(secret, ['admin'])).toBe(true);
    expect(canEditField(secret, ['admin'])).toBe(true);
  });

  it('view et edit séparés : lecture seule pour les uns, invisible pour les autres', () => {
    expect(canViewField(stock, ['editor'])).toBe(true);
    expect(canEditField(stock, ['editor'])).toBe(false);
    expect(canEditField(stock, ['admin'])).toBe(true);
    expect(canViewField(stock, ['viewer'])).toBe(false);
  });

  it("une règle peut dépendre de l'enregistrement", () => {
    const own: AnyField = {
      type: 'text',
      access: ({ record }) => (record as { mine?: boolean } | undefined)?.mine === true,
    };
    expect(canViewField(own, [], { mine: true })).toBe(true);
    expect(canViewField(own, [], { mine: false })).toBe(false);
  });

  it('filterVisibleFields retire les champs interdits', () => {
    expect(Object.keys(filterVisibleFields({ name, stock, secret }, ['editor']))).toEqual([
      'name',
      'stock',
    ]);
  });
});

describe('choix des colonnes', () => {
  const columns = ['name', 'price', 'stock', 'featured'];

  it('masque les colonnes par défaut, mémorise le choix et revient aux défauts', () => {
    const storage = memoryStorage();
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <BncConfigProvider config={{ app: { name: 'test' }, storage }}>{children}</BncConfigProvider>
    );
    const first = renderHook(() => useColumnVisibility('products', columns, ['featured']), {
      wrapper,
    });
    expect(first.result.current.visible).toEqual(['name', 'price', 'stock']);
    act(() => first.result.current.toggle('price', false));
    act(() => first.result.current.toggle('featured', true));
    expect(first.result.current.visible).toEqual(['name', 'stock', 'featured']);

    // Nouvel écran : le choix est relu depuis le stockage.
    const second = renderHook(() => useColumnVisibility('products', columns, ['featured']), {
      wrapper,
    });
    expect(second.result.current.visible).toEqual(['name', 'stock', 'featured']);
    act(() => second.result.current.reset());
    expect(second.result.current.visible).toEqual(['name', 'price', 'stock']);
  });

  it('garde toujours au moins une colonne', () => {
    const { result } = renderHook(() => useColumnVisibility('one', ['name', 'price'], [], false));
    act(() => result.current.toggle('price', false));
    act(() => result.current.toggle('name', false));
    expect(result.current.visible).toEqual(['name']);
  });

  it('ne propose que les colonnes permises : une colonne interdite enregistrée est ignorée', () => {
    const storage = memoryStorage({ 'bnc-columns:products': JSON.stringify(['price']) });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <BncConfigProvider config={{ app: { name: 'test' }, storage }}>{children}</BncConfigProvider>
    );
    const { result } = renderHook(() => useColumnVisibility('products', ['name', 'price']), {
      wrapper,
    });
    expect(result.current.visible).toEqual(['name']);
    expect(result.current.hidden).toEqual(['price']);
  });
});
