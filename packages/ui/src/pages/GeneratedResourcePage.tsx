import { EditOutlined, EyeOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Card, Result } from 'antd';
import { PageHeader } from '../components/PageHeader';
import { useCan } from '../core/access/AccessContext';
import {
  useResourceLabel,
  useResourceNavigation,
  useResourcePage,
} from '../core/resources/RegistryContext';
import { useT } from '../i18n/I18nProvider';
import { useRouterAdapter } from '../router/RouterContext';

/**
 * Page générée à partir de la config de la resource.
 * Phase 2 : en-tête et navigation. Le DataTable et le FormBuilder arrivent en phase 3.
 */
export function GeneratedResourcePage() {
  const { resource, action } = useResourcePage();
  const label = useResourceLabel()(resource);
  const paths = useResourceNavigation();
  const router = useRouterAdapter();
  const navigate = router.useNavigate();
  const { id } = router.useParams();
  const t = useT();
  const canCreate = useCan(resource.name, 'create');
  const canEdit = useCan(resource.name, 'edit');

  const title = action === 'list' ? label : t(`crud.${action}`, { id, resource: label });

  const extra =
    action === 'list' && resource.pages.create && canCreate ? (
      <Button
        type="primary"
        icon={<PlusOutlined />}
        onClick={() => navigate(paths.create(resource.name))}
      >
        {t('common.create')}
      </Button>
    ) : action === 'show' && resource.pages.edit && canEdit && id ? (
      <Button icon={<EditOutlined />} onClick={() => navigate(paths.edit(resource.name, id))}>
        {t('common.edit')}
      </Button>
    ) : null;

  return (
    <>
      <PageHeader
        title={title}
        extra={extra}
        backTo={action === 'list' ? undefined : paths.list(resource.name)}
      />
      <Card>
        <Result
          icon={<EyeOutlined />}
          title={t('crud.pendingTitle')}
          subTitle={t('crud.pendingDescription')}
        />
      </Card>
    </>
  );
}
