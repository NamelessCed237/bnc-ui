import {
  type AnyField,
  type Id,
  isEmpty,
  normalizeOptions,
  recordLabel,
  type RelationTarget,
  useFieldText,
  useFormatters,
  useMany,
  useRelationTarget,
  useT,
} from '@bncui/core';
import type { ReactNode } from 'react';
import { Image, Linking, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Chip, Icon, Text, useTheme } from 'react-native-paper';

type Row = Record<string, unknown>;

export interface FieldValueProps {
  resource: string;
  field: string;
  config: AnyField;
  value: unknown;
  record?: Row;
  /** Une ligne, texte tronqué (liste). */
  compact?: boolean;
}

/** Valeur d'un champ mise en forme selon son type (texte, montant, date, option, relation…). */
export function FieldValue({ resource, field, config, value, record, compact }: FieldValueProps) {
  const theme = useTheme();
  const t = useT();
  const text = useFieldText(resource);
  const format = useFormatters();
  const target = useRelationTarget(resource, config);

  if (config.native?.render) return <>{config.native.render(value, record ?? {})}</>;
  const muted = { color: theme.colors.onSurfaceVariant };
  if (isEmpty(value) && config.type !== 'boolean') return <Text style={muted}>—</Text>;

  const plain = (content: string, extra?: object): ReactNode => (
    <Text variant="bodyMedium" numberOfLines={compact ? 1 : undefined} style={extra}>
      {content}
    </Text>
  );

  switch (config.type) {
    case 'password':
      return plain('••••••');
    case 'number':
      return plain(format.number(Number(value)));
    case 'money':
      return plain(format.money(Number(value), config.currency));
    case 'date':
      return plain(format.date(value as string));
    case 'datetime':
      return plain(format.datetime(value as string));
    case 'boolean':
      return (
        <Icon
          source={value ? 'check-circle' : 'close-circle-outline'}
          size={20}
          color={value ? theme.colors.primary : theme.colors.onSurfaceVariant}
        />
      );
    case 'email':
    case 'url':
      return plain(String(value), { color: theme.colors.primary });
    case 'select':
    case 'multiselect':
    case 'tags': {
      const known = typeof config.options === 'function' ? [] : normalizeOptions(config.options);
      const labels = (Array.isArray(value) ? value : [value]).map((item) => {
        const option = known.find((candidate) => String(candidate.value) === String(item));
        return option ? text.option(field, option) : String(item);
      });
      if (compact) return plain(labels.join(', '));
      return (
        <View style={styles.chips}>
          {labels.map((label) => (
            <Chip key={label} compact>
              {label}
            </Chip>
          ))}
        </View>
      );
    }
    case 'relation':
      return target ? (
        <RelationText target={target} value={value} compact={compact} />
      ) : (
        plain(String(value))
      );
    case 'image':
    case 'upload': {
      const first = Array.isArray(value) ? value[0] : value;
      const uri = typeof first === 'string' ? first : (first as { url?: string } | undefined)?.url;
      if (config.type === 'image' && uri) {
        return (
          <Image
            source={{ uri }}
            style={compact ? styles.thumb : styles.image}
            accessibilityLabel={field}
          />
        );
      }
      return plain(uri ?? t('crud.form.upload'));
    }
    default:
      return plain(typeof value === 'object' ? JSON.stringify(value) : String(value));
  }
}

/** Libellés des enregistrements liés (chargés en lot). */
export function RelationText({
  target,
  value,
  compact,
}: {
  target: RelationTarget;
  value: unknown;
  compact?: boolean;
}) {
  const ids = (Array.isArray(value) ? value : [value]).filter(
    (id) => id !== null && id !== undefined,
  ) as Id[];
  const { data, isLoading } = useMany<Row>({ resource: target.name, ids, enabled: ids.length > 0 });
  if (isLoading) return <ActivityIndicator size="small" />;
  const labels = ids.map((id) => {
    const record = data?.find((item) => String(item[target.idField]) === String(id));
    return record ? recordLabel(target.resource, record, target.labelField) : `#${String(id)}`;
  });
  return (
    <Text variant="bodyMedium" numberOfLines={compact ? 1 : undefined}>
      {labels.join(', ')}
    </Text>
  );
}

/** Ouvre un e-mail ou une adresse web. */
export function openLink(type: string, value: unknown) {
  if (typeof value !== 'string' || !value) return;
  void Linking.openURL(type === 'email' ? `mailto:${value}` : value);
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  image: { width: 160, height: 120, borderRadius: 8 },
  thumb: { width: 40, height: 40, borderRadius: 6 },
});
