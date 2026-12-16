import { Button, Result } from 'antd';
import { useT } from '../i18n/I18nProvider';
import { useRouterAdapter } from '../router/RouterContext';

function BackHome() {
  const t = useT();
  const navigate = useRouterAdapter().useNavigate();
  return (
    <Button type="primary" onClick={() => navigate('/')}>
      {t('errors.backHome')}
    </Button>
  );
}

export function NotFoundPage() {
  const t = useT();
  return (
    <Result
      status="404"
      title={t('errors.notFoundTitle')}
      subTitle={t('errors.notFoundSubtitle')}
      extra={<BackHome />}
    />
  );
}

export function ForbiddenPage() {
  const t = useT();
  return (
    <Result
      status="403"
      title={t('errors.forbiddenTitle')}
      subTitle={t('errors.forbiddenSubtitle')}
      extra={<BackHome />}
    />
  );
}
