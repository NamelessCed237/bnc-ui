import {
  type AnyResource,
  type CrudFilter,
  type RecordAction,
  recordLabel,
  useCan,
  useOptionalResourceRegistry,
  useResourceLabel,
  useResourceList,
  useT,
} from '@bncui/core';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Badge,
  Button,
  Chip,
  Dialog,
  Divider,
  FAB,
  IconButton,
  List,
  Portal,
  RadioButton,
  Searchbar,
  Text,
  useTheme,
} from 'react-native-paper';
import { ActionsDialog } from '../crud/ActionsDialog';
import { FiltersDialog } from '../crud/FiltersDialog';
import { useNativeActions } from '../crud/useNativeActions';
import { FieldValue } from '../fields/FieldValue';
import { nativePath, parseParam, useExtraParams, useScreenHeader, withQuery } from '../paths';
import { Message } from './Message';

type Row = Record<string, unknown>;

export interface ResourceListScreenProps {
  /** Resource affichée. Défaut : le paramètre de route `resource` (fichier `app/[resource]/index.tsx`). */
  resource?: string;
}

/**
 * Liste d'une resource : recherche, filtres et tri déduits des champs, défilement par pages,
 * actualisation en tirant, actions (appui long), création. Les paramètres de route qui
 * correspondent à un champ filtrent la liste : `/orders?customerId=3`.
 */
export function ResourceListScreen(props: ResourceListScreenProps) {
  const params = useLocalSearchParams<{ resource?: string }>();
  const name = props.resource ?? params.resource ?? '';
  const t = useT();
  const registry = useOptionalResourceRegistry();
  const resource = registry?.get(name);
  const allowed = useCan(name, 'list');
  if (!resource) return <Message text={t('errors.notFoundTitle')} />;
  if (!allowed) return <Message text={t('errors.forbiddenSubtitle')} />;
  return <ListContent key={name} resource={resource} />;
}

