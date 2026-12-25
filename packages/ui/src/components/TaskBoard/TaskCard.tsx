import { Card, Divider, Flex, Typography, theme } from 'antd';
import { taskProgress, type TaskItem } from '@bncui/core';
import { CategoryTag, PeopleAvatars, PriorityBadge, ProgressRing } from './shared';

export interface TaskCardProps {
  task: TaskItem;
  onOpen?: (task: TaskItem) => void;
}

/** Carte d'une tâche : priorité, étiquette, titre, image, responsables et avancement. */
export function TaskCard({ task, onOpen }: TaskCardProps) {
  const { token } = theme.useToken();
  const progress = taskProgress(task);
  const hasFooter = Boolean(task.assignees?.length) || progress !== undefined;
  return (
    <Card
      size="small"
      hoverable={Boolean(onOpen)}
      onClick={onOpen ? () => onOpen(task) : undefined}
      styles={{ body: { padding: 12 } }}
      style={{ cursor: onOpen ? 'pointer' : undefined }}
    >
      {task.priority !== undefined || task.category ? (
        <Flex gap={6} align="center" style={{ marginBottom: 8 }}>
          {task.priority !== undefined ? <PriorityBadge priority={task.priority} /> : null}
          {task.category ? <CategoryTag category={task.category} /> : null}
        </Flex>
      ) : null}
      {onOpen ? (
        // Un vrai bouton : la fiche s'ouvre aussi au clavier. Le clic remonte à la carte.
        <button
          type="button"
          style={{
            all: 'unset',
            cursor: 'pointer',
            fontWeight: 500,
            fontSize: token.fontSize,
            color: token.colorText,
            outline: 'revert',
            overflowWrap: 'anywhere',
          }}
        >
          {task.title}
        </button>
      ) : (
        <Typography.Text strong>{task.title}</Typography.Text>
      )}
      {task.description ? (
        <Typography.Text
          type="secondary"
          ellipsis
          style={{ display: 'block', fontSize: 12, marginTop: 2 }}
        >
          {task.description}
        </Typography.Text>
      ) : null}
      {task.cover ? (
        <img
          src={task.cover}
          alt=""
          loading="lazy"
          draggable={false}
          style={{
            display: 'block',
            width: '100%',
            height: 110,
            objectFit: 'cover',
            borderRadius: token.borderRadiusSM,
            marginTop: 10,
          }}
        />
      ) : null}
      {hasFooter ? (
        <>
          <Divider style={{ margin: '10px 0' }} />
          <Flex justify="space-between" align="center" style={{ minHeight: 24 }}>
            <PeopleAvatars people={task.assignees} />
            {progress !== undefined ? <ProgressRing percent={progress} /> : null}
          </Flex>
        </>
      ) : null}
    </Card>
  );
}
