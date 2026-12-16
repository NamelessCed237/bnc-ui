import { describe, expect, it } from 'vitest';
import { evaluateRule } from '../access/AccessContext';
import { defineResource } from './defineResource';
import { createResourceRegistry } from './registry';

const CustomList = () => null;

describe('defineResource', () => {
  it('normalise le chemin, l’identifiant et active toutes les pages par défaut', () => {
    const resource = defineResource({ name: 'products' });
    expect(resource.path).toBe('/products');
    expect(resource.idField).toBe('id');
    expect(Object.keys(resource.pages)).toEqual(['list', 'create', 'edit', 'show']);
  });

  it('retire une page avec false et garde un composant écrit à la main', () => {
    const resource = defineResource({
      name: 'orders',
      path: '/sales/orders/',
      create: false,
      list: CustomList,
    });
    expect(resource.path).toBe('/sales/orders');
    expect(resource.pages.create).toBeUndefined();
    expect(resource.pages.list?.component).toBe(CustomList);
    expect(resource.pages.edit?.component).toBeUndefined();
  });

  it('refuse un nom invalide', () => {
    expect(() => defineResource({ name: 'mes produits' })).toThrow(/invalide/);
  });
});

describe('createResourceRegistry', () => {
  const products = defineResource({ name: 'products' });
  const variants = defineResource({ name: 'variants', menu: { parent: 'products' } });

  it('retrouve les resources et calcule leurs URLs', () => {
    const registry = createResourceRegistry([products, variants]);
    expect(registry.get('variants')).toBe(variants);
    expect(registry.pathTo('products', 'list')).toBe('/products');
    expect(registry.pathTo('products', 'create')).toBe('/products/create');
    expect(registry.pathTo('products', 'show', 'a b')).toBe('/products/a%20b');
    expect(registry.pathTo('products', 'edit', 7)).toBe('/products/7/edit');
  });

  it('signale les doublons et les parents inconnus', () => {
    expect(() => createResourceRegistry([products, products])).toThrow(/deux fois/);
    expect(() => createResourceRegistry([variants])).toThrow(/n'existe pas/);
  });
});

describe('evaluateRule', () => {
  it('autorise sans règle, filtre par rôle ou par fonction', () => {
    expect(evaluateRule(undefined, [])).toBe(true);
    expect(evaluateRule(['admin', 'editor'], ['editor'])).toBe(true);
    expect(evaluateRule(['admin'], ['viewer'])).toBe(false);
    const ownOnly = ({ roles, record }: { roles: string[]; record?: { ownerId: number } }) =>
      roles.includes('admin') || record?.ownerId === 1;
    expect(evaluateRule(ownOnly, ['viewer'], { ownerId: 1 })).toBe(true);
    expect(evaluateRule(ownOnly, ['viewer'], { ownerId: 2 })).toBe(false);
  });
});
