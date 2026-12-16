import { LogoutOutlined, SettingOutlined, UserOutlined } from '@ant-design/icons';
import { Avatar, Button, Dropdown, Grid, Space, Typography, type MenuProps } from 'antd';
import { useBncConfig } from '../app/BncProvider';
import { useAuth } from '../core/auth/AuthContext';
import { useT } from '../i18n/I18nProvider';
import { useRouterAdapter } from '../router/RouterContext';

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function UserMenu() {
  const { enabled, identity, logout } = useAuth();
  const { pages } = useBncConfig();
  const navigate = useRouterAdapter().useNavigate();
  const t = useT();
  const screens = Grid.useBreakpoint();

  const items: MenuProps['items'] = [
    ...(pages?.profile !== false && enabled
      ? [{ key: '/profile', icon: <UserOutlined />, label: t('layout.profile') }]
      : []),
    ...(pages?.settings !== false
      ? [{ key: '/settings', icon: <SettingOutlined />, label: t('layout.settings') }]
      : []),
    ...(enabled
      ? [
          { type: 'divider' as const },
          { key: 'logout', icon: <LogoutOutlined />, label: t('layout.logout'), danger: true },
        ]
      : []),
  ];

  const onClick: MenuProps['onClick'] = ({ key }) => {
    if (key === 'logout') {
      void logout().then(() => navigate('/login', { replace: true }));
    } else {
      navigate(key);
    }
  };

  if (!items.length) return null;

  // Sans authentification : un simple accès aux paramètres.
  if (!enabled) {
    return (
      <Button
        type="text"
        icon={<SettingOutlined />}
        aria-label={t('layout.settings')}
        onClick={() => navigate('/settings')}
      />
    );
  }

  const name = identity?.name ?? '';
  return (
    <Dropdown menu={{ items, onClick }} trigger={['click']} placement="bottomRight">
      <Button
        type="text"
        style={{ height: 'auto', paddingBlock: 4 }}
        aria-label={name || t('layout.profile')}
      >
        <Space>
          <Avatar src={identity?.avatar} size="small" icon={!name ? <UserOutlined /> : undefined}>
            {name ? initials(name) : null}
          </Avatar>
          {screens.md && name && <Typography.Text>{name}</Typography.Text>}
        </Space>
      </Button>
    </Dropdown>
  );
}
