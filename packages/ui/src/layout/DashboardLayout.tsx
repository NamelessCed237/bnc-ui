import {
  CalendarOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  SettingOutlined,
} from '@ant-design/icons';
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
import dayjs from 'dayjs';
import { useState, type ReactNode } from 'react';
import { useBncConfig } from '../app/BncProvider';
import type { LayoutOptions, SiderEntry } from '../app/config';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { BncIcon } from '../icons';
import { useLocale, useResolveText, useRouterAdapter, useT } from '@bncui/core';
import { useBreadcrumbs } from './PageMeta';
import { findOpenKey, findSelectedKey, useMenuItems } from './useMenuItems';
import { UserMenu } from './UserMenu';

const COLLAPSED_KEY = 'bnc-sider-collapsed';
const HEADER_HEIGHT = 64;
/** Marge autour de la sidebar et du contenu en variante flottante. */
const FLOATING_GAP = 12;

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
  badges,
}: {
  onNavigate?: () => void;
  collapsed?: boolean;
  badges?: LayoutOptions['menuBadges'];
}) {
  const { items, entries } = useMenuItems(badges);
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

function SiderButton({
  entry,
  collapsed,
  onNavigate,
  type,
}: {
  entry: SiderEntry;
  collapsed: boolean;
  onNavigate?: () => void;
  type: 'default' | 'text';
}) {
  const resolve = useResolveText();
  const navigate = useRouterAdapter().useNavigate();
  const label = resolve(entry.label);
  return (
    <Button
      block
      type={type}
      size="large"
      icon={entry.icon ? <BncIcon icon={entry.icon} /> : undefined}
      aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined}
      onClick={() => {
        if (entry.path) navigate(entry.path);
        entry.onClick?.();
        onNavigate?.();
      }}
      style={{ justifyContent: collapsed ? 'center' : 'flex-start', fontSize: 14 }}
    >
      {collapsed && entry.icon ? null : label}
    </Button>
  );
}

/** Contenu de la sidebar : marque, action, menu, puis entrées du bas. */
function SiderContent({
  options,
  collapsed = false,
  onNavigate,
}: {
  options: LayoutOptions;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const { pages } = useBncConfig();
  const { token } = theme.useToken();
  const footer: SiderEntry[] = [
    ...(options.siderFooter ?? []),
    ...(options.variant === 'floating' && pages?.settings !== false
      ? [{ label: 'layout.settings', icon: <SettingOutlined />, path: '/settings' }]
      : []),
  ];
  return (
    <Flex vertical style={{ minHeight: '100%' }}>
      <Brand collapsed={collapsed} />
      {options.siderAction && (
        <div style={{ padding: '0 12px 12px' }}>
          <SiderButton
            type="default"
            entry={options.siderAction}
            collapsed={collapsed}
            onNavigate={onNavigate}
          />
        </div>
      )}
      <div style={{ flex: 1 }}>
        <SideMenu collapsed={collapsed} onNavigate={onNavigate} badges={options.menuBadges} />
      </div>
      {footer.length > 0 && (
        <div
          style={{
            margin: '12px 12px 0',
            paddingBlock: 12,
            borderTop: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          {footer.map((entry, index) => (
            <SiderButton
              key={index}
              type="text"
              entry={entry}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </Flex>
  );
}

function Today() {
  const { locale } = useLocale();
  const today = new Date();
  return (
    <Flex align="center" gap={8}>
      <CalendarOutlined />
      <time dateTime={dayjs(today).format('YYYY-MM-DD')}>
        {new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(
          today,
        )}
      </time>
    </Flex>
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

export interface DashboardLayoutProps extends LayoutOptions {
  children: ReactNode;
}

/**
 * Layout du dashboard : sidebar repliable (drawer sur mobile), header et breadcrumb.
 * Les props remplacent `config.layout`, pour une page qui a son propre habillage.
 */
export function DashboardLayout({ children, ...props }: DashboardLayoutProps) {
  const config = useBncConfig();
  const layout: LayoutOptions = { ...config.layout, ...props };
  const floating = layout.variant === 'floating';
  const { token } = theme.useToken();
  const { direction } = useLocale();
  const t = useT();
  const screens = Grid.useBreakpoint();
  const isDesktop = screens.lg !== false;
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const siderWidth = layout.siderWidth ?? 232;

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
            ...(floating
              ? {
                  top: FLOATING_GAP,
                  height: `calc(100vh - ${FLOATING_GAP * 2}px)`,
                  margin: FLOATING_GAP,
                  marginInlineEnd: 0,
                  borderRadius: token.borderRadiusLG * 1.5,
                  border: `1px solid ${token.colorBorderSecondary}`,
                }
              : { borderInlineEnd: `1px solid ${token.colorBorderSecondary}` }),
          }}
        >
          <SiderContent options={layout} collapsed={collapsed} />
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
          <SiderContent options={layout} onNavigate={() => setDrawerOpen(false)} />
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
            background: floating ? token.colorBgLayout : token.colorBgContainer,
            borderBottom: floating ? undefined : `1px solid ${token.colorBorderSecondary}`,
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
          <div style={{ flex: 1, minWidth: 0 }}>
            {isDesktop && (floating ? <Today /> : <AppBreadcrumb />)}
          </div>
          {layout.headerExtra}
          <ThemeSwitcher size={isDesktop ? 'middle' : 'small'} />
          {screens.sm !== false && <LanguageSwitcher />}
          <UserMenu />
        </Layout.Header>

        <Layout.Content
          style={{ padding: floating ? FLOATING_GAP : isDesktop ? 24 : 16, minWidth: 0 }}
        >
          {!isDesktop && !floating && (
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
