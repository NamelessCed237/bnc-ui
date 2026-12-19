import {
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  EyeOutlined,
  FilterOutlined,
  ReloadOutlined,
  TableOutlined,
} from '@ant-design/icons';
import { useQueries } from '@tanstack/react-query';
import {
  App,
  Badge,
  Button,
  Checkbox,
  Drawer,
  Dropdown,
  Empty,
  Flex,
  Grid,
  Input,
  Pagination,
  Popconfirm,
  Popover,
  Result,
  Select,
  Space,
  Table,
  Tooltip,
  Typography,
  type PopconfirmProps,
  type TableColumnsType,
  type TableProps,
} from 'antd';
import { useState, type MouseEvent, type ReactElement, type ReactNode } from 'react';
import {
  type AnyField,
  type AnyResource,
  type BulkActionConfig,
  type ColumnConfig,
  type CrudFilter,
  type CrudSort,
  dataKeys,
  fetchMany,
  type Id,
  type ListConfig,
  pickFields,
  recordLabel,
  type ResourceActions,
  type RowActionConfig,
  type TableState,
  type ToolbarActionConfig,
  useCanFn,
  useDelete,
  useDeleteMany,
  useFieldText,
  useInvalidate,
  useList,
  useOptionalResourceRegistry,
  useOptionalRouterAdapter,
  useProviderResolver,
  useResolveText,
  useT,
  useTableState,
  useUpdate,
  useUpdateMany,
  cleanFilterValues,
  filterKind,
  staticFilterOptions,
  toCrudFilters,
  useColumnVisibility,
  useVisibleFields,
} from '@bncui/core';
import { FieldValue } from '../../fields/FieldValue';
import { RelationLabelsProvider, relationKey, resolveRelationTarget } from '../../fields/relations';
import { FilterDropdown } from './filters';
import { useIconResolver } from '../../icons';
import { CardList } from './CardList';
import { ResourceFilters } from './ResourceFilters';
import { useExport } from './useExport';

type Row = Record<string, unknown>;

export interface DataTableProps {
  /** Resource affichée (nom). Ses champs, colonnes et actions servent de valeurs par défaut. */
  resource: string;
  /** Définitions des champs, pour une resource absente du registre. */
  definitions?: Record<string, AnyField>;
  columns?: Array<string | ColumnConfig<Row>>;
  /** Colonnes retirées des colonnes par défaut (ex. la clé vers le parent dans une fiche). */
  hiddenColumns?: string[];
  defaultSort?: CrudSort;
  pageSize?: number;
  /** Filtres toujours appliqués (ex. les factures d'une commande). */
  permanentFilters?: CrudFilter[];
  /** Actions par ligne, groupées et de barre d'outils. false : aucune. */
  rowActions?: ResourceActions<Row>['row'] | false;
  bulkActions?: ResourceActions<Row>['bulk'] | false;
  toolbarActions?: Array<'export' | ToolbarActionConfig> | false;
  exportFormats?: Array<'csv' | 'xlsx'> | false;
  /** Page, tri, filtres et recherche dans l'URL (lien partageable, retour arrière). Défaut : false. */
  syncWithUrl?: boolean;
  /** Clic sur une ligne. Défaut : vers la fiche détail si elle existe. */
  rowClick?: 'show' | 'edit' | false | ((record: Row) => void);
  /** Contenu à gauche de la barre d'outils. */
  title?: ReactNode;
  size?: TableProps['size'];
  /**
   * Filtres dans une barre au-dessus du tableau plutôt que dans les en-têtes de colonnes.
   * Chaque filtre dépend du type du champ. Défaut : false.
   */
  filterBar?: boolean;
  /** Présentation : 'auto' (défaut) passe en cartes sous 768 px, 'table' ou 'cards' la fixent. */
  layout?: 'auto' | 'table' | 'cards';
  /**
   * Bouton « Colonnes » : l'utilisateur choisit les colonnes affichées parmi celles que ses rôles
   * lui permettent de voir. Choix mémorisé sur l'appareil. Défaut : `list.columnSettings`, sinon true.
   */
  columnSettings?: boolean;
}

const DEFAULT_PAGE_SIZE = 10;

/**
 * Bouton à confirmer, avec son infobulle. L'infobulle est masquée pendant la confirmation :
 * elle s'afficherait par-dessus les boutons de la fenêtre de confirmation.
 */
