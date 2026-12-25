import {
  CalendarOutlined,
  CheckCircleOutlined,
  CloseOutlined,
  DeleteOutlined,
  DownloadOutlined,
  LoadingOutlined,
  PaperClipOutlined,
  PieChartOutlined,
  PlusOutlined,
  SyncOutlined,
  TagOutlined,
  TeamOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import {
  App,
  Button,
  Checkbox,
  DatePicker,
  Drawer,
  Dropdown,
  Flex,
  Grid,
  Input,
  Progress,
  Select,
  Tabs,
  Typography,
  Upload,
  theme,
} from 'antd';
import dayjs from 'dayjs';
import { useState, type ReactNode } from 'react';
import {
  sameId,
  taskProgress,
  useFormatters,
  useResolveText,
  useT,
  type Id,
  type TaskAttachment,
  type TaskColumn,
  type TaskItem,
  type TaskPatch,
  type TaskPerson,
  type TaskSubtask,
} from '@bncui/core';
import { Attachment, safeFileUrl } from './Attachment';
import { CategoryTag, DueDate, PersonAvatar, PriorityBadge, localDate } from './shared';

export interface TaskDetailsProps {
  task: TaskItem | undefined;
  open: boolean;
  onClose: () => void;
  columns: TaskColumn[];
  /** Absent : fiche en lecture seule. */
  onChange?: (id: Id, patch: TaskPatch) => unknown;
  onDelete?: (id: Id) => unknown;
  /** Envoi d'une pièce jointe. Absent : pas de bouton d'ajout. */
  onUpload?: (file: File) => Promise<Omit<TaskAttachment, 'id'>>;
  /** Personnes proposées comme responsables. */
  people?: TaskPerson[];
  /** Auteur des nouveaux commentaires. Absent : pas de saisie de commentaire. */
  currentUser?: TaskPerson;
  /** Boutons ajoutés en haut de la fiche. */
  extra?: ReactNode;
}

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

function Row({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <Flex align="center" gap={12} style={{ minHeight: 32 }}>
      <Typography.Text type="secondary" style={{ width: 132, flexShrink: 0 }}>
        <span aria-hidden style={{ marginInlineEnd: 8 }}>
          {icon}
        </span>
        {label}
      </Typography.Text>
      <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
    </Flex>
  );
}

/** Champ d'une ligne, envoyé avec Entrée. */
function QuickInput({
  placeholder,
  onSubmit,
  button,
}: {
  placeholder: string;
  onSubmit: (text: string) => void;
  button: string;
}) {
  const [text, setText] = useState('');
  const submit = () => {
    if (!text.trim()) return;
    onSubmit(text.trim());
    setText('');
  };
  return (
    <Flex gap={8}>
      <Input
        value={text}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(event) => setText(event.target.value)}
        onPressEnter={submit}
      />
      <Button onClick={submit} disabled={!text.trim()}>
        {button}
      </Button>
    </Flex>
  );
}

function CountLabel({ label, count }: { label: string; count: number }) {
  const { token } = theme.useToken();
  return (
    <span>
      {label}
      {count > 0 ? (
        <span
          style={{
            marginInlineStart: 6,
            paddingInline: 5,
            borderRadius: 4,
            fontSize: 12,
            background: token.colorFillSecondary,
          }}
        >
          {count}
        </span>
      ) : null}
    </span>
  );
}

