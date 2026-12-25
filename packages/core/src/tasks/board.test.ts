import { describe, expect, it } from 'vitest';
import { formatFileSize, groupTasks, ordersForDrop, taskProgress } from './board';
import type { TaskItem } from './types';

const task = (id: number, status: string, order?: number): TaskItem => ({
  id,
  title: `T${id}`,
  status,
  order,
});
const columns = [
  { key: 'todo', title: 'To do' },
  { key: 'done', title: 'Done' },
];

/** Colonne obtenue après avoir appliqué les positions calculées. */
function drop(others: TaskItem[], index: number) {
  const { order, renumber } = ordersForDrop(others, index);
  const updated = others.map((item) => ({
    ...item,
    order: renumber.find((change) => change.id === item.id)?.order ?? item.order,
  }));
  return groupTasks([...updated, task(99, 'todo', order)], columns).todo!.map((item) => item.id);
}

describe('groupTasks', () => {
  it('trie par position, puis place à la suite les tâches sans position', () => {
    const groups = groupTasks([task(1, 'todo'), task(2, 'todo', 5), task(3, 'todo', 2)], columns);
    expect(groups.todo!.map((item) => item.id)).toEqual([3, 2, 1]);
    expect(groups.done).toEqual([]);
  });

  it('garde visible une tâche au statut inconnu', () => {
    expect(groupTasks([task(1, 'archived')], columns).todo).toHaveLength(1);
    expect(groupTasks([task(1, 'constructor')], columns).todo).toHaveLength(1);
  });
});

describe('ordersForDrop', () => {
  const numbered = [task(1, 'todo', 1), task(2, 'todo', 2), task(3, 'todo', 3)];

  it.each([
    [0, [99, 1, 2, 3]],
    [1, [1, 99, 2, 3]],
    [3, [1, 2, 3, 99]],
  ])('pose la tâche à l’index %i sans toucher aux autres', (index, expected) => {
    expect(ordersForDrop(numbered, index).renumber).toEqual([]);
    expect(drop(numbered, index)).toEqual(expected);
  });

  it('numérote les voisines sans position ou à égalité', () => {
    expect(drop([task(1, 'todo'), task(2, 'todo')], 1)).toEqual([1, 99, 2]);
    expect(drop([task(1, 'todo', 4), task(2, 'todo', 4)], 1)).toEqual([1, 99, 2]);
    expect(drop([], 0)).toEqual([99]);
  });
});

describe('affichage', () => {
  it('déduit l’avancement des sous-tâches s’il n’est pas fourni', () => {
    const subtasks = [
      { id: 1, title: 'a', done: true },
      { id: 2, title: 'b' },
      { id: 3, title: 'c' },
    ];
    expect(taskProgress({ ...task(1, 'todo'), subtasks })).toBe(33);
    expect(taskProgress({ ...task(1, 'todo'), subtasks, progress: 80 })).toBe(80);
    expect(taskProgress(task(1, 'todo'))).toBeUndefined();
  });

  it('formate la taille des fichiers', () => {
    expect(formatFileSize(2_450_000, 'en')).toBe('2.5 MB');
    expect(formatFileSize(0, 'en')).toBe('0 byte');
  });
});
