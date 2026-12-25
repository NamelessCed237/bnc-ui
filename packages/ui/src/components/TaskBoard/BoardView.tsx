import { PlusOutlined } from '@ant-design/icons';
import { Button, Flex, Grid, Input, Skeleton, Typography, theme } from 'antd';
import { useRef, useState, type DragEvent } from 'react';
import {
  ordersForDrop,
  sameId,
  useResolveText,
  useT,
  type Id,
  type TaskColumn,
  type TaskItem,
  type TaskPatch,
} from '@bncui/core';
import { TaskCard } from './TaskCard';
import { ColumnIcon } from './shared';

export interface BoardViewProps {
  columns: TaskColumn[];
  groups: Record<string, TaskItem[]>;
  loading?: boolean;
  onOpen: (task: TaskItem) => void;
  onChange?: (id: Id, patch: TaskPatch) => unknown;
  onAdd?: (values: TaskPatch) => unknown;
  /** Colonne où une tâche est en cours de saisie. */
  adding: string | null;
  onAddingChange: (column: string | null) => void;
}

function NewTask({
  onSubmit,
  onClose,
}: {
  onSubmit: (title: string) => unknown;
  onClose: () => void;
}) {
  const t = useT();
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  // Fermer après l'envoi fait perdre le focus au champ : la tâche ne doit pas partir deux fois.
  const sent = useRef(false);
  const submit = async () => {
    if (sent.current) return;
    if (!title.trim()) return onClose();
    sent.current = true;
    setSaving(true);
    try {
      await onSubmit(title.trim());
      onClose();
    } catch {
      // Refusée : le texte saisi reste, pour réessayer.
      sent.current = false;
      setSaving(false);
    }
  };
  return (
    <Input
      autoFocus
      value={title}
      readOnly={saving}
      placeholder={t('tasks.newTitle')}
      aria-label={t('tasks.newTitle')}
      onChange={(event) => setTitle(event.target.value)}
      onPressEnter={() => void submit()}
      onBlur={() => {
        if (!title.trim()) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
    />
  );
}

/** Colonnes de cartes. Glisser-déposer à la souris ; au clavier et au doigt, statut dans la fiche. */
export function BoardView({
  columns,
  groups,
  loading,
  onOpen,
  onChange,
  onAdd,
  adding,
  onAddingChange,
}: BoardViewProps) {
  const t = useT();
  const resolve = useResolveText();
  const { token } = theme.useToken();
  const isPhone = Grid.useBreakpoint().sm === false;
  const [dragged, setDragged] = useState<Id | null>(null);
  const [target, setTarget] = useState<{ column: string; index: number } | null>(null);

  const others = (column: string) =>
    (groups[column] ?? []).filter((task) => !sameId(task.id, dragged ?? undefined));

  const onDragOver = (event: DragEvent<HTMLElement>, column: string) => {
    if (dragged === null) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    // Position : avant la première carte dont le milieu est sous le pointeur.
    const cards = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-task]')].filter(
      (card) => card.dataset.task !== String(dragged),
    );
    const found = cards.findIndex((card) => {
      const box = card.getBoundingClientRect();
      return event.clientY < box.top + box.height / 2;
    });
    const index = found === -1 ? cards.length : found;
    if (target?.column !== column || target.index !== index) setTarget({ column, index });
  };

  const stop = () => {
    setDragged(null);
    setTarget(null);
  };

  const onDrop = (event: DragEvent<HTMLElement>, column: string) => {
    if (dragged === null) return;
    event.preventDefault();
    const list = others(column);
    const index = target?.column === column ? target.index : list.length;
    const from = Object.keys(groups).find((key) =>
      groups[key]!.some((task) => sameId(task.id, dragged)),
    );
    const previous = from ? groups[from]!.findIndex((task) => sameId(task.id, dragged)) : -1;
    if (from !== column || previous !== index) {
      const { order, renumber } = ordersForDrop(list, index);
      for (const item of renumber) void onChange?.(item.id, { order: item.order });
      void onChange?.(dragged, { status: column, order });
    }
    stop();
  };

  const indicator = (
    <div aria-hidden style={{ height: 3, borderRadius: 2, background: token.colorPrimary }} />
  );

  return (
    <Flex
      gap={12}
      align="flex-start"
      style={{
        overflowX: 'auto',
        paddingBottom: 8,
        scrollSnapType: isPhone ? 'x mandatory' : undefined,
      }}
    >
      {columns.map((column) => {
        const tasks = groups[column.key] ?? [];
        const title = resolve(column.title);
        const visible = others(column.key);
        const dropIndex = target?.column === column.key ? target.index : -1;
        return (
          <section
            key={column.key}
            aria-label={title}
            onDragOver={(event) => onDragOver(event, column.key)}
            onDrop={(event) => onDrop(event, column.key)}
            style={{
              flex: isPhone ? '0 0 85%' : '1 0 270px',
              maxWidth: isPhone ? undefined : 360,
              minWidth: 0,
              scrollSnapAlign: 'start',
              padding: 10,
              borderRadius: token.borderRadiusLG,
              background: token.colorFillTertiary,
            }}
          >
            <Flex align="center" gap={8} style={{ marginBottom: 10, minHeight: 32 }}>
              <ColumnIcon column={column} />
              <Typography.Text strong style={{ fontSize: 16 }} ellipsis>
                {title}
              </Typography.Text>
              <span
                style={{
                  paddingInline: 6,
                  borderRadius: 4,
                  fontSize: 12,
                  background: token.colorFillSecondary,
                }}
              >
                {tasks.length}
              </span>
              {onAdd ? (
                <Button
                  type="text"
                  size="small"
                  icon={<PlusOutlined />}
                  aria-label={t('tasks.addTo', { column: title })}
                  onClick={() => onAddingChange(column.key)}
                  style={{ marginInlineStart: 'auto' }}
                />
              ) : null}
            </Flex>
            <Flex vertical gap={8}>
              {loading ? <Skeleton active paragraph={{ rows: 4 }} /> : null}
              {tasks.map((task) => {
                const isDragged = sameId(task.id, dragged ?? undefined);
                const before = !isDragged && visible.indexOf(task) === dropIndex;
                return (
                  <div
                    key={task.id}
                    data-task={String(task.id)}
                    draggable={Boolean(onChange)}
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', task.title);
                      setDragged(task.id);
                    }}
                    onDragEnd={stop}
                    style={{ opacity: isDragged ? 0.4 : 1 }}
                  >
                    {before ? <div style={{ marginBottom: 8 }}>{indicator}</div> : null}
                    <TaskCard task={task} onOpen={onOpen} />
                  </div>
                );
              })}
              {dropIndex !== -1 && dropIndex >= visible.length ? indicator : null}
              {onAdd && adding === column.key ? (
                <NewTask
                  onClose={() => onAddingChange(null)}
                  onSubmit={(value) => onAdd({ title: value, status: column.key })}
                />
              ) : onAdd ? (
                <Button
                  type="text"
                  icon={<PlusOutlined />}
                  onClick={() => onAddingChange(column.key)}
                  style={{ justifyContent: 'flex-start' }}
                >
                  {t('tasks.add')}
                </Button>
              ) : !loading && tasks.length === 0 ? (
                <Typography.Text type="secondary">{t('tasks.empty')}</Typography.Text>
              ) : null}
            </Flex>
          </section>
        );
      })}
    </Flex>
  );
}
