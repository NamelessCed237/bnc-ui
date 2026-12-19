import { describe, expect, it } from 'vitest';
import { nativePath, parseParam, withQuery } from './routes';

describe('routes mobiles', () => {
  it('construit les chemins par nom de resource', () => {
    expect(nativePath('products', 'list')).toBe('/products');
    expect(nativePath('products', 'create')).toBe('/products/create');
    expect(nativePath('products', 'show', 12)).toBe('/products/12');
    expect(nativePath('products', 'edit', 'a b')).toBe('/products/a%20b/edit');
  });

  it('ajoute une chaîne de requête sans les valeurs vides', () => {
    expect(withQuery('/orders', { customerId: 3, x: undefined })).toBe('/orders?customerId=3');
    expect(withQuery('/orders', {})).toBe('/orders');
  });

  it('convertit les paramètres de route', () => {
    expect(parseParam('3')).toBe(3);
    expect(parseParam('true')).toBe(true);
    expect(parseParam('abc')).toBe('abc');
    expect(parseParam('')).toBe('');
  });
});
