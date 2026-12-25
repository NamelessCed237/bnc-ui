import { Calendar, Empty, Flex, Grid, Progress, Table, Typography, type TableProps } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { taskProgress, useResolveText, useT, type TaskColumn, type TaskItem } from '@bncui/core';
import { Attachment } from './Attachment';
import { TaskCard } from './TaskCard';
import { CategoryTag, DueDate, PeopleAvatars, PriorityBadge } from './shared';

interface ViewProps {
  tasks: TaskItem[];
  columns: TaskColumn[];
  loading?: boolean;
  onOpen: (task: TaskItem) => void;
}

const statusOf = (task: TaskItem, columns: TaskColumn[]) =>
  columns.find((column) => column.key === task.status) ?? columns[0];

export function ListView({ tasks, columns, loading, onOpen }: ViewProps) {
  const t = useT();
  const resolve = useResolveText();
  const isWide = Grid.useBreakpoint().md !== false;

  if (!isWide && !loading) {
    if (!tasks.length) return <Empty description={t('tasks.empty')} />;
    return (
      <Flex vertical gap={8}>
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} onOpen={onOpen} />
        ))}
      </Flex>
    );
  }

  const tableColumns: TableProps<TaskItem>['columns'] = [
    {
      title: t('tasks.task'),
      key: 'title',
      sorter: (a, b) => a.title.localeCompare(b.title),
      render: (_, task) => (
        <Typography.Link onClick={() => onOpen(task)}>{task.title}</Typography.Link>
      ),
    },
    {
      title: t('tasks.status'),
      key: 'status',
      filters: columns.map((column) => ({ text: resolve(column.title), value: column.key })),
      onFilter: (value, task) => statusOf(task, columns)?.key === value,
      render: (_, task) => resolve(statusOf(task, columns)?.title),
    },
    {
      title: t('tasks.category'),
      key: 'category',
      render: (_, task) => (task.category ? <CategoryTag category={task.category} /> : null),
    },
    {
      title: t('tasks.priority'),
      key: 'priority',
      sorter: (a, b) => (a.priority ?? 0) - (b.priority ?? 0),
      render: (_, task) =>
        task.priority !== undefined ? <PriorityBadge priority={task.priority} /> : null,
    },
    {
      title: t('tasks.assignees'),
      key: 'assignees',
      render: (_, task) => <PeopleAvatars people={task.assignees} />,
    },
    {
      title: t('tasks.dueDate'),
      key: 'dueDate',
      sorter: (a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'),
      render: (_, task) => <DueDate task={task} done={statusOf(task, columns)?.done} />,
    },
    {
      title: t('tasks.progress'),
      key: 'progress',
      width: 140,
      render: (_, task) => {
        const progress = taskProgress(task);
        return progress === undefined ? null : <Progress percent={progress} size="small" />;
      },
    },
  ];
  return (
    <Table
      rowKey="id"
      size="middle"
      loading={loading}
      dataSource={tasks}
      columns={tableColumns}
      scroll={{ x: 'max-content' }}
      pagination={{ pageSize: 20, hideOnSinglePage: true }}
      locale={{ emptyText: <Empty description={t('tasks.empty')} /> }}
    />
  );
}

export function CalendarView({ tasks, onOpen }: ViewProps) {
  const t = useT();
  const isWide = Grid.useBreakpoint().md !== false;
  const [day, setDay] = useState(() => dayjs());
  const byDay = new Map<string, TaskItem[]>();
  for (const task of tasks) {
    if (!task.dueDate) continue;
    const key = dayjs(task.dueDate).format('YYYY-MM-DD');
    byDay.set(key, [...(byDay.get(key) ?? []), task]);
  }
  const due = byDay.get(day.format('YYYY-MM-DD')) ?? [];

  return (
    <>
      <Calendar
        fullscreen={isWide}
        value={day}
        onChange={setDay}
        cellRender={(date, info) => {
          if (info.type !== 'date') return null;
          const items = byDay.get(date.format('YYYY-MM-DD'));
          if (!items) return null;
          // Trop étroit pour des titres : un point, et les tâches du jour choisi en dessous.
          if (!isWide) return <span style={{ display: 'block', lineHeight: '4px' }}>•</span>;
          return (
            <Flex vertical gap={2}>
              {items.map((task) => (
                <Typography.Link
                  key={task.id}
                  ellipsis
                  title={task.title}
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpen(task);
                  }}
                  style={{ fontSize: 12 }}
                >
                  {task.title}
                </Typography.Link>
              ))}
            </Flex>
          );
        }}
      />
      {!isWide ? (
        <Flex vertical gap={8} style={{ marginTop: 12 }}>
          {due.length ? (
            due.map((task) => <TaskCard key={task.id} task={task} onOpen={onOpen} />)
          ) : (
            <Typography.Text type="secondary">{t('tasks.noDueTasks')}</Typography.Text>
          )}
        </Flex>
      ) : null}
    </>
  );
}

export function FilesView({ tasks, onOpen }: Pick<ViewProps, 'tasks' | 'onOpen'>) {
  const t = useT();
  const withFiles = tasks.filter((task) => task.attachments?.length);
  if (!withFiles.length) return <Empty description={t('tasks.noFiles')} />;
  return (
    <Flex vertical gap={20}>
      {withFiles.map((task) => (
        <div key={task.id}>
          <Typography.Link onClick={() => onOpen(task)}>{task.title}</Typography.Link>
          <Flex gap={8} wrap style={{ marginTop: 8 }}>
            {task.attachments!.map((file) => (
              <Attachment key={file.id} file={file} />
            ))}
          </Flex>
        </div>
      ))}
    </Flex>
  );
}
