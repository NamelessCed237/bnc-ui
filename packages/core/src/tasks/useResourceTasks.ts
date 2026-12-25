import { useCallback, useMemo, useRef, useState } from 'react';
import { useCanFn } from '../access/AccessContext';
import { useCreate, useDelete, useList, useUpdate } from '../data/hooks';
import type { CrudFilter } from '../data/types';
import type { Id } from '../resources/types';
import { sameId } from './board';
import type { TaskItem, TaskPatch } from './types';

export interface UseResourceTasksOptions<T> {
  resource: string;
  filters?: CrudFilter[];
  /** Enregistrement → tâche, si les champs de l'API ont d'autres noms. */
  toTask?: (record: T) => TaskItem;
  /** Inverse de `toTask` : modifications d'une tâche → champs envoyés à l'API. */
  toRecord?: (patch: TaskPatch) => Record<string, unknown>;
}

/**
 * Tâches d'une resource, pour un tableau web ou mobile. Les modifications s'affichent tout de
 * suite ; si le serveur les refuse, l'affichage revient en arrière et la promesse est rejetée.
 */
export function useResourceTasks<T = TaskItem>({
  resource,
  filters,
  toTask,
  toRecord,
}: UseResourceTasksOptions<T>) {
  const list = useList<T>({ resource, filters });
  const { mutateAsync: update } = useUpdate();
  const { mutateAsync: create } = useCreate();
  const { mutateAsync: destroy } = useDelete();
  const can = useCanFn();
  const [pending, setPending] = useState<{ key: number; id: Id; patch: TaskPatch }[]>([]);
  const nextKey = useRef(0);

  const tasks = useMemo(() => {
    const records = list.data?.data ?? [];
    return records.map((record) => {
      const task = toTask ? toTask(record) : (record as unknown as TaskItem);
      return pending
        .filter((change) => sameId(change.id, task.id))
        .reduce<TaskItem>((current, change) => ({ ...current, ...change.patch }), task);
    });
  }, [list.data, pending, toTask]);

  const change = useCallback(
    async (id: Id, patch: TaskPatch) => {
      const key = nextKey.current++;
      setPending((changes) => [...changes, { key, id, patch }]);
      try {
        await update({ resource, id, variables: toRecord ? toRecord(patch) : { ...patch } });
      } finally {
        // La liste est déjà relue à ce moment-là : pas de retour visible à l'ancienne valeur.
        setPending((changes) => changes.filter((item) => item.key !== key));
      }
    },
    [resource, toRecord, update],
  );

  const add = useCallback(
    async (values: TaskPatch) => {
      await create({ resource, variables: toRecord ? toRecord(values) : { ...values } });
    },
    [resource, toRecord, create],
  );

  const remove = useCallback(
    async (id: Id) => {
      await destroy({ resource, id });
    },
    [resource, destroy],
  );

  return {
    tasks,
    loading: list.isLoading,
    error: list.error,
    refetch: list.refetch,
    canCreate: can(resource, 'create'),
    canEdit: can(resource, 'edit'),
    canDelete: can(resource, 'delete'),
    change,
    add,
    remove,
  };
}
