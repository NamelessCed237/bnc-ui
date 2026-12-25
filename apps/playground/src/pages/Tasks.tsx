import { PlusCircleOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { DashboardLayout, ResourceTaskBoard, useCan, useList } from '@bncui/ui';
import { useState } from 'react';
import { people, taskColumns } from '../tasks';

/** Dashboard de tâches : layout flottant et tableau branché sur la resource `tasks`. */
export function Tasks() {
  const [adding, setAdding] = useState<string | null>(null);
  const canCreate = useCan('tasks', 'create');
  const { data } = useList({ resource: 'tasks' });

  return (
    <DashboardLayout
      variant="floating"
      siderAction={
        canCreate
          ? {
              label: 'app.tasks.create',
              icon: <PlusCircleOutlined />,
              onClick: () => setAdding('todo'),
            }
          : undefined
      }
      siderFooter={[
        { label: 'app.tasks.help', icon: <QuestionCircleOutlined />, path: '/showcase' },
      ]}
      menuBadges={{ '/tasks': data?.total }}
    >
      <ResourceTaskBoard
        resource="tasks"
        columns={taskColumns}
        people={people}
        adding={adding}
        onAddingChange={setAdding}
      />
    </DashboardLayout>
  );
}
