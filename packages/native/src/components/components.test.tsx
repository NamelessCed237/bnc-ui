import { type AuthProvider, type DataProvider, defineResource, memoryStorage } from '@bncui/core';
import { memoryDataProvider } from '@bncui/core/providers/memory';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { router } from '../../test/setup';
import { BncNativeApp } from '../BncNativeApp';
import { defineNativeConfig } from '../config';
import { ResourceDetails } from './ResourceDetails';
import { ResourceForm } from './ResourceForm';
import { ResourceSelect } from './ResourceSelect';
import { ResourceStat } from './ResourceStat';
import { ResourceTable } from './ResourceTable';
import { ResourceValue } from './ResourceValue';
import { StatCard } from './StatCard';

const products = defineResource({
  name: 'products',
  recordTitle: (record) => String(record.name),
  fields: {
    name: { type: 'text', required: true, searchable: true, sortable: true },
    price: { type: 'money', currency: 'EUR' },
    cost: { type: 'number', access: ['admin'] },
    status: { type: 'select', options: ['draft', 'published'], filterable: true },
  },
});
const rows = [
  { id: 1, name: 'Alpha', price: 30, cost: 12345, status: 'draft' },
  { id: 2, name: 'Beta', price: 10, cost: 12345, status: 'published' },
  { id: 3, name: 'Gamma', price: 20, cost: 12345, status: 'published' },
];

const as = (role: string): AuthProvider => ({
  login: async () => ({ success: true }),
  logout: async () => {},
  check: async () => ({ authenticated: true }),
  getIdentity: async () => ({ id: 1, name: role }),
  getRoles: async () => [role],
});

/** Rendu dans la vraie racine de l'app mobile, en anglais. */
function show(
  ui: ReactNode,
  { role = 'viewer', data }: { role?: string; data?: DataProvider } = {},
) {
  const config = defineNativeConfig({
    app: { name: 'Test' },
    storage: memoryStorage(),
    i18n: { defaultLocale: 'en' },
    resources: [products],
    authProvider: as(role),
    dataProvider: data ?? memoryDataProvider({ products: rows }),
  });
  return render(<BncNativeApp config={config}>{ui}</BncNativeApp>);
}

describe('StatCard et ResourceStat', () => {
  it('affiche valeur, unité et évolution', async () => {
    show(<StatCard title="Sales" value={1234} suffix="kg" trend={-5} description="vs May" />);
    expect(await screen.findByText('1,234')).toBeTruthy();
    expect(screen.getByText('kg')).toBeTruthy();
    expect(screen.getByText('5 %')).toBeTruthy();
    expect(screen.getByText('vs May')).toBeTruthy();
  });

  it('compte les enregistrements filtrés', async () => {
    show(
      <ResourceStat
        resource="products"
        title="Published"
        filters={[{ field: 'status', operator: 'eq', value: 'published' }]}
      />,
    );
    expect(await screen.findByText('2')).toBeTruthy();
  });
});

describe('ResourceValue et ResourceDetails', () => {
  it('formate selon le type et masque un champ interdit au rôle', async () => {
    show(
      <>
        <ResourceValue resource="products" field="price" value={30} />
        <ResourceValue resource="products" field="cost" value={12345} />
      </>,
    );
    expect(await screen.findByText('€30.00')).toBeTruthy();
    expect(screen.queryByText('12,345')).toBeNull();
  });

  it('charge un enregistrement et montre les champs permis', async () => {
    show(<ResourceDetails resource="products" id={1} />);
    expect(await screen.findByText('Alpha')).toBeTruthy();
    expect(screen.getByText('€30.00')).toBeTruthy();
    expect(screen.queryByText('Cost')).toBeNull();
  });

  it('montre le champ réservé à un administrateur', async () => {
    show(<ResourceDetails resource="products" id={1} fields={['cost']} />, { role: 'admin' });
    expect(await screen.findByText('12,345')).toBeTruthy();
    expect(screen.queryByText('Alpha')).toBeNull();
  });
});

