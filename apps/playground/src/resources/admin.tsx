import { TeamOutlined } from '@ant-design/icons';
import { defineResource } from '@bnc/ui';

// Réservé aux administrateurs : absent du menu pour les autres, page 403 si l'URL est saisie.
export const users = defineResource({
  name: 'users',
  icon: <TeamOutlined />,
  menu: { order: 90, group: 'admin' },
  access: {
    list: ['admin'],
    show: ['admin'],
    create: ['admin'],
    edit: ['admin'],
    delete: ['admin'],
  },
});
