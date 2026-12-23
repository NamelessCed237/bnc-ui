import {
  type AnyResource,
  type ColumnConfig,
  type CrudFilter,
  type CrudSort,
  type Id,
  type RecordAction,
  recordLabel,
  type ResourceActions,
  type ResourceListState,
  useCan,
  useResourceList,
  useResourceRegistry,
  useT,
} from '@bncui/core';
import { useRouter } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Badge,
  Button,
  Chip,
  Divider,
  IconButton,
  List,
  Searchbar,
  Text,
  useTheme,
} from 'react-native-paper';
import { ActionsDialog } from '../crud/ActionsDialog';
import { FiltersDialog } from '../crud/FiltersDialog';
import { SortDialog } from '../crud/SortDialog';
import { useNativeActions } from '../crud/useNativeActions';
import { FieldValue } from '../fields/FieldValue';
import { nativePath } from '../routes';
import { Message } from '../screens/Message';

type Row = Record<string, unknown>;

export interface ResourceTableProps {
  /** Resource affichée (nom). Ses champs, colonnes et actions servent de valeurs par défaut. */
  resource: string;
  /** Champs montrés sous le titre de chaque ligne (les 4 premiers). */
  columns?: Array<string | ColumnConfig<Row>>;
  /** Colonnes retirées des colonnes par défaut. */
  hiddenColumns?: string[];
  defaultSort?: CrudSort;
  pageSize?: number;
  /** Filtres toujours appliqués (ex. les factures d'une commande). */
  permanentFilters?: CrudFilter[];
  /** Actions par ligne (appui long). false : aucune. */
  rowActions?: ResourceActions<Row>['row'] | false;
  /** Appui sur une ligne. Défaut : la fiche si elle existe, sinon l'édition. */
  rowClick?: 'show' | 'edit' | false | ((record: Row) => void);
  /** Contenu à gauche des boutons de tri et de filtre. */
  title?: ReactNode;
  /**
   * La liste défile elle-même et charge la suite en bas : elle doit alors occuper l'écran, hors
   * d'un ScrollView. Défaut : false, elle s'insère dans un écran qui défile, avec un bouton
   * pour charger la suite.
   */
  scrollable?: boolean;
}

/**
 * Enregistrements d'une resource, en lignes adaptées au téléphone : recherche, filtres et tri
 * déduits des champs, actions, chargement par pages. Équivalent mobile de `ResourceTable` (web).
 */
export function ResourceTable(props: ResourceTableProps) {
  const t = useT();
  const definition = useResourceRegistry().get(props.resource);
  const allowed = useCan(props.resource, 'list');
  if (!definition) throw new Error(`ResourceTable : resource « ${props.resource} » inconnue.`);
  if (!allowed) return <Message text={t('errors.forbiddenSubtitle')} />;
  return <TableContent key={definition.name} {...props} definition={definition} />;
}

function TableContent({
  definition,
  columns,
  hiddenColumns,
  defaultSort,
  pageSize,
  permanentFilters,
  rowActions,
  rowClick,
  title,
  scrollable,
}: ResourceTableProps & { definition: AnyResource }) {
  // Les props remplacent les réglages de la resource, pour cette liste seulement.
  const resource = useMemo(() => {
    const list = definition.list && typeof definition.list === 'object' ? definition.list : {};
    return {
      ...definition,
      list: { ...list, ...(columns && { columns }), ...(defaultSort && { defaultSort }) },
      actions: { ...definition.actions, ...(rowActions && { row: rowActions }) },
    } as AnyResource;
  }, [definition, columns, defaultSort, rowActions]);
  const list = useResourceList({ resource, permanentFilters, pageSize, hiddenColumns });
  const [dialog, setDialog] = useState<ListDialog>(null);
  const sortable = list.sortOptions.length > 0;
  const filterable = list.filterEntries.length > 0;

  return (
    <View style={scrollable ? styles.screen : undefined}>
      {title || sortable || filterable ? (
        <View style={styles.toolbar}>
          <View style={styles.title}>
            {typeof title === 'string' ? <Text variant="titleMedium">{title}</Text> : title}
          </View>
          <ListButtons
            sortable={sortable}
            filterable={filterable}
            activeFilters={list.activeFilters}
            onOpen={setDialog}
          />
        </View>
      ) : null}
      <ResourceListView
        resource={resource}
        list={list}
        dialog={dialog}
        onDialog={setDialog}
        rowClick={rowClick}
        rowActions={rowActions !== false}
        scrollable={scrollable}
      />
    </View>
  );
}

export type ListDialog = 'filters' | 'sort' | null;

