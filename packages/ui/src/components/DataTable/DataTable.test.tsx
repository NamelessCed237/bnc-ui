import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { memoryDataProvider } from '@bncui/core/providers/memory';
import { renderWithBnc } from '../../test-utils/render';
import { DataTable } from './DataTable';

const definitions = {
  name: { type: 'text', sortable: true, searchable: true },
  price: { type: 'number', sortable: true },
} as const;

function setup() {
  const db = memoryDataProvider({
    products: [
      { id: 1, name: 'Alpha', price: 30 },
      { id: 2, name: 'Beta', price: 10 },
      { id: 3, name: 'Gamma', price: 20 },
    ],
  });
  renderWithBnc(
    <DataTable
      resource="products"
      definitions={definitions}
      rowActions={['delete']}
      bulkActions={false}
      toolbarActions={false}
      rowClick={false}
    />,
    db,
  );
  return db;
}

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]!.textContent);

describe('DataTable', () => {
  it('affiche les lignes, trie et recherche côté provider', async () => {
    const user = userEvent.setup();
    setup();
    expect(await screen.findByText('Gamma')).toBeTruthy();
    expect(names()).toEqual(['Alpha', 'Beta', 'Gamma']);

    await user.click(screen.getByRole('columnheader', { name: /Price/ }));
    await waitFor(() => expect(names()).toEqual(['Beta', 'Gamma', 'Alpha']));

    await user.type(screen.getByPlaceholderText('Search…'), 'gam{Enter}');
    await waitFor(() => expect(names()).toEqual(['Gamma']));
  });

  it('supprime une ligne après confirmation', async () => {
    const user = userEvent.setup();
    const db = setup();
    const row = (await screen.findByText('Beta')).closest('tr')!;
    await user.click(within(row as HTMLElement).getByRole('button', { name: 'Delete' }));
    const confirm = (await screen.findByText('Delete?')).closest('.ant-popover') as HTMLElement;
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(screen.queryByText('Beta')).toBeNull());
    expect((await db.getList({ resource: 'products' })).total).toBe(2);
  });
});
