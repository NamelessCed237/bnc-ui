import { DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { App, Button, Card, Flex, Popconfirm, Result, Skeleton } from 'antd';
import { DataTable } from '../../components/DataTable/DataTable';
import { ResourceDetails } from '../../components/ResourceComponents';
import { PageHeader } from '../../components/PageHeader';
import { useCanFn } from '../../core/access/AccessContext';
import {
  useResourceLabel,
  useResourcePage,
  useResourceRegistry,
} from '../../core/resources/RegistryContext';
import type { Id } from '../../core/resources/types';
import { useResolveText } from '../../core/text';
import { useDelete, useOne } from '../../data/hooks';
import { recordLabel } from '../../fields/helpers';
import { useT } from '../../i18n/I18nProvider';
import { useRouterAdapter } from '../../router/RouterContext';
import { showConfigOf, useGoBack, usePaths } from './shared';

type Row = Record<string, unknown>;

/** Fiche détail générée : champs de l'enregistrement, actions, et relations `hasMany` en tableaux. */
export function ShowPage() {
  const { resource } = useResourcePage();
  const registry = useResourceRegistry();
  const router = useRouterAdapter();
  const navigate = router.useNavigate();
  const { pathname, search } = router.useLocation();
  const { id } = router.useParams();
  const t = useT();
  const resolve = useResolveText();
  const label = useResourceLabel()(resource);
  const can = useCanFn();
  const { message } = App.useApp();
  const paths = usePaths(resource);
  const goBack = useGoBack(paths.list);
  const config = showConfigOf(resource);
  const record = useOne<Row>({ resource: resource.name, id });
  const remove = useDelete();

  if (record.isLoading) return <Skeleton active paragraph={{ rows: 8 }} />;
  if (record.isError || !record.data) {
    return (
      <Result
        status="404"
        title={t('crud.notFoundTitle')}
        subTitle={record.error?.message ?? t('crud.notFoundSubtitle')}
        extra={<Button onClick={() => navigate(paths.list)}>{t('common.back')}</Button>}
      />
    );
  }

  const data = record.data;
  const hasMany =
    config.relations === false
      ? []
      : Object.entries(resource.relations ?? {}).filter(
          ([name, relation]) =>
            relation.type === 'hasMany' &&
            (!config.relations || config.relations.includes(name)) &&
            registry.get(relation.resource) &&
            can(relation.resource, 'list'),
        );

  const extra = (
    <Flex gap={8}>
      {resource.pages.edit && can(resource.name, 'edit', data) ? (
        <Button
          type="primary"
          icon={<EditOutlined />}
          onClick={() => navigate(paths.edit(id!), { state: { from: `${pathname}${search}` } })}
        >
          {t('common.edit')}
        </Button>
      ) : null}
      {can(resource.name, 'delete', data) ? (
        <Popconfirm
          title={t('crud.confirm.deleteTitle')}
          description={t('crud.confirm.deleteOne', { title: recordLabel(resource, data) })}
          okText={t('common.delete')}
          cancelText={t('common.cancel')}
          okButtonProps={{ danger: true }}
          onConfirm={async () => {
            try {
              await remove.mutateAsync({ resource: resource.name, id: id as Id });
              message.success(t('crud.notifications.deleted'));
              goBack(paths.list);
            } catch (error) {
              message.error(error instanceof Error ? error.message : t('states.errorTitle'));
            }
          }}
        >
          <Button danger icon={<DeleteOutlined />}>
            {t('common.delete')}
          </Button>
        </Popconfirm>
      ) : null}
    </Flex>
  );

  return (
    <>
      <PageHeader
        title={recordLabel(resource, data)}
        subtitle={label}
        extra={extra}
        backTo={paths.list}
      />
      <Flex vertical gap={16}>
        <Card>
          <ResourceDetails
            resource={resource.name}
            record={data}
            fields={config.fields}
            columns={config.columns}
          />
        </Card>
        {hasMany.map(([name, relation]) => {
          const related = registry.get(relation.resource)!;
          return (
            <Card
              key={name}
              title={
                relation.label
                  ? resolve(relation.label)
                  : t(`resources.${related.name}.label`, { defaultValue: related.name })
              }
              styles={{ body: { padding: 16 } }}
            >
              <DataTable
                resource={related.name}
                permanentFilters={[
                  { field: relation.foreignKey, operator: 'eq', value: data[resource.idField] },
                ]}
                hiddenColumns={[relation.foreignKey]}
                size="small"
              />
            </Card>
          );
        })}
      </Flex>
    </>
  );
}
