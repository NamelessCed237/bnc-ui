import { LoginPage, useT } from '@bncui/ui';
import { Alert, Tag, Typography } from 'antd';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from 'demo-shared';

/** Page de connexion du package, complétée par la liste des comptes de démo. */
export function DemoLogin() {
  const t = useT();
  return (
    <LoginPage
      extra={
        <Alert
          type="info"
          title={t('app.login.demoAccounts')}
          description={
            <>
              {DEMO_ACCOUNTS.map(({ email, role }) => (
                <div key={email}>
                  <Typography.Text copyable>{email}</Typography.Text> <Tag>{role}</Tag>
                </div>
              ))}
              <Typography.Text type="secondary">
                {t('app.login.password')} <Typography.Text code>{DEMO_PASSWORD}</Typography.Text>
              </Typography.Text>
            </>
          }
        />
      }
    />
  );
}
