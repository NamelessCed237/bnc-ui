import {
  type AnyField,
  type AnyResource,
  type Id,
  type RelationConfig,
  pickFields,
  recordLabel,
  showConfigOf,
  useCan,
  useFieldText,
  useList,
  useOne,
  useOptionalResourceRegistry,
  useResolveText,
  useResourceLabel,
  useT,
  useVisibleFields,
} from '@bncui/core';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Card, Divider, List, Text, useTheme } from 'react-native-paper';
import { useNativeActions } from '../crud/useNativeActions';
import { FieldValue, openLink } from '../fields/FieldValue';
import { iconName } from '../icons';
import { nativePath, useScreenHeader, withQuery } from '../paths';
import { Message } from './Message';

type Row = Record<string, unknown>;

export interface ResourceShowScreenProps {
  /** Défaut : paramètres de route `resource` et `id` (fichier `app/[resource]/[id]/index.tsx`). */
  resource?: string;
  id?: Id;
}

/** Fiche d'un enregistrement : champs permis, actions, puis les relations `hasMany`. */
export function ResourceShowScreen(props: ResourceShowScreenProps) {
  const params = useLocalSearchParams<{ resource?: string; id?: string }>();
  const name = props.resource ?? params.resource ?? '';
  const id = props.id ?? params.id;
  const t = useT();
  const resource = useOptionalResourceRegistry()?.get(name);
  const allowed = useCan(name, 'show');
  if (!resource || id === undefined) return <Message text={t('errors.notFoundTitle')} />;
  if (!allowed) return <Message text={t('errors.forbiddenSubtitle')} />;
  return <ShowContent key={`${name}:${String(id)}`} resource={resource} id={id} />;
}

function ShowContent({ resource, id }: { resource: AnyResource; id: Id }) {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const text = useFieldText(resource.name);
  const config = showConfigOf(resource);
  const listPath = nativePath(resource.name, 'list');
  const record = useOne<Row>({ resource: resource.name, id });
  const definitions = useVisibleFields(
    (resource.fields ?? {}) as Record<string, AnyField>,
    record.data,
  );
  const entries = pickFields(definitions, config.fields as string[] | undefined);
  const actions = useNativeActions(resource, {
    exclude: ['show'],
    onDeleted: () => router.replace(listPath as never),
  });
  useScreenHeader(record.data ? recordLabel(resource, record.data) : t('crud.show'), {
    back: listPath,
  });

  if (record.isLoading) return <ActivityIndicator style={styles.loading} />;
  if (record.isError || !record.data) {
    return (
      <Message text={record.error?.message ?? t('crud.notFoundSubtitle')}>
        <Button onPress={() => void record.refetch()}>{t('common.retry')}</Button>
      </Message>
    );
  }
  const data = record.data;
  const available = actions.actionsOf(data);
  const relations = Object.entries(resource.relations ?? {}).filter(
    ([key, relation]) =>
      relation.type === 'hasMany' &&
      (config.relations === undefined ||
        (config.relations !== false && config.relations.includes(key))),
  );

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}
    >
      <Card mode="contained">
        <Card.Content style={styles.fields}>
          {entries.map((entry, index) => {
            const value = data[entry.key];
            const linkable =
              (entry.config.type === 'email' || entry.config.type === 'url') &&
              typeof value === 'string';
            return (
              <View key={entry.key}>
                {index ? <Divider style={styles.divider} /> : null}
                <Pressable
                  disabled={!linkable}
                  onPress={() => openLink(entry.config.type, value)}
                  style={styles.field}
                >
                  <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                    {text.label(entry.key, entry.config)}
                  </Text>
                  <FieldValue
                    resource={resource.name}
                    field={entry.key}
                    config={entry.config}
                    value={value}
                    record={data}
                  />
                </Pressable>
              </View>
            );
          })}
        </Card.Content>
      </Card>

      {available.length ? (
        <View style={styles.actions}>
          {available.map((action) => (
            <Button
              key={action.key}
              mode={action.key === 'edit' ? 'contained' : 'outlined'}
              icon={iconName(action.icon, 'play-circle-outline')}
              textColor={action.danger ? theme.colors.error : undefined}
              style={action.danger ? { borderColor: theme.colors.error } : undefined}
              onPress={() => void actions.run(action)}
            >
              {action.label}
            </Button>
          ))}
        </View>
      ) : null}

      {relations.map(([key, relation]) => (
        <RelatedList key={key} relation={relation} parentId={data[resource.idField] as Id} />
      ))}
    </ScrollView>
  );
}

/** Enregistrements liés (`hasMany`) : les premiers, puis « Tout voir » et « Ajouter ». */
function RelatedList({ relation, parentId }: { relation: RelationConfig; parentId: Id }) {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const resolve = useResolveText();
  const resourceLabel = useResourceLabel();
  const target = useOptionalResourceRegistry()?.get(relation.resource);
  const canList = useCan(relation.resource, 'list');
  const canCreate = useCan(relation.resource, 'create');
  const canShow = useCan(relation.resource, 'show');
  const list = useList<Row>({
    resource: relation.resource,
    pagination: { current: 1, pageSize: 5 },
    filters: [{ field: relation.foreignKey, operator: 'eq', value: parentId }],
    enabled: !!target && canList,
  });
  if (!target || !canList) return null;
  const rows = list.data?.data ?? [];
  const total = list.data?.total ?? 0;
  const query = { [relation.foreignKey]: parentId };

  return (
    <Card mode="outlined" style={styles.related}>
      <Card.Title
        title={relation.label !== undefined ? resolve(relation.label) : resourceLabel(target)}
        subtitle={list.isLoading ? undefined : String(total)}
        left={(props) => <List.Icon {...props} icon={iconName(target.icon, 'link-variant')} />}
      />
      {list.isLoading ? (
        <ActivityIndicator style={styles.relatedLoading} />
      ) : rows.length ? (
        rows.map((row) => (
          <List.Item
            key={String(row[target.idField])}
            title={recordLabel(target, row)}
            onPress={
              canShow && target.pages.show
                ? () =>
                    router.push(nativePath(target.name, 'show', row[target.idField] as Id) as never)
                : undefined
            }
            right={
              canShow && target.pages.show
                ? (props) => <List.Icon {...props} icon="chevron-right" />
                : undefined
            }
          />
        ))
      ) : (
        <Text style={[styles.empty, { color: theme.colors.onSurfaceVariant }]}>
          {t('states.emptyDescription')}
        </Text>
      )}
      <Card.Actions>
        {total > rows.length ? (
          <Button
            onPress={() => router.push(withQuery(nativePath(target.name, 'list'), query) as never)}
          >
            {t('common.show')} ({total})
          </Button>
        ) : null}
        {canCreate && target.pages.create ? (
          <Button
            icon="plus"
            onPress={() =>
              router.push(withQuery(nativePath(target.name, 'create'), query) as never)
            }
          >
            {t('common.add')}
          </Button>
        ) : null}
      </Card.Actions>
    </Card>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: 48 },
  content: { padding: 12, gap: 12, paddingBottom: 32 },
  fields: { paddingVertical: 4 },
  field: { paddingVertical: 10, gap: 4 },
  divider: { opacity: 0.6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  related: { overflow: 'hidden' },
  relatedLoading: { margin: 16 },
  empty: { paddingHorizontal: 16, paddingBottom: 8 },
});
