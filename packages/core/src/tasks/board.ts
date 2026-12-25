import type { Id } from '../resources/types';
import type { TaskColumn, TaskItem } from './types';

export const sameId = (a: Id | undefined, b: Id | undefined) =>
  a !== undefined && b !== undefined && String(a) === String(b);

/**
 * Tâches de chaque colonne, dans l'ordre d'affichage. Une tâche au statut inconnu va dans la
 * première colonne : elle reste visible au lieu de disparaître.
 */
export function groupTasks(tasks: TaskItem[], columns: TaskColumn[]): Record<string, TaskItem[]> {
  const groups: Record<string, TaskItem[]> = Object.fromEntries(
    columns.map((column) => [column.key, []]),
  );
  const first = columns[0]?.key;
  for (const task of tasks) {
    const key = Object.hasOwn(groups, task.status) ? task.status : first;
    if (key !== undefined) groups[key]!.push(task);
  }
  // Sans position, une tâche se place après celles qui en ont une, dans l'ordre reçu.
  for (const group of Object.values(groups)) {
    group.sort((a, b) => {
      const [left, right] = [a.order ?? Infinity, b.order ?? Infinity];
      return left === right ? 0 : left - right;
    });
  }
  return groups;
}

/**
 * Positions à écrire pour poser une tâche à `index` parmi `others` (la colonne sans elle).
 * Normalement une seule ; les voisines sans position en reçoivent une d'abord.
 */
export function ordersForDrop(
  others: TaskItem[],
  index: number,
): { order: number; renumber: { id: Id; order: number }[] } {
  const at = Math.max(0, Math.min(index, others.length));
  const before = others[at - 1];
  const after = others[at];
  const known = (task: TaskItem | undefined) => task === undefined || task.order !== undefined;
  if (known(before) && known(after)) {
    if (!before && !after) return { order: 1, renumber: [] };
    if (!before) return { order: after!.order! - 1, renumber: [] };
    if (!after) return { order: before.order! + 1, renumber: [] };
    const middle = (before.order! + after.order!) / 2;
    if (middle > before.order! && middle < after.order!) return { order: middle, renumber: [] };
  }
  const renumber = others.flatMap((task, position) => {
    const order = position < at ? position + 1 : position + 2;
    return task.order === order ? [] : [{ id: task.id, order }];
  });
  return { order: at + 1, renumber };
}

export type PriorityLevel = 'high' | 'medium' | 'low';

export function priorityLevel(priority: number): PriorityLevel {
  if (priority >= 8) return 'high';
  return priority >= 5 ? 'medium' : 'low';
}

/** Avancement en % : `progress`, sinon la part des sous-tâches terminées. */
export function taskProgress(task: TaskItem): number | undefined {
  if (task.progress !== undefined) return Math.round(Math.max(0, Math.min(100, task.progress)));
  if (!task.subtasks?.length) return undefined;
  const done = task.subtasks.filter((subtask) => subtask.done).length;
  return Math.round((done / task.subtasks.length) * 100);
}

/** Extension en majuscules, ex. « PDF ». */
export function fileType(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toUpperCase() : '';
}

/** Taille de fichier dans la langue courante, ex. « 2,5 Mo ». */
export function formatFileSize(bytes: number, locale?: string): string {
  const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;
  const index =
    bytes < 1 ? 0 : Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1000)));
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: units[index],
    maximumFractionDigits: index > 1 ? 1 : 0,
  }).format(bytes / 1000 ** index);
}
