import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { AnyField } from '../fields/helpers';
import { memoryDataProvider } from '../providers/memory';
import { renderWithBnc } from '../test-utils/render';
import { DataTable } from './DataTable/DataTable';
import { ResourceFilters } from './DataTable/ResourceFilters';
import type { FilterValues } from './DataTable/state';

const definitions: Record<string, AnyField> = {
  name: { type: 'text', searchable: true },
  price: { type: 'number', filterable: true, sortable: true },
  status: {
    type: 'select',
    filterable: true,
    options: [
      { value: 'draft', label: 'Draft' },
      { value: 'published', label: 'Published' },
    ],
  },
  active: { type: 'boolean', filterable: true },
  publishedAt: { type: 'date', filterable: true },
};

const rows = [
  { id: 1, name: 'Alpha', price: 30, status: 'draft', active: true },
  { id: 2, name: 'Beta', price: 10, status: 'published', active: false },
  { id: 3, name: 'Gamma', price: 20, status: 'published', active: true },
];

describe('ResourceFilters', () => {
  it('déduit un filtre de chaque type de champ', () => {
    renderWithBnc(
      <ResourceFilters
        resource="products"
        definitions={definitions}
        value={{}}
        onChange={() => {}}
      />,
    );
    // number → plage, select → liste, boolean → oui/non, date → période ; texte non filtrable.
    expect(screen.getByLabelText('Min')).toBeTruthy();
    expect(screen.getByLabelText('Max')).toBeTruthy();
    expect(screen.getByText('Status')).toBeTruthy();
    expect(screen.getByText('Active')).toBeTruthy();
    expect(screen.getByPlaceholderText('Start date')).toBeTruthy();
    expect(screen.queryByText('Name')).toBeNull();
  });

  it("n'envoie les valeurs qu'au clic sur Filtrer", async () => {
    const user = userEvent.setup();
    const applied: FilterValues[] = [];
    renderWithBnc(
      <ResourceFilters
        resource="products"
        definitions={definitions}
        value={{}}
        onChange={(value) => applied.push(value)}
      />,
    );
    await user.type(screen.getByLabelText('Min'), '15');
    expect(applied).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Filter' }));
    expect(applied).toEqual([{ price: [15, null] }]);
  });
});

describe('DataTable responsive', () => {
  it('affiche des cartes, filtre dans le tiroir et trie par liste', async () => {
    const user = userEvent.setup();
    renderWithBnc(
      <DataTable
        resource="products"
        definitions={definitions}
        layout="cards"
        rowActions={false}
        bulkActions={false}
        toolbarActions={false}
        rowClick={false}
      />,
      memoryDataProvider({ products: rows }),
    );
    const list = await screen.findByRole('list');
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(3));

    await user.click(screen.getByRole('button', { name: /Filters/ }));
    await user.type(screen.getByLabelText('Max'), '25');
    await user.click(screen.getByRole('button', { name: 'Filter' }));
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(2));
    expect(within(list).queryByText('Alpha')).toBeNull();
  });

  it('montre la barre de filtres au-dessus du tableau', async () => {
    renderWithBnc(
      <DataTable
        resource="products"
        definitions={definitions}
        layout="table"
        filterBar
        rowActions={false}
        bulkActions={false}
        toolbarActions={false}
      />,
      memoryDataProvider({ products: rows }),
    );
    expect(await screen.findByText('Gamma')).toBeTruthy();
    expect(screen.getByLabelText('Min')).toBeTruthy();
    // Plus de menu de filtre dans les en-têtes de colonnes.
    expect(document.querySelector('.ant-table-filter-trigger')).toBeNull();
  });
});
