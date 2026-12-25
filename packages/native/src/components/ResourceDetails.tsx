import {
  type AnyField,
  type Id,
  pickFields,
  showConfigOf,
  useFieldText,
  useOne,
  useOptionalResourceRegistry,
  useT,
  useVisibleFields,
} from '@bncui/core';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ActivityIndicator, Divider, Text, useTheme } from 'react-native-paper';
import { FieldValue, openLink } from '../fields/FieldValue';
import { Message } from '../screens/Message';

type Row = Record<string, unknown>;

/** Largeur à partir de laquelle `columns` s'applique (tablette, paysage). */
const WIDE = 768;

export interface ResourceDetailsProps {
  resource: string;
  /** Enregistrement à charger… */
  id?: Id;
  /** …ou déjà chargé. */
  record?: Row;
  /** Champs affichés, dans l'ordre. Défaut : ceux de `show.fields`, sinon tous. */
  fields?: string[];
  /** Colonnes sur grand écran (tablette). Une seule sur téléphone. Défaut : 2. */
  columns?: number;
  bordered?: boolean;
}

/** Valeurs d'un enregistrement, présentées selon le type de chaque champ. */
export function ResourceDetails({
  resource,
  id,
  record,
  fields,
  columns = 2,
  bordered,
}: ResourceDetailsProps) {
  const t = useT();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const text = useFieldText(resource);
  const definition = useOptionalResourceRegistry()?.get(resource);
  const loaded = useOne<Row>({ resource, id, enabled: !record && id !== undefined });
  const data = record ?? loaded.data;
  const definitions = useVisibleFields(
    (definition?.fields ?? {}) as Record<string, AnyField>,
    data,
  );

  if (!record && loaded.isLoading) return <ActivityIndicator style={styles.loading} />;
  if (!data) return <Message text={loaded.error?.message ?? t('crud.notFoundSubtitle')} />;

  const shown =
    fields ?? (definition ? (showConfigOf(definition).fields as string[] | undefined) : undefined);
  const entries = pickFields(definitions, shown);
  const count = width >= WIDE ? Math.max(1, columns) : 1;
  return (
    <View
      style={[
        count > 1 && styles.grid,
        bordered && [
          styles.bordered,
          { borderColor: theme.colors.outlineVariant, borderRadius: theme.roundness * 2 },
        ],
      ]}
    >
      {entries.map(({ key, config }, index) => {
        const value = data[key];
        const linkable =
          (config.type === 'email' || config.type === 'url') && typeof value === 'string';
        return (
          <View key={key} style={count > 1 ? { width: `${100 / count}%` } : undefined}>
            {index && count === 1 ? <Divider style={styles.divider} /> : null}
            <Pressable
              disabled={!linkable}
              accessibilityRole={linkable ? 'link' : undefined}
              onPress={() => openLink(config.type, value)}
              style={styles.field}
            >
              <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                {text.label(key, config)}
              </Text>
              <FieldValue
                resource={resource}
                field={key}
                config={config}
                value={value}
                record={data}
              />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { margin: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  bordered: { borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingVertical: 4 },
  field: { paddingVertical: 10, gap: 4 },
  divider: { opacity: 0.6 },
});
