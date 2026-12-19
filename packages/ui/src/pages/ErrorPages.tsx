import { Button, Result } from 'antd';
import { useRouterAdapter, useT } from '@bncui/core';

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
