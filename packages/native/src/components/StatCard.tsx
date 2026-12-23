import { useFormatters } from '@bncui/core';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { ActivityIndicator, Card, Icon, Text, useTheme } from 'react-native-paper';

export interface StatCardProps {
  title: ReactNode;
  value: number | string;
  /** Formatage de la valeur (ex. montant). Défaut : nombre selon la langue. */
  formatter?: (value: number | string) => ReactNode;
  prefix?: ReactNode;
  suffix?: ReactNode;
  /** Nom d'icône Material Community Icons (`'shopping'`) ou élément React Native. */
  icon?: ReactNode;
  /** Évolution en %, positive ou négative. */
  trend?: number;
  /** Texte sous la valeur (ex. « vs mois dernier »). */
  description?: ReactNode;
  loading?: boolean;
  /** Style de la carte, ex. `{ flex: 1 }` dans une rangée. */
  style?: StyleProp<ViewStyle>;
}

const isText = (node: ReactNode): node is string | number =>
  typeof node === 'string' || typeof node === 'number';

/** Indicateur clé : titre, valeur, évolution. */
export function StatCard({
  title,
  value,
  formatter,
  prefix,
  suffix,
  icon,
  trend,
  description,
  loading,
  style,
}: StatCardProps) {
  const theme = useTheme();
  const format = useFormatters();
  const muted = { color: theme.colors.onSurfaceVariant };
  // Paper n'a pas de couleur « succès » : un vert lisible sur chaque thème.
  const trendColor =
    trend !== undefined && trend < 0 ? theme.colors.error : theme.dark ? '#4ade80' : '#15803d';
  // React Native n'accepte un texte que dans <Text>.
  const big = (node: ReactNode) =>
    isText(node) ? <Text variant="headlineSmall">{node}</Text> : node;
  const shown = formatter
    ? formatter(value)
    : typeof value === 'number'
      ? format.number(value)
      : value;

  return (
    <Card mode="contained" style={style}>
      <Card.Content style={styles.content}>
        <View style={styles.main}>
          {isText(title) ? (
            <Text variant="labelLarge" style={muted}>
              {title}
            </Text>
          ) : (
            title
          )}
          {loading ? (
            <ActivityIndicator style={styles.loading} />
          ) : (
            <View style={styles.value}>
              {big(prefix)}
              {big(shown)}
              {big(suffix)}
            </View>
          )}
          {!loading && (trend !== undefined || description) ? (
            <View style={styles.footer}>
              {trend !== undefined ? (
                <View style={styles.trend}>
                  <Icon
                    source={trend < 0 ? 'arrow-down' : 'arrow-up'}
                    size={16}
                    color={trendColor}
                  />
                  <Text variant="labelLarge" style={{ color: trendColor }}>
                    {`${format.number(Math.abs(trend))} %`}
                  </Text>
                </View>
              ) : null}
              {isText(description) ? (
                <Text variant="bodySmall" style={muted}>
                  {description}
                </Text>
              ) : (
                description
              )}
            </View>
          ) : null}
        </View>
        {icon ? (
          <View style={[styles.icon, { backgroundColor: theme.colors.primaryContainer }]}>
            {typeof icon === 'string' ? (
              <Icon source={icon} size={22} color={theme.colors.onPrimaryContainer} />
            ) : (
              icon
            )}
          </View>
        ) : null}
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { flexDirection: 'row', gap: 12 },
  main: { flex: 1, gap: 4 },
  loading: { alignSelf: 'flex-start', marginVertical: 6 },
  value: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 6 },
  footer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  trend: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
