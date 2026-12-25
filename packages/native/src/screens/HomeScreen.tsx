import { useAuth, useResourceMenu, useT } from '@bncui/core';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Card, List, Text, useTheme } from 'react-native-paper';
import { iconName } from '../icons';

export interface HomeScreenProps {
  /** Contenu ajouté sous les resources (indicateurs, liens vers d'autres écrans). */
  children?: ReactNode;
}

/** Accueil : salutation et accès aux resources permises, groupées comme dans le menu. */
export function HomeScreen({ children }: HomeScreenProps) {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const { identity } = useAuth();
  const groups = useResourceMenu();

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text variant="headlineSmall">
          {identity?.name ? t('home.welcome', { name: identity.name }) : t('home.welcomeAnonymous')}
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {t('home.subtitle')}
        </Text>
      </View>
      {groups.map((group) => (
        <Card key={group.key ?? '_'} mode="contained" style={styles.card}>
          {group.label ? <Card.Title title={group.label} titleVariant="titleSmall" /> : null}
          {group.items.map((item) => (
            <List.Item
              key={item.name}
              title={item.label}
              accessibilityRole="button"
              left={(props) => <List.Icon {...props} icon={iconName(item.icon)} />}
              right={(props) => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => router.push(`/${item.name}` as never)}
            />
          ))}
        </Card>
      ))}
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  header: { gap: 4, marginBottom: 4 },
  card: { overflow: 'hidden' },
});
