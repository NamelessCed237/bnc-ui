import { App } from 'antd';
import {
  useOptionalAuth,
  useDataProvider,
  useOptionalResourceRegistry,
  useResourceTasks,
  useT,
  type TaskItem,
  type UseResourceTasksOptions,
} from '@bncui/core';
import { TaskBoard, type TaskBoardProps } from './TaskBoard';

export interface ResourceTaskBoardProps<T = TaskItem>
  extends
    UseResourceTasksOptions<T>,
    Omit<
      TaskBoardProps,
      'tasks' | 'loading' | 'error' | 'onRetry' | 'onChange' | 'onAdd' | 'onDelete' | 'onUpload'
    > {}

/**
 * `TaskBoard` branché sur une resource : lecture, ajout, déplacement et suppression, selon les
 * droits `create`, `edit` et `delete`. Une modification refusée est annulée à l'écran.
 */
export function ResourceTaskBoard<T = TaskItem>({
  resource,
  filters,
  toTask,
  toRecord,
  currentUser,
  ...props
}: ResourceTaskBoardProps<T>) {
  const t = useT();
  const { message } = App.useApp();
  const identity = useOptionalAuth()?.identity;
  const provider = useDataProvider(useOptionalResourceRegistry()?.get(resource)?.dataProvider);
  const board = useResourceTasks<T>({ resource, filters, toTask, toRecord });

  const report = (error: unknown) => {
    message.error((error instanceof Error && error.message) || t('states.errorTitle'));
  };
  const reportAndRethrow = (error: unknown) => {
    report(error);
    throw error;
  };

  return (
    <TaskBoard
      {...props}
      tasks={board.tasks}
      loading={board.loading}
      error={board.error}
      onRetry={() => void board.refetch()}
      onChange={
        board.canEdit ? (id, patch) => void board.change(id, patch).catch(report) : undefined
      }
      onAdd={
        board.canCreate
          ? (values) =>
              board
                .add({ ...values, order: Date.now(), createdAt: new Date().toISOString() })
                .catch(reportAndRethrow)
          : undefined
      }
      onDelete={board.canDelete ? (id) => board.remove(id).catch(reportAndRethrow) : undefined}
      onUpload={
        provider.upload
          ? async (file) => {
              const { url } = await provider.upload!({ file, resource });
              return { name: file.name, size: file.size, url };
            }
          : undefined
      }
      currentUser={
        currentUser ??
        (identity ? { id: identity.id, name: identity.name, avatar: identity.avatar } : undefined)
      }
    />
  );
}