function ListContent({ resource }: { resource: AnyResource }) {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const resourceLabel = useResourceLabel();
  const extra = useExtraParams();
  const canCreate = useCan(resource.name, 'create') && !!resource.pages.create;
  const canShow = useCan(resource.name, 'show') && !!resource.pages.show;
  const canEdit = useCan(resource.name, 'edit') && !!resource.pages.edit;

  // Paramètres de route → filtres permanents et valeurs de départ de la création.
  const fields = (resource.fields ?? {}) as Record<string, unknown>;
  const fixed = Object.entries(extra).filter(([key]) => key in fields);
  const fixedKey = new URLSearchParams(fixed).toString();
  const permanentFilters = useMemo<CrudFilter[] | undefined>(() => {
    const pairs = [...new URLSearchParams(fixedKey)];
    return pairs.length
      ? pairs.map(([field, value]) => ({ field, operator: 'eq', value: parseParam(value) }))
      : undefined;
  }, [fixedKey]);
  const list = useResourceList({
    resource,
    permanentFilters,
    hiddenColumns: fixed.map(([key]) => key),
  });

  const [query, setQuery] = useState(list.search);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [menu, setMenu] = useState<{ title: string; actions: RecordAction[] } | null>(null);
  const actions = useNativeActions(resource);

  const right = useCallback(
    () => (
      <View style={styles.headerRight}>
        {list.sortOptions.length ? (
          <IconButton
            icon="sort"
            accessibilityLabel={t('crud.table.sortBy')}
            onPress={() => setSortOpen(true)}
          />
        ) : null}
        {list.filterEntries.length ? (
          <View>
            <IconButton
              icon="filter-variant"
              accessibilityLabel={t('crud.table.filters')}
              onPress={() => setFiltersOpen(true)}
            />
            {list.activeFilters ? (
              <Badge style={styles.badge} size={16}>
                {list.activeFilters}
              </Badge>
            ) : null}
          </View>
        ) : null}
      </View>
    ),
    [list.sortOptions.length, list.filterEntries.length, list.activeFilters, t],
  );
  // Liste filtrée par un parent (`?categoryId=3`) : retour plutôt que menu.
  useScreenHeader(resourceLabel(resource), {
    right,
    back: fixed.length ? nativePath(resource.name, 'list') : undefined,
  });

  const open = (record: Row) => {
    const id = record[resource.idField] as string | number;
    if (canShow) router.push(nativePath(resource.name, 'show', id) as never);
    else if (canEdit) router.push(nativePath(resource.name, 'edit', id) as never);
  };
  // Une image (la première colonne image) sert de vignette ; les autres colonnes sont les détails.
  const thumb = list.columns.find((column) => column.config.type === 'image');
  const detailColumns = list.columns.filter((column) => column !== thumb);

  if (list.list.isError && !list.list.data) {
    return (
      <Message text={list.list.error.message}>
        <Button onPress={() => void list.refresh()}>{t('common.retry')}</Button>
      </Message>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      {list.searchFields.length ? (
        <Searchbar
          style={styles.search}
          placeholder={t('crud.table.searchPlaceholder')}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => list.setSearch(query)}
          onClearIconPress={() => {
            setQuery('');
            list.setSearch('');
          }}
          returnKeyType="search"
        />
      ) : null}
      {list.activeFilters ? (
        <View style={styles.chips}>
          <Chip icon="close" compact onPress={() => list.setFilters({})}>
            {t('crud.table.clearFilters', { count: list.activeFilters })}
          </Chip>
        </View>
      ) : null}
      <FlatList
        data={list.rows}
        keyExtractor={(row) => String(row[resource.idField])}
        ItemSeparatorComponent={Divider}
        renderItem={({ item }) => {
          const title = recordLabel(resource, item);
          // Sans répéter le titre (souvent le champ name).
          const details = detailColumns
            .filter((column) => String(item[column.key] ?? '') !== title)
            .slice(0, 4);
          return (
            <List.Item
              title={title}
              titleNumberOfLines={1}
              onPress={canShow || canEdit ? () => open(item) : undefined}
              onLongPress={() => {
                const available = actions.actionsOf(item);
                if (available.length)
                  setMenu({ title: recordLabel(resource, item), actions: available });
              }}
              description={() =>
                details.length ? (
                  <View style={styles.details}>
                    {details.map((column) => (
                      <View key={column.key} style={styles.detail}>
                        <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                          {column.title}
                        </Text>
                        <FieldValue
                          resource={resource.name}
                          field={column.key}
                          config={column.config}
                          value={item[column.key]}
                          record={item}
                          compact
                        />
                      </View>
                    ))}
                  </View>
                ) : null
              }
              left={
                thumb
                  ? () => (
                      <View style={styles.thumb}>
                        <FieldValue
                          resource={resource.name}
                          field={thumb.key}
                          config={thumb.config}
                          value={item[thumb.key]}
                          record={item}
                          compact
                        />
                      </View>
                    )
                  : undefined
              }
              right={
                canShow || canEdit
                  ? (iconProps) => <List.Icon {...iconProps} icon="chevron-right" />
                  : undefined
              }
            />
          );
        }}
        refreshControl={
          <RefreshControl
            refreshing={list.list.isRefetching && list.rows.length > 0}
            onRefresh={() => void list.refresh()}
          />
        }
        onEndReachedThreshold={0.5}
        onEndReached={list.loadMore}
        contentContainerStyle={canCreate ? styles.withFab : undefined}
        ListEmptyComponent={
          list.list.isLoading ? (
            <ActivityIndicator style={styles.loading} />
          ) : (
            <Message text={list.emptyText} />
          )
        }
        ListFooterComponent={
          list.rows.length && list.hasMore ? (
            <Button style={styles.more} loading={list.list.isFetching} onPress={list.loadMore}>
              {t('crud.table.loadMore')}
            </Button>
          ) : undefined
        }
      />
      {canCreate ? (
        <FAB
          icon="plus"
          label={t('common.create')}
          style={styles.fab}
          onPress={() =>
            router.push(
              withQuery(nativePath(resource.name, 'create'), Object.fromEntries(fixed)) as never,
            )
          }
        />
      ) : null}
      <FiltersDialog
        resource={resource.name}
        list={list}
        visible={filtersOpen}
        onDismiss={() => setFiltersOpen(false)}
      />
      <ActionsDialog
        title={menu?.title ?? ''}
        actions={menu?.actions ?? null}
        onRun={(action) => void actions.run(action)}
        onDismiss={() => setMenu(null)}
      />
      <Portal>
        <Dialog visible={sortOpen} onDismiss={() => setSortOpen(false)}>
          <Dialog.Title>{t('crud.table.sortBy')}</Dialog.Title>
          <Dialog.Content style={{ paddingHorizontal: 8 }}>
            <RadioButton.Group
              value={list.sort ? `${list.sort.field}:${list.sort.order}` : ''}
              onValueChange={(value) => {
                const [field, order] = value.split(':');
                list.setSort(
                  field ? { field, order: order === 'desc' ? 'desc' : 'asc' } : undefined,
                );
                setSortOpen(false);
              }}
            >
              {list.sortOptions.flatMap((option) =>
                (['asc', 'desc'] as const).map((order) => (
                  <RadioButton.Item
                    key={`${option.field}:${order}`}
                    value={`${option.field}:${order}`}
                    label={t(order === 'asc' ? 'crud.table.sortAsc' : 'crud.table.sortDesc', {
                      field: option.label,
                    })}
                  />
                )),
              )}
            </RadioButton.Group>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              onPress={() => {
                list.setSort(undefined);
                setSortOpen(false);
              }}
            >
              {t('common.reset')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  search: { margin: 12, marginBottom: 4 },
  chips: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 4 },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  badge: { position: 'absolute', top: 4, right: 4 },
  details: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 4 },
  detail: { minWidth: 72, maxWidth: '45%' },
  thumb: { justifyContent: 'center', paddingLeft: 8 },
  loading: { marginTop: 48 },
  more: { margin: 12 },
  withFab: { paddingBottom: 96 },
  fab: { position: 'absolute', right: 16, bottom: 16 },
});
