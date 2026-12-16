import { PlusOutlined } from '@ant-design/icons';
import { Button, Card } from 'antd';
import { DataTable } from '../../components/DataTable/DataTable';
import { PageHeader } from '../../components/PageHeader';
import { useCan } from '../../core/access/AccessContext';
import { useResourceLabel, useResourcePage } from '../../core/resources/RegistryContext';
import { useT } from '../../i18n/I18nProvider';
import { useRouterAdapter } from '../../router/RouterContext';
import { usePaths } from './shared';

/** Liste générée : en-tête avec bouton Créer, puis le DataTable de la resource (état dans l'URL). */
export function ListPage() {
  const { resource } = useResourcePage();
  const label = useResourceLabel()(resource);
  const t = useT();
  const paths = usePaths(resource);
  const router = useRouterAdapter();
  const navigate = router.useNavigate();
  const { pathname, search } = router.useLocation();
  const canCreate = useCan(resource.name, 'create');
  const toolbar = resource.actions?.toolbar ?? ['create', 'export'];

  const create =
    resource.pages.create && canCreate && toolbar.includes('create') ? (
      <Button
        type="primary"
        icon={<PlusOutlined />}
        onClick={() => navigate(paths.create, { state: { from: `${pathname}${search}` } })}
      >
        {t('common.create')}
      </Button>
    ) : null;

  return (
    <>
      <PageHeader title={label} extra={create} />
      <Card styles={{ body: { padding: 16 } }}>
        <DataTable resource={resource.name} syncWithUrl />
      </Card>
    </>
  );
}
