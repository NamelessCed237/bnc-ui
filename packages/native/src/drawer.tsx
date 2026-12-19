import { useAuth, useOptionalBncConfig, useResourceMenu, useT } from '@bncui/core';
import { Redirect, usePathname, useRouter } from 'expo-router';
import { Drawer, type DrawerContentComponentProps } from 'expo-router/drawer';
import { Children, type ComponentProps, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Drawer as PaperDrawer, Text, useTheme } from 'react-native-paper';
import { iconName } from './icons';
import { Splash } from './Splash';

/**
 * Contenu du tiroir : utilisateur, accueil, resources permises groupées (`menu.group`),
 * paramètres et déconnexion.
 */
export function BncDrawerContent({ navigation }: DrawerContentComponentProps) {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const appName = useOptionalBncConfig()?.app.name;
  const { identity, enabled, logout } = useAuth();
  const groups = useResourceMenu();

  const go = (path: string) => {
    navigation.closeDrawer();
    router.navigate(path as never);
  };
  const active = (path: string) =>
    path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`);

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.surface }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }}
    >
      <View style={styles.header}>
        {identity?.name ? (
          <Avatar.Text size={40} label={initials(identity.name)} />
        ) : (
          <Avatar.Icon size={40} icon="apps" />
        )}
        <View style={styles.identity}>
          <Text variant="titleMedium" numberOfLines={1}>
            {identity?.name ?? appName}
          </Text>
          {identity?.email ? (
            <Text
              variant="bodySmall"
              numberOfLines={1}
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              {identity.email}
            </Text>
          ) : null}
        </View>
      </View>
      <PaperDrawer.Section showDivider>
        <PaperDrawer.Item
          label={t('layout.home')}
          icon="home"
          active={active('/')}
          onPress={() => go('/')}
        />
      </PaperDrawer.Section>
      {groups.map((group) => (
        <PaperDrawer.Section key={group.key ?? '_'} title={group.label} showDivider>
          {group.items.map((item) => (
            <PaperDrawer.Item
              key={item.name}
              label={item.label}
              icon={iconName(item.icon)}
              active={active(`/${item.name}`)}
              onPress={() => go(`/${item.name}`)}
            />
          ))}
        </PaperDrawer.Section>
      ))}
      <PaperDrawer.Section showDivider={false}>
        <PaperDrawer.Item
          label={t('layout.settings')}
          icon="cog"
          active={active('/settings')}
          onPress={() => go('/settings')}
        />
        {enabled ? (
          <PaperDrawer.Item
            label={t('layout.logout')}
            icon="logout"
            onPress={() => {
              navigation.closeDrawer();
              void logout().then(() => router.replace('/login' as never));
            }}
          />
        ) : null}
      </PaperDrawer.Section>
    </ScrollView>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export interface BncDrawerLayoutProps {
  /** Options ajoutées à celles de tous les écrans (en-tête, tiroir). */
  screenOptions?: ComponentProps<typeof Drawer>['screenOptions'];
  /** <Drawer.Screen> supplémentaires (écrans écrits à la main). */
  children?: ReactNode;
  /** Page de connexion, pour un utilisateur non connecté. Défaut : '/login'. */
  loginPath?: string;
}

/**
 * Layout des écrans connectés (fichier `app/(app)/_layout.tsx`) : redirige vers la connexion,
 * puis affiche un tiroir de navigation construit depuis les resources.
 * Écrans attendus : `index` (accueil), `settings`, et pour les resources `[resource]/index` (liste),
 * `[resource]/create`, `[resource]/[id]/index` (fiche), `[resource]/[id]/edit`.
 */
export function BncDrawerLayout({
  screenOptions,
  children,
  loginPath = '/login',
}: BncDrawerLayoutProps) {
  const t = useT();
  const theme = useTheme();
  const { enabled, status } = useAuth();
  if (enabled && status === 'loading') return <Splash />;
  if (enabled && status !== 'authenticated') return <Redirect href={loginPath as never} />;

  return (
    <Drawer
      backBehavior="history"
      drawerContent={(props) => <BncDrawerContent {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.onSurface,
        headerShadowVisible: false,
        drawerStyle: { backgroundColor: theme.colors.surface },
        sceneStyle: { backgroundColor: theme.colors.background },
        ...(typeof screenOptions === 'object' ? screenOptions : {}),
      }}
    >
      {[
        <Drawer.Screen key="index" name="index" options={{ title: t('layout.home') }} />,
        <Drawer.Screen key="settings" name="settings" options={{ title: t('settings.title') }} />,
        ...RESOURCE_SCREENS.map((name) => (
          <Drawer.Screen key={name} name={name} options={{ title: '' }} />
        )),
        // Sans écran ajouté, pas d'enfant vide : Expo Router signale tout enfant qui n'est pas un Screen.
        ...Children.toArray(children),
      ]}
    </Drawer>
  );
}

const RESOURCE_SCREENS = [
  '[resource]/index',
  '[resource]/create',
  '[resource]/[id]/index',
  '[resource]/[id]/edit',
];

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  identity: { flex: 1 },
});