/** Boutons de tri et de filtre (avec le nombre de filtres actifs). */
export function ListButtons({
  sortable,
  filterable,
  activeFilters,
  onOpen,
}: {
  sortable: boolean;
  filterable: boolean;
  activeFilters: number;
  onOpen: (dialog: ListDialog) => void;
}) {
  const t = useT();
  return (
    <View style={styles.buttons}>
      {sortable ? (
        <IconButton
          icon="sort"
          accessibilityLabel={t('crud.table.sortBy')}
          onPress={() => onOpen('sort')}
        />
      ) : null}
      {filterable ? (
        <View>
          <IconButton
            icon="filter-variant"
            accessibilityLabel={t('crud.table.filters')}
            onPress={() => onOpen('filters')}
          />
          {activeFilters ? (
            <Badge style={styles.badge} size={16}>
              {activeFilters}
            </Badge>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** Recherche, lignes et boîtes de dialogue. Commun à `ResourceTable` et `ResourceListScreen`. */
export function ResourceListView({
  resource,
  list,
  dialog,
  onDialog,
  rowClick,
  rowActions = true,
  scrollable,
  bottomInset,
}: {
  resource: AnyResource;
  list: ResourceListState;
  dialog: ListDialog;
  onDialog: (dialog: ListDialog) => void;
  rowClick?: ResourceTableProps['rowClick'];
  rowActions?: boolean;
  scrollable?: boolean;
  /** Espace laissé en bas de la liste (bouton flottant). */
  bottomInset?: number;
}) {
  const t = useT();
  const router = useRouter();
  const canShow = useCan(resource.name, 'show') && !!resource.pages.show;
  const canEdit = useCan(resource.name, 'edit') && !!resource.pages.edit;
  const actions = useNativeActions(resource);
  const [query, setQuery] = useState(list.search);
  const [menu, setMenu] = useState<{ title: string; actions: RecordAction[] } | null>(null);

  if (list.list.isError && !list.list.data) {
    return (
      <Message text={list.list.error.message}>
        <Button onPress={() => void list.refresh()}>{t('common.retry')}</Button>
      </Message>
    );
  }

  const page = typeof rowClick === 'string' ? rowClick : canShow ? 'show' : 'edit';
  const openable = rowClick !== false && (page === 'show' ? canShow : canEdit);
  const open =
    typeof rowClick === 'function'
      ? rowClick
      : openable
        ? (record: Row) =>
            router.push(nativePath(resource.name, page, record[resource.idField] as Id) as never)
        : undefined;
  const openMenu = (record: Row) => {
    const available = actions.actionsOf(record);
    if (available.length) setMenu({ title: recordLabel(resource, record), actions: available });
  };
  const keyOf = (record: Row) => String(record[resource.idField]);
  const renderRow = (record: Row) => (
    <ListRow
      resource={resource}
      record={record}
      columns={list.columns}
      onPress={open ? () => open(record) : undefined}
      onLongPress={rowActions ? () => openMenu(record) : undefined}
    />
  );
  const empty = list.list.isLoading ? (
    <ActivityIndicator style={styles.loading} />
  ) : (
    <Message text={list.emptyText} />
  );
  const more =
    list.rows.length && list.hasMore ? (
      <Button style={styles.more} loading={list.list.isFetching} onPress={list.loadMore}>
        {t('crud.table.loadMore')}
      </Button>
    ) : undefined;

  return (
    <>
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
      {scrollable ? (
        <FlatList
          data={list.rows}
          keyExtractor={keyOf}
          ItemSeparatorComponent={Divider}
          renderItem={({ item }) => renderRow(item)}
          refreshControl={
            <RefreshControl
              refreshing={list.list.isRefetching && list.rows.length > 0}
              onRefresh={() => void list.refresh()}
            />
          }
          onEndReachedThreshold={0.5}
          onEndReached={list.loadMore}
          contentContainerStyle={bottomInset ? { paddingBottom: bottomInset } : undefined}
          ListEmptyComponent={empty}
          ListFooterComponent={more}
        />
      ) : (
        <View>
          {list.rows.length
            ? list.rows.map((record, index) => (
                <View key={keyOf(record)}>
                  {index ? <Divider /> : null}
                  {renderRow(record)}
                </View>
              ))
            : empty}
          {more}
        </View>
      )}
      <FiltersDialog
        resource={resource.name}
        list={list}
        visible={dialog === 'filters'}
        onDismiss={() => onDialog(null)}
      />
      <SortDialog list={list} visible={dialog === 'sort'} onDismiss={() => onDialog(null)} />
      <ActionsDialog
        title={menu?.title ?? ''}
        actions={menu?.actions ?? null}
        onRun={(action) => void actions.run(action)}
        onDismiss={() => setMenu(null)}
      />
    </>
  );
}

function ListRow({
  resource,
  record,
  columns,
  onPress,
  onLongPress,
}: {
  resource: AnyResource;
  record: Row;
  columns: ResourceListState['columns'];
  onPress?: () => void;
  onLongPress?: () => void;
}) {
  const theme = useTheme();
  const title = recordLabel(resource, record);
  // La première colonne image sert de vignette ; les autres colonnes sont les détails,
  // sans répéter le titre (souvent le champ name).
  const thumb = columns.find((column) => column.config.type === 'image');
  const details = columns
    .filter((column) => column !== thumb && String(record[column.key] ?? '') !== title)
    .slice(0, 4);
  const valueOf = (column: ResourceListState['columns'][number]) => (
    <FieldValue
      resource={resource.name}
      field={column.key}
      config={column.config}
      value={record[column.key]}
      record={record}
      compact
    />
  );
  return (
    <List.Item
      title={title}
      titleNumberOfLines={1}
      onPress={onPress}
      onLongPress={onLongPress}
      description={() =>
        details.length ? (
          <View style={styles.details}>
            {details.map((column) => (
              <View key={column.key} style={styles.detail}>
                <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {column.title}
                </Text>
                {valueOf(column)}
              </View>
            ))}
          </View>
        ) : null
      }
      left={thumb ? () => <View style={styles.thumb}>{valueOf(thumb)}</View> : undefined}
      right={onPress ? (iconProps) => <List.Icon {...iconProps} icon="chevron-right" /> : undefined}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  toolbar: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16 },
  title: { flex: 1 },
  buttons: { flexDirection: 'row', alignItems: 'center' },
  search: { margin: 12, marginBottom: 4 },
  chips: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 4 },
  badge: { position: 'absolute', top: 4, right: 4 },
  details: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 4 },
  detail: { minWidth: 72, maxWidth: '45%' },
  thumb: { justifyContent: 'center', paddingLeft: 8 },
  loading: { marginVertical: 48 },
  more: { margin: 12 },
});
