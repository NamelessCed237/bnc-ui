import { MenuFoldOutlined, MenuOutlined, MenuUnfoldOutlined } from '@ant-design/icons';
import {
  Breadcrumb,
  Button,
  Drawer,
  Flex,
  Grid,
  Layout,
  Menu,
  Typography,
  theme,
  type MenuProps,
} from 'antd';
import { useState, type ReactNode } from 'react';
import { useBncConfig } from '../app/BncProvider';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { useLocale, useT } from '../i18n/I18nProvider';
import { useRouterAdapter } from '../router/RouterContext';
import { useBreadcrumbs } from './PageMeta';
import { findOpenKey, findSelectedKey, useMenuItems } from './useMenuItems';
import { UserMenu } from './UserMenu';

const COLLAPSED_KEY = 'bnc-sider-collapsed';
const HEADER_HEIGHT = 64;

function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
}

function Brand({ collapsed }: { collapsed: boolean }) {
  const { app } = useBncConfig();
  const { Link } = useRouterAdapter();
  return (
    <Link to="/" style={{ display: 'block' }}>
      <Flex
        align="center"
        gap={10}
        style={{
          height: HEADER_HEIGHT,
          paddingInline: collapsed ? 0 : 20,
          justifyContent: collapsed ? 'center' : 'flex-start',
        }}
      >
        {app.logo && <img src={app.logo} alt="" width={28} height={28} />}
        {!collapsed && (
          <Typography.Text strong style={{ fontSize: 16 }} ellipsis>
            {app.name}
          </Typography.Text>
        )}
      </Flex>
    </Link>
  );
}

type Items = NonNullable<MenuProps['items']>;

/** Barre repliée : les titres de groupe deviennent des séparateurs (ils seraient tronqués). */
function withoutGroupTitles(items: Items): Items {
  return items.flatMap((item, index) =>
    item && 'type' in item && item.type === 'group'
      ? [
          ...(index > 0 ? [{ type: 'divider' as const, key: `${item.key}-divider` }] : []),
          ...(item.children ?? []),
        ]
      : [item],
  );
}

function SideMenu({
  onNavigate,
  collapsed = false,
}: {
  onNavigate?: () => void;
  collapsed?: boolean;
}) {
  const { items, entries } = useMenuItems();
  const router = useRouterAdapter();
  const { pathname } = router.useLocation();
  const navigate = router.useNavigate();
  const selected = findSelectedKey(entries, pathname);
  const requiredOpenKey = findOpenKey(entries, selected);

  // Sous-menus ouverts : choix de l'utilisateur, plus celui de la page courante à chaque navigation.
  const [openKeys, setOpenKeys] = useState<string[]>(requiredOpenKey ? [requiredOpenKey] : []);
  const [lastRequired, setLastRequired] = useState(requiredOpenKey);
  if (requiredOpenKey !== lastRequired) {
    setLastRequired(requiredOpenKey);
    if (requiredOpenKey && !openKeys.includes(requiredOpenKey)) {
      setOpenKeys([...openKeys, requiredOpenKey]);
    }
  }

  // Repliée, antd affiche les sous-menus en popup et gère lui-même leur ouverture.
  if (collapsed) {
    return (
      <Menu
        key="collapsed"
        mode="inline"
        inlineCollapsed
        items={withoutGroupTitles(items)}
        selectedKeys={selected ? [selected] : []}
        style={{ borderInlineEnd: 'none' }}
        onClick={({ key }) => navigate(key)}
      />
    );
  }

  return (
    <Menu
      key="expanded"
      mode="inline"
      items={items}
      selectedKeys={selected ? [selected] : []}
      openKeys={openKeys}
      onOpenChange={setOpenKeys}
      style={{ borderInlineEnd: 'none' }}
      onClick={({ key }) => {
        navigate(key);
        onNavigate?.();
      }}
    />
  );
}

function AppBreadcrumb() {
  const crumbs = useBreadcrumbs();
  const { Link } = useRouterAdapter();
  if (crumbs.length < 2) return null;
  return (
    <Breadcrumb
      items={crumbs.map((crumb, index) => ({
        key: `${index}-${crumb.label}`,
        title:
          crumb.path && index < crumbs.length - 1 ? (
            <Link to={crumb.path}>{crumb.label}</Link>
          ) : (
            crumb.label
          ),
      }))}
    />
  );
}

/** Layout du dashboard : sidebar repliable (drawer sur mobile), header et breadcrumb. */
export function DashboardLayout({ children }: { children: ReactNode }) {
  const { layout } = useBncConfig();
  const { token } = theme.useToken();
  const { direction } = useLocale();
  const t = useT();
  const screens = Grid.useBreakpoint();
  const isDesktop = screens.lg !== false;
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const siderWidth = layout?.siderWidth ?? 232;

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      try {
        window.localStorage.setItem(COLLAPSED_KEY, value ? '0' : '1');
      } catch {
        // localStorage indisponible
      }
      return !value;
    });
  };

  const CollapseIcon = collapsed === (direction === 'ltr') ? MenuUnfoldOutlined : MenuFoldOutlined;

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {isDesktop && (
        <Layout.Sider
          width={siderWidth}
          collapsed={collapsed}
          collapsedWidth={72}
          trigger={null}
          theme="light"
          style={{
            position: 'sticky',
            top: 0,
            height: '100vh',
            overflow: 'auto',
            borderInlineEnd: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          <Brand collapsed={collapsed} />
          <SideMenu collapsed={collapsed} />
        </Layout.Sider>
      )}
      {!isDesktop && (
        <Drawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          placement={direction === 'rtl' ? 'right' : 'left'}
          size={siderWidth + 32}
          closable={false}
          styles={{ body: { padding: 0 } }}
        >
          <Brand collapsed={false} />
          <SideMenu onNavigate={() => setDrawerOpen(false)} />
        </Drawer>
      )}

      <Layout>
        <Layout.Header
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            height: HEADER_HEIGHT,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            paddingInline: isDesktop ? 16 : 8,
            background: token.colorBgContainer,
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          {isDesktop ? (
            <Button
              type="text"
              icon={<CollapseIcon />}
              aria-label={collapsed ? t('layout.expandMenu') : t('layout.collapseMenu')}
              onClick={toggleCollapsed}
            />
          ) : (
            <Button
              type="text"
              icon={<MenuOutlined />}
              aria-label={t('layout.openMenu')}
              onClick={() => setDrawerOpen(true)}
            />
          )}
          <div style={{ flex: 1, minWidth: 0 }}>{isDesktop && <AppBreadcrumb />}</div>
          {layout?.headerExtra}
          <ThemeSwitcher size={isDesktop ? 'middle' : 'small'} />
          {screens.sm !== false && <LanguageSwitcher />}
          <UserMenu />
        </Layout.Header>

        <Layout.Content style={{ padding: isDesktop ? 24 : 16 }}>
          {!isDesktop && (
            <div style={{ marginBottom: 12 }}>
              <AppBreadcrumb />
            </div>
          )}
          {children}
        </Layout.Content>
      </Layout>
    </Layout>
  );
}
