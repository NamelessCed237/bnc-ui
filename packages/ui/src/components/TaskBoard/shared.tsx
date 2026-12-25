import { UserOutlined } from '@ant-design/icons';
import { Avatar, Flex, Progress, Tag, Typography, theme } from 'antd';
import dayjs from 'dayjs';
import {
  priorityLevel,
  useFormatters,
  useT,
  type PriorityLevel,
  type TaskColumn,
  type TaskItem,
  type TaskPerson,
} from '@bncui/core';
import { BncIcon } from '../../icons';

// Couleurs fixes : le texte reste lisible dessus en clair comme en sombre.
const PRIORITY_COLORS: Record<PriorityLevel, { background: string; color: string }> = {
  high: { background: '#d4380d', color: '#fff' },
  medium: { background: '#faad14', color: '#1f1f1f' },
  low: { background: '#237804', color: '#fff' },
};

export function PriorityBadge({ priority }: { priority: number }) {
  const t = useT();
  const label = `${t('tasks.priority')} ${priority}`;
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      style={{
        ...PRIORITY_COLORS[priorityLevel(priority)],
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 20,
        height: 20,
        paddingInline: 4,
        borderRadius: 4,
        fontSize: 12,
        fontWeight: 600,
        flexShrink: 0,
      }}
    >
      {priority}
    </span>
  );
}

export function CategoryTag({ category }: { category: NonNullable<TaskItem['category']> }) {
  return (
    <Tag color={category.color} variant="filled" style={{ marginInlineEnd: 0 }}>
      {category.label}
    </Tag>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}

const AVATAR_COLORS = ['#1677ff', '#722ed1', '#c41d7f', '#08979c', '#d4380d', '#389e0d'];

export function PersonAvatar({ person, size = 24 }: { person: TaskPerson; size?: number }) {
  // Même personne, même couleur.
  const hash = [...String(person.id)].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return (
    <Avatar
      size={size}
      src={person.avatar}
      alt={person.name}
      icon={person.name ? undefined : <UserOutlined />}
      style={
        person.avatar
          ? undefined
          : { background: AVATAR_COLORS[hash % AVATAR_COLORS.length], fontSize: size * 0.42 }
      }
    >
      {initials(person.name)}
    </Avatar>
  );
}

const MAX_AVATARS = 3;

export function PeopleAvatars({ people }: { people: TaskPerson[] | undefined }) {
  const { token } = theme.useToken();
  if (!people?.length) return <span />;
  const hidden = people.slice(MAX_AVATARS);
  // Léger chevauchement, avec un liseré : les initiales restent lisibles.
  const ring = (index: number) => ({
    display: 'inline-flex',
    borderRadius: '50%',
    boxShadow: `0 0 0 2px ${token.colorBgContainer}`,
    marginInlineStart: index ? -3 : 0,
  });
  return (
    <Flex align="center">
      {people.slice(0, MAX_AVATARS).map((person, index) => (
        <span key={person.id} title={person.name} style={ring(index)}>
          <PersonAvatar person={person} />
        </span>
      ))}
      {hidden.length ? (
        <span title={hidden.map((person) => person.name).join(', ')} style={ring(1)}>
          <Avatar size={24} style={{ fontSize: 10 }}>
            +{hidden.length}
          </Avatar>
        </span>
      ) : null}
    </Flex>
  );
}

export function ProgressRing({ percent }: { percent: number }) {
  const t = useT();
  return (
    <Flex align="center" gap={6}>
      <Progress
        type="circle"
        percent={percent}
        size={16}
        strokeWidth={14}
        showInfo={false}
        aria-label={t('tasks.progress')}
      />
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {percent}%
      </Typography.Text>
    </Flex>
  );
}

export function ColumnIcon({ column }: { column: TaskColumn }) {
  if (!column.icon) return null;
  // Un emoji s'affiche tel quel ; les noms d'icônes sont en lettres latines.
  const isText = typeof column.icon === 'string' && !/^[a-z]/i.test(column.icon);
  return <span aria-hidden>{isText ? column.icon : <BncIcon icon={column.icon} />}</span>;
}

/** Date locale : « 2026-12-31 » reste le 31, quel que soit le fuseau. */
export const localDate = (value: string) => dayjs(value).toDate();

export function DueDate({ task, done }: { task: TaskItem; done?: boolean }) {
  const format = useFormatters();
  const t = useT();
  const { token } = theme.useToken();
  if (!task.dueDate) return null;
  const overdue = !done && dayjs(task.dueDate).isBefore(dayjs(), 'day');
  return (
    <span style={overdue ? { color: token.colorErrorText } : undefined}>
      {format.date(localDate(task.dueDate))}
      {overdue ? ` · ${t('tasks.overdue')}` : null}
    </span>
  );
}