describe('ResourceSelect', () => {
  it('propose les enregistrements, renvoie le choix et affiche son libellé', async () => {
    const onChange = vi.fn();
    show(<ResourceSelect resource="products" label="Product" onChange={onChange} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Product' }));
    fireEvent.click(await screen.findByText('Beta'));
    expect(onChange).toHaveBeenCalledWith(2);
    await waitFor(() => expect(screen.getByDisplayValue('Beta')).toBeTruthy());
  });

  it('respecte une valeur contrôlée et les filtres', async () => {
    show(
      <ResourceSelect
        resource="products"
        label="Product"
        value={undefined}
        filters={[{ field: 'status', operator: 'eq', value: 'published' }]}
      />,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Product' }));
    fireEvent.click(await screen.findByText('Gamma'));
    expect(screen.queryByText('Alpha')).toBeNull();
    expect(screen.queryByDisplayValue('Gamma')).toBeNull();
  });
});

describe('ResourceForm', () => {
  it('refuse un champ requis vide, puis enregistre', async () => {
    const onSaved = vi.fn();
    show(<ResourceForm resource="products" action="create" onSaved={onSaved} />);
    fireEvent.click(await screen.findByText('Save'));
    expect(await screen.findByText('Name is required')).toBeTruthy();
    expect(onSaved).not.toHaveBeenCalled();

    fireEvent.change(screen.getAllByRole('textbox')[0]!, { target: { value: 'Delta' } });
    fireEvent.click(screen.getByText('Save'));
    await waitFor(() =>
      expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ name: 'Delta' })),
    );
    expect(await screen.findByText('Item created')).toBeTruthy();
  });

  it("charge l'enregistrement à modifier et annule", async () => {
    const onCancel = vi.fn();
    show(<ResourceForm resource="products" action="edit" id={2} onCancel={onCancel} />);
    expect(await screen.findByDisplayValue('Beta')).toBeTruthy();
    fireEvent.click(screen.getByText('Cancel'));
    expect(onCancel).toHaveBeenCalled();
  });
});

describe('ResourceTable', () => {
  it('charge la suite, puis ouvre la fiche', async () => {
    show(<ResourceTable resource="products" pageSize={2} />);
    expect(await screen.findByText('Beta')).toBeTruthy();
    expect(screen.queryByText('Gamma')).toBeNull();
    fireEvent.click(screen.getByText('Show more'));
    fireEvent.click(await screen.findByText('Gamma'));
    expect(router.push).toHaveBeenCalledWith('/products/3');
  });

  it('applique colonnes, tri et action au clic donnés en props', async () => {
    const onRow = vi.fn();
    show(
      <ResourceTable
        resource="products"
        columns={['price']}
        defaultSort={{ field: 'name', order: 'desc' }}
        rowClick={onRow}
      />,
    );
    const titles = (await screen.findAllByText(/^(Alpha|Beta|Gamma)$/)).map((n) => n.textContent);
    expect(titles).toEqual(['Gamma', 'Beta', 'Alpha']);
    expect(screen.queryByText('Status')).toBeNull();
    fireEvent.click(screen.getByText('Beta'));
    expect(onRow).toHaveBeenCalledWith(expect.objectContaining({ id: 2 }));
    expect(router.push).not.toHaveBeenCalled();
  });

  it('filtre depuis la recherche', async () => {
    show(<ResourceTable resource="products" />);
    await screen.findByText('Alpha');
    const search = screen.getByPlaceholderText(/Search/);
    fireEvent.change(search, { target: { value: 'gam' } });
    fireEvent.keyDown(search, { key: 'Enter' });
    await waitFor(() => expect(screen.queryByText('Alpha')).toBeNull());
    expect(screen.getByText('Gamma')).toBeTruthy();
  });
});