function ConfirmAction({
  tooltip,
  children,
  onOpenChange,
  ...props
}: PopconfirmProps & { tooltip?: ReactNode; children: ReactElement }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <Popconfirm
      {...props}
      onOpenChange={(open: boolean) => {
        setConfirming(open);
        onOpenChange?.(open);
      }}
    >
      <Tooltip title={tooltip} open={confirming ? false : undefined}>
        {children}
      </Tooltip>
    </Popconfirm>
  );
}
const HIDDEN_BY_DEFAULT = new Set(['textarea', 'password']);
const VISUALLY_HIDDEN = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
} as const;
const INTERACTIVE =
  'button, a, input, label, .ant-checkbox-wrapper, .ant-dropdown, .ant-popover, .ant-image';

function defaultColumns(definitions: Record<string, AnyField>): string[] {
  return pickFields(
    definitions,
    undefined,
    ({ config }) => config.listed !== false && !HIDDEN_BY_DEFAULT.has(config.type),
  )
    .map((entry) => entry.key)
    .slice(0, 8);
}

/**
 * Tableau d'une resource : pagination, tri et filtres côté serveur, recherche, sélection,
 * actions par ligne et groupées, export CSV / Excel.
 */
export function DataTable(props: DataTableProps) {
  const iconOf = useIconResolver();
  const { resource: resourceName } = props;
  const t = useT();
  const resolve = useResolveText();
  const text = useFieldText(resourceName);
  const registry = useOptionalResourceRegistry();
  const can = useCanFn();
  const router = useOptionalRouterAdapter();
  const navigate = router?.useNavigate();
  const location = router?.useLocation();
  const { message, modal } = App.useApp();
  const invalidate = useInvalidate();
  const resolveProvider = useProviderResolver();

  const resource: AnyResource | undefined = registry?.get(resourceName);
  const listConfig: ListConfig<Row> =
    resource?.list && typeof resource.list === 'object' ? (resource.list as ListConfig<Row>) : {};
  const allDefinitions = (props.definitions ?? resource?.fields ?? {}) as Record<string, AnyField>;
  // Champs visibles pour les rôles de l'utilisateur (`access` des champs) : les autres
  // disparaissent des colonnes, filtres, recherche, tri, cartes et export.
  const definitions = useVisibleFields(allDefinitions);
  const isForbidden = (field: string) => field in allDefinitions && !(field in definitions);
  const idField = resource?.idField ?? 'id';
  const pages = resource?.pages ?? {};

  // --- état : page, tri, filtres, recherche ---
  const defaults: TableState = {
    current: 1,
    pageSize: props.pageSize ?? listConfig.pageSize ?? DEFAULT_PAGE_SIZE,
    sort: props.defaultSort ?? listConfig.defaultSort,
    filters: {},
    search: '',
  };
  const [rawState, setState] = useTableState(defaults, props.syncWithUrl ?? false);
  // Un tri venu de l'URL sur un champ interdit est ignoré (les filtres le sont par toCrudFilters).
  const state =
    rawState.sort && isForbidden(rawState.sort.field) ? { ...rawState, sort: undefined } : rawState;
  const [selected, setSelected] = useState<Id[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const screens = Grid.useBreakpoint();
  const layout = props.layout ?? 'auto';
  const cards = layout === 'cards' || (layout === 'auto' && screens.md === false);
  // En cartes, pas d'en-têtes de colonnes : les filtres passent dans un tiroir.
  const columnFilters = !props.filterBar && !cards;

  const searchFields = Object.entries(definitions)
    .filter(([, config]) => config?.searchable)
    .map(([key]) => key);
  const filters = [
    ...(props.permanentFilters ?? listConfig.permanentFilters ?? []),
    ...toCrudFilters(state.filters, definitions),
  ];
  const sorters = state.sort ? [state.sort] : [];
  const search = state.search || undefined;
  const meta = searchFields.length ? { searchFields } : undefined;

  const list = useList<Row>({
    resource: resourceName,
    pagination: { current: state.current, pageSize: state.pageSize },
    sorters,
    filters,
    search,
    meta,
  });
  const rows = list.data?.data ?? [];

  // --- colonnes ---
  // Colonnes permises : déclarées, moins celles retirées et celles que les rôles interdisent.
  const allowedColumns: Array<ColumnConfig<Row>> = (
    props.columns ??
    listConfig.columns ??
    defaultColumns(definitions)
  )
    .map((column) => (typeof column === 'string' ? { field: column } : column))
    .filter((column) => !props.hiddenColumns?.includes(column.field) && !isForbidden(column.field));
  // Puis le choix de l'utilisateur parmi elles.
  const columnSettings = props.columnSettings ?? listConfig.columnSettings ?? true;
  const columnVisibility = useColumnVisibility(
    resourceName,
    allowedColumns.map((column) => column.field),
    allowedColumns.filter((column) => column.defaultHidden).map((column) => column.field),
    columnSettings,
  );
  const columnConfigs = allowedColumns.filter((column) => columnVisibility.isVisible(column.field));
  const columnLabel = ({ field, title }: ColumnConfig<Row>) =>
    title !== undefined ? resolve(title) : text.label(field, definitions[field]);

  // Libellés des relations de la page, chargés en une requête par colonne.
  const relationColumns = columnConfigs.flatMap((column) => {
    const config = definitions[column.field];
    const target = config ? resolveRelationTarget(registry, resourceName, config) : null;
    return target ? [{ field: column.field, target }] : [];
  });
  const relationQueries = useQueries({
    queries: relationColumns.map(({ field, target }) => {
      const ids = [
        ...new Set(
          rows
            .flatMap((row) => [row[field]].flat())
            .filter((id) => id !== null && id !== undefined)
            .map(String),
        ),
      ].sort();
      const providerName = target.resource?.dataProvider ?? 'default';
      return {
        queryKey: dataKeys.many(providerName, target.name, ids),
        queryFn: () =>
          fetchMany<Row>(resolveProvider(target.name, providerName).provider, target.name, ids),
        enabled: ids.length > 0,
      };
    }),
  });
  const relationLabels = new Map<string, string>();
  relationColumns.forEach(({ target }, index) => {
    for (const record of relationQueries[index]?.data ?? []) {
      relationLabels.set(
        relationKey(target.name, record[target.idField]),
        recordLabel(target.resource, record, target.labelField),
      );
    }
  });

  // --- mutations et actions ---
  const deleteOne = useDelete();
  const deleteMany = useDeleteMany();
  const update = useUpdate();
  const updateMany = useUpdateMany();
  const refresh = () => invalidate(resourceName);
  const go = (to: string) =>
    navigate?.(to, {
      state: { from: location ? `${location.pathname}${location.search}` : undefined },
    });
  const pathTo = (action: 'show' | 'edit', id: Id) => registry?.pathTo(resourceName, action, id);

  const fail = (error: unknown) =>
    message.error(error instanceof Error ? error.message : t('states.errorTitle'));
  const removeOne = async (record: Row) => {
    try {
      await deleteOne.mutateAsync({ resource: resourceName, id: record[idField] as Id });
      setSelected((ids) => ids.filter((id) => id !== record[idField]));
      message.success(t('crud.notifications.deleted'));
    } catch (error) {
      fail(error);
    }
  };

  const rowActions =
    props.rowActions === false
      ? []
      : (props.rowActions ?? resource?.actions?.row ?? ['show', 'edit', 'delete']);
  const bulkActions =
    props.bulkActions === false ? [] : (props.bulkActions ?? resource?.actions?.bulk ?? ['delete']);
  const allowedBulk = bulkActions.filter((action) =>
    can(resourceName, typeof action === 'string' ? action : action.key),
  );

  const renderRowActions = (record: Row) => {
    const id = record[idField] as Id;
    const buttons = rowActions.flatMap((action) => {
      if (action === 'show') {
        if (!pages.show || !can(resourceName, 'show', record)) return [];
        return [
          <Tooltip key="show" title={t('common.show')}>
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined />}
              aria-label={t('common.show')}
              onClick={() => go(pathTo('show', id)!)}
            />
          </Tooltip>,
        ];
      }
      if (action === 'edit') {
        if (!pages.edit || !can(resourceName, 'edit', record)) return [];
        return [
          <Tooltip key="edit" title={t('common.edit')}>
            <Button
              type="text"
              size="small"
              icon={<EditOutlined />}
              aria-label={t('common.edit')}
              onClick={() => go(pathTo('edit', id)!)}
            />
          </Tooltip>,
        ];
      }
      if (action === 'delete') {
        if (!can(resourceName, 'delete', record)) return [];
        return [
          <ConfirmAction
            key="delete"
            tooltip={t('common.delete')}
            title={t('crud.confirm.deleteTitle')}
            description={t('crud.confirm.deleteOne', { title: recordLabel(resource, record) })}
            okText={t('common.delete')}
            cancelText={t('common.cancel')}
            okButtonProps={{ danger: true }}
            onConfirm={() => removeOne(record)}
          >
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              aria-label={t('common.delete')}
            />
          </ConfirmAction>,
        ];
      }
      return renderCustomAction(action, record);
    });
    return <Space size={0}>{buttons}</Space>;
  };

  const actionLabel = (action: { key: string; label?: Parameters<typeof resolve>[0] }) =>
    action.label !== undefined
      ? resolve(action.label)
      : t(`resources.${resourceName}.actions.${action.key}`, { defaultValue: action.key });

  function renderCustomAction(action: RowActionConfig<Row>, record: Row) {
    if (action.hidden?.(record) || !can(resourceName, action.key, record)) return [];
    const label = actionLabel(action);
    const run = async () => {
      try {
        await action.onClick({
          record,
          update: (variables) =>
            update.mutateAsync({ resource: resourceName, id: record[idField] as Id, variables }),
          navigate: (to) => go(to),
          refresh,
        });
      } catch (error) {
        fail(error);
      }
    };
    const tooltip = action.icon ? label : undefined;
    const button = (
      <Button
        type="text"
        size="small"
        danger={action.danger}
        icon={iconOf(action.icon)}
        aria-label={label}
        onClick={action.confirm ? undefined : () => void run()}
      >
        {action.icon ? null : label}
      </Button>
    );
    return [
      action.confirm ? (
        <ConfirmAction
          key={action.key}
          tooltip={tooltip}
          title={label}
          description={
            typeof action.confirm === 'boolean' ? t('crud.confirm.action') : resolve(action.confirm)
          }
          okText={t('common.confirm')}
          cancelText={t('common.cancel')}
          okButtonProps={{ danger: action.danger }}
          onConfirm={run}
        >
          {button}
        </ConfirmAction>
      ) : (
        <Tooltip key={action.key} title={tooltip}>
          {button}
        </Tooltip>
      ),
    ];
  }

  const runBulk = (action: 'delete' | BulkActionConfig<Row>) => {
    const ids = [...selected];
    const records = rows.filter((row) => ids.includes(row[idField] as Id));
    const isDelete = action === 'delete';
    const label = isDelete ? t('common.delete') : actionLabel(action);
    const execute = async () => {
      try {
        if (isDelete) {
          await deleteMany.mutateAsync({ resource: resourceName, ids });
          message.success(t('crud.notifications.deletedMany', { count: ids.length }));
        } else {
          await action.onClick({
            ids,
            records,
            updateMany: (targetIds, variables) =>
              updateMany.mutateAsync({ resource: resourceName, ids: targetIds, variables }),
            deleteMany: (targetIds) =>
              deleteMany.mutateAsync({ resource: resourceName, ids: targetIds }),
            clearSelection: () => setSelected([]),
            refresh,
          });
        }
        setSelected([]);
      } catch (error) {
        fail(error);
      }
    };
    const confirm = isDelete ? true : action.confirm;
    if (!confirm) return void execute();
    modal.confirm({
      title: label,
      content: isDelete
        ? t('crud.confirm.deleteMany', { count: ids.length })
        : typeof confirm === 'boolean'
          ? t('crud.confirm.bulk', { count: ids.length })
          : resolve(confirm),
      okText: isDelete ? t('common.delete') : t('common.confirm'),
      cancelText: t('common.cancel'),
      okButtonProps: { danger: isDelete || (typeof action === 'object' && action.danger) },
      onOk: execute,
    });
  };

  const tableColumns: TableColumnsType<Row> = columnConfigs.map(
    ({ field, title, width, fixed, render }) => {
      const config: AnyField = definitions[field] ?? { type: 'text' };
      const kind = columnFilters ? filterKind(config) : null;
      const staticOptions = kind === 'select' ? staticFilterOptions(config) : null;
      const target =
        kind === 'relation' ? resolveRelationTarget(registry, resourceName, config) : null;
      return {
        key: field,
        dataIndex: field,
        title: title !== undefined ? resolve(title) : text.label(field, config),
        width: width ?? config.width,
        fixed,
        ellipsis: config.type === 'textarea',
        sorter: config.sortable ? true : undefined,
        sortOrder:
          state.sort?.field === field ? (state.sort.order === 'asc' ? 'ascend' : 'descend') : null,
        filteredValue:
          (state.filters[field] as Array<string | number | boolean> | undefined) ?? null,
        ...(staticOptions
          ? {
              filters: staticOptions.map((option) => ({
                value: option.value,
                text:
                  config.type === 'boolean'
                    ? t(option.value ? 'common.yes' : 'common.no')
                    : text.option(field, option),
              })),
            }
          : kind
            ? {
                filterIcon: (filtered: boolean) => (
                  <FilterOutlined
                    style={{ color: filtered ? 'var(--ant-color-primary)' : undefined }}
                  />
                ),
                filterDropdown: (dropdown: Parameters<typeof FilterDropdown>[0]['dropdown']) => (
                  <FilterDropdown
                    kind={kind}
                    resource={resourceName}
                    name={field}
                    config={config}
                    relation={target}
                    dropdown={dropdown}
                  />
                ),
              }
            : {}),
        render: (value: unknown, record: Row) =>
          render ? (
            render(value, record)
          ) : (
            <FieldValue
              compact
              resource={resourceName}
              name={field}
              config={config}
              value={value}
              record={record}
            />
          ),
      };
    },
  );

  if (rowActions.length) {
    tableColumns.push({
      key: '__actions',
      title: <span style={VISUALLY_HIDDEN}>{t('common.actions')}</span>,
      fixed: 'right',
      width: 40 * rowActions.length + 16,
      align: 'end',
      render: (_: unknown, record: Row) => renderRowActions(record),
    });
  }

  // --- barre d'outils ---
  const exportFormats =
    props.exportFormats === false
      ? []
      : (props.exportFormats ??
        (listConfig.export === true
          ? ['csv', 'xlsx']
          : listConfig.export
            ? listConfig.export.formats
            : []));
  const toolbarActions =
    props.toolbarActions === false
      ? []
      : (props.toolbarActions ?? resource?.actions?.toolbar ?? ['export']);
  const exportColumns = columnConfigs.map(({ field, title }) => {
    const config: AnyField = definitions[field] ?? { type: 'text' };
    return {
      field,
      title: title !== undefined ? resolve(title) : text.label(field, config),
      config,
    };
  });
  const exporter = useExport({
    resource: resourceName,
    columns: exportColumns,
    filters,
    sorters,
    search,
  });
  const canExport =
    exportFormats.length > 0 && toolbarActions.includes('export') && can(resourceName, 'export');
  const activeFilters = Object.keys(state.filters).length + (state.search ? 1 : 0);

  const rowClick = props.rowClick ?? listConfig.rowClick ?? (pages.show ? 'show' : false);
  const onRowClick = (record: Row, event: MouseEvent) => {
    if ((event.target as HTMLElement).closest(INTERACTIVE)) return;
    if (typeof rowClick === 'function') return rowClick(record);
    if (rowClick && pages[rowClick] && can(resourceName, rowClick, record))
      go(pathTo(rowClick, record[idField] as Id)!);
  };

  // Filtres de la barre (et du tiroir mobile) : les champs filtrables, selon leur type.
  const hasFilters = Object.values(definitions).some((config) => config && filterKind(config));
  const filterBar = (
    <ResourceFilters
      key={JSON.stringify(state.filters)}
      resource={resourceName}
      definitions={definitions}
      vertical={cards}
      value={state.filters}
      onChange={(next) => {
        setFiltersOpen(false);
        setState({ ...state, filters: next, current: 1 });
      }}
    />
  );
  const sortOptions = columnConfigs.flatMap(({ field, title }) => {
    const config = definitions[field];
    if (!config?.sortable) return [];
    const label = title !== undefined ? resolve(title) : text.label(field, config);
    return [
      { value: `${field}:asc`, label: t('crud.table.sortAsc', { field: label }) },
      { value: `${field}:desc`, label: t('crud.table.sortDesc', { field: label }) },
    ];
  });
  const emptyState = (
    <Empty
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description={activeFilters ? t('crud.table.noResults') : t('states.emptyDescription')}
    />
  );

  if (list.isError && !list.data) {
    return (
      <Result
        status="warning"
        title={t('states.errorTitle')}
        subTitle={list.error.message}
        extra={<Button onClick={() => void list.refetch()}>{t('common.retry')}</Button>}
      />
    );
  }

  return (
    <Flex vertical gap={12}>
      <Flex justify="space-between" align="center" gap={8} wrap>
        <Flex gap={8} align="center" wrap style={{ flex: cards ? '1 1 100%' : undefined }}>
          {props.title}
          {searchFields.length ? (
            <Input.Search
              key={state.search}
              allowClear
              defaultValue={state.search}
              placeholder={t('crud.table.searchPlaceholder')}
              onSearch={(value) => setState({ ...state, search: value.trim(), current: 1 })}
              style={{ width: cards ? '100%' : 260, maxWidth: '100%' }}
            />
          ) : null}
          {cards && hasFilters ? (
            <Badge count={Object.keys(state.filters).length} size="small">
              <Button icon={<FilterOutlined />} onClick={() => setFiltersOpen(true)}>
                {t('crud.table.filters')}
              </Button>
            </Badge>
          ) : null}
          {cards && sortOptions.length ? (
            <Select
              aria-label={t('crud.table.sortBy')}
              placeholder={t('crud.table.sortBy')}
              allowClear
              value={state.sort ? `${state.sort.field}:${state.sort.order}` : undefined}
              options={sortOptions}
              onChange={(value?: string) => {
                const [field, order] = value ? value.split(':') : [];
                setState({
                  ...state,
                  current: 1,
                  sort: field ? { field, order: order === 'desc' ? 'desc' : 'asc' } : undefined,
                });
              }}
              style={{ minWidth: 180 }}
            />
          ) : null}
          {activeFilters ? (
            <Button
              type="link"
              onClick={() => setState({ ...state, filters: {}, search: '', current: 1 })}
            >
              {t('crud.table.clearFilters', { count: activeFilters })}
            </Button>
          ) : null}
        </Flex>
        <Flex gap={8} align="center">
          {columnSettings && allowedColumns.length > 1 ? (
            <Popover
              trigger="click"
              placement="bottomRight"
              title={t('crud.table.columns')}
              content={
                <Flex vertical gap={4}>
                  {allowedColumns.map((column) => (
                    <Checkbox
                      key={column.field}
                      checked={columnVisibility.isVisible(column.field)}
                      disabled={
                        columnVisibility.visible.length === 1 &&
                        columnVisibility.isVisible(column.field)
                      }
                      onChange={(event) =>
                        columnVisibility.toggle(column.field, event.target.checked)
                      }
                    >
                      {columnLabel(column)}
                    </Checkbox>
                  ))}
                  <Button
                    size="small"
                    type="link"
                    style={{ paddingInline: 0, alignSelf: 'flex-start' }}
                    onClick={columnVisibility.reset}
                  >
                    {t('crud.table.resetColumns')}
                  </Button>
                </Flex>
              }
            >
              <Tooltip title={t('crud.table.columns')}>
                <Button icon={<TableOutlined />} aria-label={t('crud.table.columns')} />
              </Tooltip>
            </Popover>
          ) : null}
          {toolbarActions.map((action) =>
            typeof action === 'string' ? null : (
              <Button
                key={action.key}
                icon={iconOf(action.icon)}
                onClick={() => action.onClick({ navigate: (to) => go(to), refresh })}
              >
                {actionLabel(action)}
              </Button>
            ),
          )}
          {canExport ? (
            exportFormats.length === 1 ? (
              <Button
                icon={<DownloadOutlined />}
                loading={exporter.exporting}
                onClick={() => void exporter.run(exportFormats[0]!)}
              >
                {t('common.export')}
              </Button>
            ) : (
              <Dropdown
                menu={{
                  items: exportFormats.map((format) => ({
                    key: format,
                    label: t(`crud.export.${format}`),
                  })),
                  onClick: ({ key }) => void exporter.run(key as 'csv' | 'xlsx'),
                }}
              >
                <Button icon={<DownloadOutlined />} loading={exporter.exporting}>
                  {t('common.export')}
                </Button>
              </Dropdown>
            )
          ) : null}
          <Tooltip title={t('crud.table.refresh')}>
            <Button
              icon={<ReloadOutlined />}
              aria-label={t('crud.table.refresh')}
              loading={list.isFetching && !list.isLoading}
              onClick={() => void refresh()}
            />
          </Tooltip>
        </Flex>
      </Flex>

      {props.filterBar && !cards && hasFilters ? (
        <div
          style={{
            padding: 12,
            borderRadius: 8,
            border: '1px solid var(--ant-color-border-secondary)',
          }}
        >
          {filterBar}
        </div>
      ) : null}
      {cards ? (
        <Drawer
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          title={t('crud.table.filters')}
          placement="bottom"
          size="auto"
          styles={{ body: { maxHeight: '75vh', overflow: 'auto' } }}
        >
          {filterBar}
        </Drawer>
      ) : null}

      {selected.length && allowedBulk.length ? (
        <Flex
          align="center"
          gap={12}
          wrap
          style={{
            padding: '8px 12px',
            borderRadius: 8,
            background: 'var(--ant-color-primary-bg)',
          }}
        >
          <Typography.Text strong>
            {t('crud.table.selected', { count: selected.length })}
          </Typography.Text>
          {allowedBulk.map((action) =>
            action === 'delete' ? (
              <Button
                key="delete"
                size="small"
                danger
                icon={<DeleteOutlined />}
                onClick={() => runBulk('delete')}
              >
                {t('common.delete')}
              </Button>
            ) : (
              <Button
                key={action.key}
                size="small"
                danger={action.danger}
                icon={iconOf(action.icon)}
                onClick={() => runBulk(action)}
              >
                {actionLabel(action)}
              </Button>
            ),
          )}
          <Button size="small" type="link" onClick={() => setSelected([])}>
            {t('crud.table.clearSelection')}
          </Button>
        </Flex>
      ) : null}

      <RelationLabelsProvider
        labels={relationLabels}
        loading={relationQueries.some((query) => query.isLoading)}
      >
        {cards ? (
          <Flex vertical gap={12}>
            <CardList
              resource={resourceName}
              rows={rows}
              idField={idField}
              definitions={definitions}
              columns={columnConfigs}
              title={(record) => recordLabel(resource, record)}
              actions={(record) => (rowActions.length ? renderRowActions(record) : null)}
              selected={allowedBulk.length ? selected : undefined}
              onSelect={
                allowedBulk.length
                  ? (record, checked) => {
                      const id = record[idField] as Id;
                      setSelected(
                        checked
                          ? [...selected, id]
                          : selected.filter((item) => String(item) !== String(id)),
                      );
                    }
                  : undefined
              }
              onCardClick={rowClick ? onRowClick : undefined}
              loading={list.isLoading || list.isFetching}
              empty={emptyState}
            />
            <Pagination
              align="center"
              simple
              current={state.current}
              pageSize={state.pageSize}
              total={list.data?.total ?? 0}
              hideOnSinglePage
              onChange={(current) => setState({ ...state, current })}
            />
          </Flex>
        ) : (
          <Table<Row>
            rowKey={(record) => String(record[idField])}
            size={props.size}
            columns={tableColumns}
            dataSource={rows}
            loading={list.isLoading || (list.isFetching && list.isPlaceholderData)}
            scroll={{ x: 'max-content' }}
            rowSelection={
              allowedBulk.length
                ? {
                    selectedRowKeys: selected.map(String),
                    onChange: (keys) =>
                      setSelected(
                        rows
                          .filter((row) => keys.includes(String(row[idField])))
                          .map((row) => row[idField] as Id),
                      ),
                    preserveSelectedRowKeys: false,
                  }
                : undefined
            }
            onRow={(record) => ({
              onClick: (event) => onRowClick(record, event),
              style: rowClick ? { cursor: 'pointer' } : undefined,
            })}
            locale={{ emptyText: emptyState }}
            pagination={{
              current: state.current,
              pageSize: state.pageSize,
              total: list.data?.total ?? 0,
              showSizeChanger: true,
              pageSizeOptions: [10, 20, 50, 100],
              showTotal: (total, range) =>
                t('crud.table.range', { from: range[0], to: range[1], total }),
              hideOnSinglePage: false,
            }}
            onChange={(pagination, tableFilters, sorter, extra) => {
              const single = Array.isArray(sorter) ? sorter[0] : sorter;
              const sort =
                single?.order && single.columnKey
                  ? {
                      field: String(single.columnKey),
                      order: single.order === 'ascend' ? ('asc' as const) : ('desc' as const),
                    }
                  : undefined;
              const paginating = extra.action === 'paginate';
              setState({
                ...state,
                current: paginating ? (pagination.current ?? 1) : 1,
                pageSize: pagination.pageSize ?? state.pageSize,
                sort: extra.action === 'sort' ? sort : state.sort,
                filters:
                  extra.action === 'filter' ? cleanFilterValues(tableFilters) : state.filters,
              });
            }}
          />
        )}
      </RelationLabelsProvider>
    </Flex>
  );
}
