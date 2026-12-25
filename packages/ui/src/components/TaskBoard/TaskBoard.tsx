import {
  AppstoreOutlined,
  CalendarOutlined,
  FolderOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import { Button, Card, Flex, Result, Tabs, Typography } from 'antd';
import { useMemo, useState, type ReactNode } from 'react';
import {
  groupTasks,
  sameId,
  useT,
  type Id,
  type TaskColumn,
  type TaskItem,
  type TaskPatch,
} from '@bncui/core';
import { BoardView } from './BoardView';
import { CalendarView, FilesView, ListView } from './OtherViews';
import { TaskDetails, type TaskDetailsProps } from './TaskDetails';

export type TaskView = 'list' | 'board' | 'calendar' | 'files';

const VIEW_ICONS: Record<TaskView, ReactNode> = {
  list: <UnorderedListOutlined />,
  board: <AppstoreOutlined />,
  calendar: <CalendarOutlined />,
  files: <FolderOutlined />,
};

export interface TaskBoardProps extends Pick<
  TaskDetailsProps,
  'onDelete' | 'onUpload' | 'people' | 'currentUser'
> {
  tasks: TaskItem[];
  columns: TaskColumn[];
  /** Défaut : « Mes tâches ». */
  title?: ReactNode;
  /** Éléments à droite du titre. */
  extra?: ReactNode;
  /** Vues proposées, dans l'ordre. Défaut : liste, tableau, calendrier, fichiers. */
  views?: TaskView[];
  /** Défaut : `board`. */
  defaultView?: TaskView;
  loading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
  /**
   * Modification d'une tâche : déplacement, statut, sous-tâche, commentaire…
   * Absent : tableau en lecture seule.
   */
  onChange?: (id: Id, patch: TaskPatch) => unknown;
  /** Ajout d'une tâche. Absent : pas de bouton d'ajout. Une promesse rejetée garde la saisie. */
  onAdd?: (values: TaskPatch) => unknown;
  /** Colonne où saisir une nouvelle tâche, pour l'ouvrir depuis un bouton extérieur. */
  adding?: string | null;
  onAddingChange?: (column: string | null) => void;
  /** Boutons ajoutés en haut de la fiche d'une tâche. */
  detailsExtra?: (task: TaskItem) => ReactNode;
}

/**
 * Gestion de tâches : tableau par colonnes, liste, calendrier, fichiers, et fiche détaillée.
 * Les données viennent des props ; `ResourceTaskBoard` les lit dans une resource.
 */
export function TaskBoard({
  tasks,
  columns,
  title,
  extra,
  views = ['list', 'board', 'calendar', 'files'],
  defaultView = 'board',
  loading,
  error,
  onRetry,
  onChange,
  onAdd,
  adding: controlledAdding,
  onAddingChange,
  detailsExtra,
  onDelete,
  onUpload,
  people,
  currentUser,
}: TaskBoardProps) {
  const t = useT();
  const [chosenView, setView] = useState<TaskView>(defaultView);
  const [ownAdding, setOwnAdding] = useState<string | null>(null);
  // L'identifiant reste après la fermeture : la fiche garde son contenu pendant l'animation.
  const [selected, setSelected] = useState<{ id: Id; open: boolean } | null>(null);
  const groups = useMemo(() => groupTasks(tasks, columns), [tasks, columns]);

  const adding = controlledAdding !== undefined ? controlledAdding : ownAdding;
  const setAdding = (column: string | null) => {
    setOwnAdding(column);
    onAddingChange?.(column);
  };
  // La saisie se fait dans les colonnes.
  const wanted = adding !== null && views.includes('board') ? 'board' : chosenView;
  const view = views.includes(wanted) ? wanted : views[0];
  const task = tasks.find((item) => sameId(item.id, selected?.id));
  const open = (item: TaskItem) => setSelected({ id: item.id, open: true });
  const shared = { tasks, columns, loading, onOpen: open };

  return (
    <Card styles={{ body: { padding: 16 } }} style={{ minHeight: '100%' }}>
      <Flex justify="space-between" align="center" gap={12} wrap>
        <Typography.Title level={3} style={{ margin: 0 }}>
          {title ?? t('tasks.title')}
        </Typography.Title>
        {extra}
      </Flex>
      {views.length > 1 ? (
        <Tabs
          activeKey={view}
          onChange={(key) => {
            setAdding(null);
            setView(key as TaskView);
          }}
          items={views.map((key) => ({
            key,
            label: t(`tasks.views.${key}`),
            icon: VIEW_ICONS[key],
          }))}
        />
      ) : (
        <div style={{ height: 16 }} />
      )}
      {error && !tasks.length ? (
        <Result
          status="error"
          title={t('states.errorTitle')}
          subTitle={error.message}
          extra={onRetry ? <Button onClick={onRetry}>{t('common.retry')}</Button> : undefined}
        />
      ) : view === 'list' ? (
        <ListView {...shared} />
      ) : view === 'calendar' ? (
        <CalendarView {...shared} />
      ) : view === 'files' ? (
        <FilesView tasks={tasks} onOpen={open} />
      ) : (
        <BoardView
          columns={columns}
          groups={groups}
          loading={loading}
          onOpen={open}
          onChange={onChange}
          onAdd={onAdd}
          adding={adding}
          onAddingChange={setAdding}
        />
      )}
      <TaskDetails
        task={task}
        open={selected?.open ?? false}
        onClose={() => setSelected((current) => current && { ...current, open: false })}
        columns={columns}
        onChange={onChange}
        onDelete={onDelete}
        onUpload={onUpload}
        people={people}
        currentUser={currentUser}
        extra={task ? detailsExtra?.(task) : undefined}
      />
    </Card>
  );
}