function Subtasks({ task, onChange }: { task: TaskItem; onChange?: (patch: TaskPatch) => void }) {
  const t = useT();
  const format = useFormatters();
  const { token } = theme.useToken();
  const subtasks = task.subtasks ?? [];
  const toggle = (subtask: TaskSubtask, done: boolean) =>
    onChange?.({
      subtasks: subtasks.map((item) => (sameId(item.id, subtask.id) ? { ...item, done } : item)),
    });
  return (
    <Flex vertical gap={12}>
      {!subtasks.length && !onChange ? (
        <Typography.Text type="secondary">{t('tasks.nothing')}</Typography.Text>
      ) : null}
      {subtasks.map((subtask) => (
        <div
          key={subtask.id}
          style={{ paddingBottom: 12, borderBottom: `1px solid ${token.colorBorderSecondary}` }}
        >
          <Checkbox
            checked={Boolean(subtask.done)}
            disabled={!onChange}
            onChange={(event) => toggle(subtask, event.target.checked)}
          >
            <Typography.Text
              delete={subtask.done}
              type={subtask.done ? 'secondary' : undefined}
              style={{ overflowWrap: 'anywhere' }}
            >
              {subtask.title}
            </Typography.Text>
          </Checkbox>
          <div style={{ paddingInlineStart: 24 }}>
            {subtask.description ? <Note>{subtask.description}</Note> : null}
            {subtask.assignee || subtask.dueDate ? (
              <Flex justify="space-between" align="center" gap={8} style={{ marginTop: 8 }}>
                {subtask.assignee ? (
                  <Flex align="center" gap={8}>
                    <PersonAvatar person={subtask.assignee} size={20} />
                    <Typography.Text>{subtask.assignee.name}</Typography.Text>
                  </Flex>
                ) : (
                  <span />
                )}
                {subtask.dueDate ? (
                  <Typography.Text type="secondary">
                    {format.date(localDate(subtask.dueDate))}
                  </Typography.Text>
                ) : null}
              </Flex>
            ) : null}
          </div>
        </div>
      ))}
      {onChange ? (
        <QuickInput
          placeholder={t('tasks.addSubtask')}
          button={t('common.add')}
          onSubmit={(title) => onChange({ subtasks: [...subtasks, { id: newId(), title }] })}
        />
      ) : null}
    </Flex>
  );
}

function Note({ children }: { children: ReactNode }) {
  const { token } = theme.useToken();
  return (
    <div
      style={{
        marginTop: 8,
        padding: 12,
        borderRadius: token.borderRadius,
        background: token.colorFillQuaternary,
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
      }}
    >
      {children}
    </div>
  );
}

function Messages({
  items,
}: {
  items: { id: Id; author?: TaskPerson; text: string; createdAt: string }[];
}) {
  const t = useT();
  const format = useFormatters();
  if (!items.length) {
    return <Typography.Text type="secondary">{t('tasks.nothing')}</Typography.Text>;
  }
  return (
    <Flex vertical gap={16}>
      {items.map((item) => (
        <Flex key={item.id} gap={10}>
          {item.author ? <PersonAvatar person={item.author} /> : null}
          <div style={{ minWidth: 0 }}>
            {item.author ? (
              <Typography.Text strong style={{ marginInlineEnd: 8 }}>
                {item.author.name}
              </Typography.Text>
            ) : null}
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {format.datetime(item.createdAt)}
            </Typography.Text>
            <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.text}</div>
          </div>
        </Flex>
      ))}
    </Flex>
  );
}

function AssigneesRow({
  task,
  people,
  onChange,
}: {
  task: TaskItem;
  people?: TaskPerson[];
  onChange?: (patch: TaskPatch) => void;
}) {
  const t = useT();
  const assignees = task.assignees ?? [];
  const isAssigned = (person: TaskPerson) => assignees.some((item) => sameId(item.id, person.id));
  return (
    <Flex align="center" gap={12} wrap>
      {assignees.map((person) => (
        <Flex key={person.id} align="center" gap={6}>
          <PersonAvatar person={person} size={20} />
          <Typography.Text>{person.name}</Typography.Text>
        </Flex>
      ))}
      {onChange && people?.length ? (
        <Dropdown
          trigger={['click']}
          menu={{
            multiple: true,
            selectable: true,
            selectedKeys: assignees.map((person) => String(person.id)),
            items: people.map((person) => ({ key: String(person.id), label: person.name })),
            onClick: ({ key }) => {
              const person = people.find((item) => String(item.id) === key);
              if (!person) return;
              onChange({
                assignees: isAssigned(person)
                  ? assignees.filter((item) => !sameId(item.id, person.id))
                  : [...assignees, person],
              });
            },
          }}
        >
          <Button size="small" icon={<UserAddOutlined />}>
            {t('tasks.assign')}
          </Button>
        </Dropdown>
      ) : null}
    </Flex>
  );
}

