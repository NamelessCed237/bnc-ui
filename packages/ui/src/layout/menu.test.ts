import { describe, expect, it } from 'vitest';
import { buildMenuItems, findOpenKey, findSelectedKey, type MenuEntry } from './useMenuItems';

const entry = (key: string, extra: Partial<MenuEntry> = {}): MenuEntry => ({
  key,
  path: key,
  label: key.slice(1) || 'home',
  order: 1000,
  ...extra,
});

describe('buildMenuItems', () => {
  it('trie par order, regroupe par groupe et imbrique les enfants', () => {
    const items = buildMenuItems(
      [
        entry('/orders', { group: 'sales', order: 30, resourceName: 'orders' }),
        entry('/', { order: -Infinity }),
        entry('/invoices', { group: 'sales', parent: 'orders', resourceName: 'invoices' }),
        entry('/products', { group: 'catalog', order: 10, resourceName: 'products' }),
      ],
      (group) => group.toUpperCase(),
    );

    expect(items.map((item) => item?.key)).toEqual(['/', 'group:catalog', 'group:sales']);
    const sales = items[2] as {
      label: string;
      children: Array<{ key: string; children?: Array<{ key: string }> }>;
    };
    expect(sales.label).toBe('SALES');
    expect(sales.children[0]?.key).toBe('/orders#group');
    expect(sales.children[0]?.children?.map((child) => child.key)).toEqual([
      '/orders',
      '/invoices',
    ]);
  });

  it('remonte un enfant au premier niveau si son parent n’est pas visible', () => {
    const items = buildMenuItems(
      [entry('/invoices', { parent: 'orders', resourceName: 'invoices' })],
      (group) => group,
    );
    expect(items.map((item) => item?.key)).toEqual(['/invoices']);
  });
});

describe('findSelectedKey', () => {
  const entries = [{ path: '/' }, { path: '/products' }, { path: '/products-archive' }];
  it('choisit le préfixe le plus long, sans confondre les chemins voisins', () => {
    expect(findSelectedKey(entries, '/')).toBe('/');
    expect(findSelectedKey(entries, '/products/12/edit')).toBe('/products');
    expect(findSelectedKey(entries, '/products-archive')).toBe('/products-archive');
    expect(findSelectedKey(entries, '/unknown')).toBeUndefined();
  });
});

describe('findOpenKey', () => {
  const entries = [
    { path: '/orders', resourceName: 'orders' },
    { path: '/invoices', resourceName: 'invoices', parent: 'orders' },
    { path: '/products', resourceName: 'products' },
  ];
  it('ouvre le sous-menu du parent, ou celui de l’entrée qui a des enfants', () => {
    expect(findOpenKey(entries, '/invoices')).toBe('/orders#group');
    expect(findOpenKey(entries, '/orders')).toBe('/orders#group');
    expect(findOpenKey(entries, '/products')).toBeUndefined();
    expect(findOpenKey(entries, undefined)).toBeUndefined();
  });
});
