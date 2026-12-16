import { TeamOutlined } from '@ant-design/icons';
import { defineResource } from '@bnc/ui';

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'editor' | 'viewer';
  active: boolean;
  createdAt: string;
}

// Réservé aux administrateurs : absent du menu pour les autres, page 403 si l'URL est saisie.
export const users = defineResource<User>({
  name: 'users',
  icon: <TeamOutlined />,
  menu: { order: 90, group: 'admin' },
  fields: {
    name: { type: 'text', required: true, searchable: true, sortable: true },
    email: { type: 'email', required: true, searchable: true },
    role: {
      type: 'select',
      required: true,
      filterable: true,
      options: ['admin', 'editor', 'viewer'],
    },
    active: { type: 'boolean', filterable: true, defaultValue: true },
    createdAt: { type: 'date', sortable: true, editable: false },
  },
  create: {
    mode: 'modal',
    transform: (values) => ({ ...values, createdAt: new Date().toISOString().slice(0, 10) }),
  },
  edit: { mode: 'modal' },
  show: false,
  access: {
    list: ['admin'],
    create: ['admin'],
    edit: ['admin'],
    delete: ['admin'],
  },
});
