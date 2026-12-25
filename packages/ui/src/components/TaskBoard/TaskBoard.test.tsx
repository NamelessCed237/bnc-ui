import { createEvent, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { TaskColumn, TaskItem } from '@bncui/core';
import { memoryDataProvider } from '@bncui/core/providers/memory';
import { renderWithBnc } from '../../test-utils/render';
import { safeFileUrl } from './Attachment';
import { ResourceTaskBoard } from './ResourceTaskBoard';
import { TaskBoard } from './TaskBoard';

const columns: TaskColumn[] = [
  { key: 'todo', title: 'To do', icon: '✏️' },
  { key: 'done', title: 'Done', done: true },
];
const tasks: TaskItem[] = [
  {
    id: 1,
    title: 'Brand book',
    status: 'todo',
    order: 1,
    priority: 8,
    subtasks: [
      { id: 1, title: 'Mission' },
      { id: 2, title: 'Slogans', done: true },
    ],
  },
  { id: 2, title: 'Domain name', status: 'done', order: 1 },
];
const column = (name: string) => within(screen.getByRole('region', { name }));

describe('TaskBoard', () => {
  it('range les tâches par colonne, en lecture seule sans onChange', async () => {
    renderWithBnc(<TaskBoard tasks={tasks} columns={columns} />);
    expect(column('To do').getByText('Brand book')).toBeTruthy();
    expect(column('Done').getByText('Domain name')).toBeTruthy();
    expect(column('To do').getByText('50%')).toBeTruthy();
    expect(screen.queryByText('Add task')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Brand book' }));
    const details = within(await screen.findByRole('dialog'));
    expect(details.getByRole<HTMLInputElement>('checkbox', { name: 'Mission' }).disabled).toBe(
      true,
    );
    expect(details.queryByRole('button', { name: 'Delete' })).toBeNull();
  });

  it('déplace une tâche par glisser-déposer', () => {
    const onChange = vi.fn();
    renderWithBnc(<TaskBoard tasks={tasks} columns={columns} onChange={onChange} />);
    const card = screen.getByText('Brand book').closest('[data-task]')!;
    const target = screen.getByRole('region', { name: 'Done' });
    const dataTransfer = { setData: vi.fn(), effectAllowed: '', dropEffect: '' };
    fireEvent.dragStart(card, { dataTransfer });
    // jsdom : toutes les cartes sont à y = 0, le pointeur est donc sous la dernière.
    const over = createEvent.dragOver(target, { dataTransfer });
    Object.defineProperty(over, 'clientY', { value: 50 });
    fireEvent(target, over);
    fireEvent.drop(target, { dataTransfer });
    expect(onChange).toHaveBeenCalledExactlyOnceWith(1, { status: 'done', order: 2 });
  });

  it('change de vue', async () => {
    renderWithBnc(<TaskBoard tasks={tasks} columns={columns} views={['board', 'list']} />);
    await userEvent.click(screen.getByRole('tab', { name: /List/ }));
    expect(await screen.findByRole('table')).toBeTruthy();
    expect(screen.queryByRole('tab', { name: /Calendar/ })).toBeNull();
  });
});

describe('ResourceTaskBoard', () => {
  it('ajoute une tâche et coche une sous-tâche dans la resource', async () => {
    const provider = memoryDataProvider({ tasks });
    renderWithBnc(<ResourceTaskBoard resource="tasks" columns={columns} />, provider);
    await screen.findByText('Brand book');

    await userEvent.click(column('Done').getByRole('button', { name: 'Add a task to Done' }));
    await userEvent.type(screen.getByLabelText('Task title'), 'Launch{Enter}');
    await waitFor(() => expect(column('Done').getByText('Launch')).toBeTruthy());

    await userEvent.click(screen.getByRole('button', { name: 'Brand book' }));
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Mission' }));
    await waitFor(() => expect(column('To do').getByText('100%')).toBeTruthy());
    await waitFor(() => {
      const saved = provider.snapshot().tasks!.find((row) => row.id === 1) as unknown as TaskItem;
      expect(saved.subtasks!.every((subtask) => subtask.done)).toBe(true);
    });
  });

  it('annule à l’écran une modification refusée par le serveur', async () => {
    const provider = memoryDataProvider({ tasks });
    provider.update = () => Promise.reject(new Error('Refused'));
    renderWithBnc(<ResourceTaskBoard resource="tasks" columns={columns} />, provider);
    await userEvent.click(await screen.findByRole('button', { name: 'Brand book' }));
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Mission' }));
    expect(await screen.findByText('Refused')).toBeTruthy();
    expect(screen.getByRole<HTMLInputElement>('checkbox', { name: 'Mission' }).checked).toBe(false);
  });
});

it('n’ouvre pas les adresses dangereuses des pièces jointes', () => {
  expect(safeFileUrl('javascript:alert(1)')).toBeUndefined();
  expect(safeFileUrl(' javascript:alert(1)')).toBeUndefined();
  expect(safeFileUrl('https://example.com/a.pdf')).toBe('https://example.com/a.pdf');
  expect(safeFileUrl('/files/a.pdf')).toBe('/files/a.pdf');
});
