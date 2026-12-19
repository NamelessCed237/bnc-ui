import { describe, expect, it } from 'vitest';
import type { AnyField } from '../fields/helpers';
import { validateField } from './validation';

const t = (key: string, values?: Record<string, unknown>) =>
  `${key}${values?.min ?? values?.max ?? ''}`;
const field = (config: Partial<AnyField>) => ({ type: 'text', ...config }) as AnyField;

describe('validateField', () => {
  it('exige une valeur pour un champ obligatoire', async () => {
    expect(await validateField(field({ required: true }), '  ', 'Nom', t)).toBe(
      'validation.required',
    );
    expect(await validateField(field({ required: true }), 'ok', 'Nom', t)).toBeNull();
  });

  it('vérifie les e-mails et les adresses web selon le type', async () => {
    expect(await validateField(field({ type: 'email' }), 'abc', 'E-mail', t)).toBe(
      'validation.email',
    );
    expect(await validateField(field({ type: 'email' }), 'a@b.co', 'E-mail', t)).toBeNull();
    expect(await validateField(field({ type: 'url' }), 'exemple', 'Site', t)).toBe(
      'validation.url',
    );
  });

  it('refuse une date invalide', async () => {
    expect(await validateField(field({ type: 'date' }), '2026-13-45', 'Date', t)).toBe(
      'validation.type',
    );
    expect(await validateField(field({ type: 'date' }), '2026-12-19', 'Date', t)).toBeNull();
  });

  it('applique min et max aux nombres et aux longueurs', async () => {
    const price = field({ type: 'number', rules: [{ type: 'number', min: 1 }] });
    expect(await validateField(price, 0, 'Prix', t)).toBe('validation.min_value1');
    const name = field({ rules: [{ max: 3 }] });
    expect(await validateField(name, 'abcd', 'Nom', t)).toBe('validation.max_length3');
  });

  it('ignore les règles hors required sur une valeur vide et garde les messages fournis', async () => {
    expect(await validateField(field({ rules: [{ min: 3 }] }), '', 'Nom', t)).toBeNull();
    const custom = field({ rules: [{ pattern: /^A/, message: 'Commence par A' }] });
    expect(await validateField(custom, 'b', 'Code', t)).toBe('Commence par A');
  });

  it('utilise un validator', async () => {
    const config = field({
      rules: [
        {
          validator: async (_rule, value) => {
            if (value === 'x') throw new Error('Interdit');
          },
        },
      ],
    });
    expect(await validateField(config, 'x', 'Code', t)).toBe('Interdit');
    expect(await validateField(config, 'y', 'Code', t)).toBeNull();
  });
});