function Attachments({
  task,
  onChange,
  onUpload,
}: {
  task: TaskItem;
  onChange?: (patch: TaskPatch) => void;
  onUpload?: TaskDetailsProps['onUpload'];
}) {
  const t = useT();
  const { token } = theme.useToken();
  const { message } = App.useApp();
  const [uploading, setUploading] = useState(false);
  const files = task.attachments ?? [];
  const canAdd = Boolean(onChange && onUpload);
  if (!files.length && !canAdd) return null;
  const links = files.filter((file) => safeFileUrl(file.url));

  const downloadAll = () => {
    for (const file of links) {
      const link = document.createElement('a');
      link.href = safeFileUrl(file.url)!;
      link.download = file.name;
      link.target = '_blank';
      link.rel = 'noreferrer';
      link.click();
    }
  };
  const upload = async (file: File) => {
    setUploading(true);
    try {
      const saved = await onUpload!(file);
      onChange!({ attachments: [...files, { id: newId(), ...saved }] });
    } catch (error) {
      message.error((error instanceof Error && error.message) || t('states.errorTitle'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <Flex justify="space-between" align="center" style={{ minHeight: 32, marginBottom: 8 }}>
        <Typography.Text type="secondary">
          <PaperClipOutlined style={{ marginInlineEnd: 8 }} />
          {t('tasks.attachments')}
        </Typography.Text>
        {links.length > 1 ? (
          <Button type="link" size="small" icon={<DownloadOutlined />} onClick={downloadAll}>
            {t('tasks.downloadAll')}
          </Button>
        ) : null}
      </Flex>
      <Flex gap={8} wrap>
        {files.map((file) => (
          <Attachment key={file.id} file={file} />
        ))}
        {canAdd ? (
          <Upload
            showUploadList={false}
            disabled={uploading}
            beforeUpload={(file) => {
              void upload(file);
              return false;
            }}
          >
            <Button
              aria-label={t('tasks.addAttachment')}
              title={t('tasks.addAttachment')}
              icon={uploading ? <LoadingOutlined /> : <PlusOutlined />}
              style={{ width: 44, height: 62, borderColor: token.colorBorderSecondary }}
            />
          </Upload>
        ) : null}
      </Flex>
    </div>
  );
}

function Content({
  task,
  columns,
  onChange: onTaskChange,
  onUpload,
  people,
  currentUser,
}: Omit<TaskDetailsProps, 'task' | 'open' | 'onClose' | 'onDelete' | 'extra'> & {
  task: TaskItem;
}) {
  const t = useT();
  const resolve = useResolveText();
  const format = useFormatters();
  const onChange = onTaskChange
    ? (patch: TaskPatch) => void onTaskChange(task.id, patch)
    : undefined;
  const progress = taskProgress(task);
  const column = columns.find((item) => item.key === task.status) ?? columns[0];
  const comments = task.comments ?? [];

  return (
    <Flex vertical gap={16}>
      <Typography.Title
        level={3}
        style={{ margin: 0, insetInlineStart: 0 }}
        editable={
          onChange
            ? {
                tooltip: t('common.edit'),
                onChange: (title) => {
                  if (title.trim() && title !== task.title) onChange({ title: title.trim() });
                },
              }
            : false
        }
      >
        {task.title}
      </Typography.Title>

      <div>
        {task.priority !== undefined || onChange ? (
          <Row icon={<CheckCircleOutlined />} label={t('tasks.priority')}>
            {onChange ? (
              <Select
                variant="borderless"
                size="small"
                aria-label={t('tasks.priority')}
                value={task.priority}
                placeholder="—"
                popupMatchSelectWidth={false}
                options={Array.from({ length: 10 }, (_, index) => ({
                  value: 10 - index,
                  label: <PriorityBadge priority={10 - index} />,
                }))}
                onChange={(priority) => onChange({ priority })}
                style={{ marginInlineStart: -7, minWidth: 64 }}
              />
            ) : (
              <PriorityBadge priority={task.priority!} />
            )}
          </Row>
        ) : null}
        <Row icon={<SyncOutlined />} label={t('tasks.status')}>
          {onChange ? (
            <Select
              variant="borderless"
              size="small"
              aria-label={t('tasks.status')}
              value={column?.key}
              popupMatchSelectWidth={false}
              options={columns.map((item) => ({ value: item.key, label: resolve(item.title) }))}
              // Sans position : la tâche arrive à la fin de sa nouvelle colonne.
              onChange={(status) => onChange({ status, order: Date.now() })}
              style={{ marginInlineStart: -7, minWidth: 120 }}
            />
          ) : (
            resolve(column?.title)
          )}
        </Row>
        {task.category ? (
          <Row icon={<TagOutlined />} label={t('tasks.category')}>
            <CategoryTag category={task.category} />
          </Row>
        ) : null}
        {task.createdAt ? (
          <Row icon={<CalendarOutlined />} label={t('tasks.createdAt')}>
            {format.datetime(task.createdAt)}
          </Row>
        ) : null}
        {task.dueDate || onChange ? (
          <Row icon={<CalendarOutlined />} label={t('tasks.dueDate')}>
            {onChange ? (
              <DatePicker
                variant="borderless"
                size="small"
                aria-label={t('tasks.dueDate')}
                value={task.dueDate ? dayjs(task.dueDate) : null}
                format={(value) => format.date(value.toDate())}
                onChange={(value) =>
                  // null et non undefined : l'API doit recevoir l'effacement.
                  onChange({
                    dueDate: (value ? value.format('YYYY-MM-DD') : null) as string | undefined,
                  })
                }
                style={{ marginInlineStart: -7 }}
              />
            ) : (
              <DueDate task={task} done={column?.done} />
            )}
          </Row>
        ) : null}
        {progress !== undefined ? (
          <Row icon={<PieChartOutlined />} label={t('tasks.progress')}>
            <Progress
              percent={progress}
              size="small"
              aria-label={t('tasks.progress')}
              style={{ maxWidth: 220, margin: 0 }}
            />
          </Row>
        ) : null}
        {task.assignees?.length || (onChange && people?.length) ? (
          <Row icon={<TeamOutlined />} label={t('tasks.assignees')}>
            <AssigneesRow task={task} people={people} onChange={onChange} />
          </Row>
        ) : null}
      </div>

      {task.description || onChange ? (
        <Note>
          <Typography.Paragraph
            style={{ margin: 0, insetInlineStart: 0 }}
            type={task.description ? undefined : 'secondary'}
            editable={
              onChange
                ? {
                    tooltip: t('common.edit'),
                    text: task.description ?? '',
                    onChange: (description) => {
                      if (description !== (task.description ?? '')) onChange({ description });
                    },
                  }
                : false
            }
          >
            {task.description || t('tasks.description')}
          </Typography.Paragraph>
        </Note>
      ) : null}

      <Attachments task={task} onChange={onChange} onUpload={onUpload} />

      <Tabs
        items={[
          {
            key: 'subtasks',
            label: <CountLabel label={t('tasks.subtasks')} count={task.subtasks?.length ?? 0} />,
            children: <Subtasks task={task} onChange={onChange} />,
          },
          {
            key: 'comments',
            label: <CountLabel label={t('tasks.comments')} count={comments.length} />,
            children: (
              <Flex vertical gap={16}>
                <Messages items={comments} />
                {onChange && currentUser ? (
                  <QuickInput
                    placeholder={t('tasks.addComment')}
                    button={t('tasks.send')}
                    onSubmit={(text) =>
                      onChange({
                        comments: [
                          ...comments,
                          {
                            id: newId(),
                            author: currentUser,
                            text,
                            createdAt: new Date().toISOString(),
                          },
                        ],
                      })
                    }
                  />
                ) : null}
              </Flex>
            ),
          },
          {
            key: 'activities',
            label: t('tasks.activities'),
            children: <Messages items={task.activities ?? []} />,
          },
        ]}
      />
    </Flex>
  );
}

/** Fiche d'une tâche dans un panneau latéral (plein écran sur téléphone). */
export function TaskDetails({
  task,
  open,
  onClose,
  onDelete,
  extra,
  ...content
}: TaskDetailsProps) {
  const t = useT();
  const { modal } = App.useApp();
  const { token } = theme.useToken();
  const isPhone = Grid.useBreakpoint().sm === false;

  return (
    <Drawer
      open={open && task !== undefined}
      onClose={onClose}
      size={isPhone ? '100%' : 500}
      closable={false}
      aria-label={task?.title}
      styles={{
        wrapper: isPhone
          ? {}
          : { margin: 12, borderRadius: token.borderRadiusLG * 1.5, overflow: 'hidden' },
      }}
      title={
        <Flex justify="space-between" align="center">
          <Button
            type="text"
            icon={<CloseOutlined />}
            aria-label={t('common.close')}
            onClick={onClose}
          />
          <Flex gap={4}>
            {extra}
            {onDelete && task ? (
              <Button
                type="text"
                danger
                icon={<DeleteOutlined />}
                aria-label={t('common.delete')}
                title={t('common.delete')}
                onClick={() =>
                  modal.confirm({
                    title: t('tasks.deleteConfirm'),
                    content: task.title,
                    okText: t('common.delete'),
                    cancelText: t('common.cancel'),
                    okButtonProps: { danger: true },
                    onOk: async () => {
                      await onDelete(task.id);
                      onClose();
                    },
                  })
                }
              />
            ) : null}
          </Flex>
        </Flex>
      }
    >
      {task ? <Content key={task.id} task={task} {...content} /> : null}
    </Drawer>
  );
}
