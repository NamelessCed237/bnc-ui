import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Checkbox, Flex, Form, Input, Typography, theme } from 'antd';
import { useState, type ReactNode } from 'react';
import { useBncConfig } from '../app/BncProvider';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { useAuth } from '../core/auth/AuthContext';
import { useT } from '../i18n/I18nProvider';
import { useRouterAdapter } from '../router/RouterContext';

export interface LoginFormValues {
  email: string;
  password: string;
  remember: boolean;
}

export interface LoginPageProps {
  /** Contenu ajouté sous le formulaire (lien d'inscription, comptes de démo…). */
  extra?: ReactNode;
}

function redirectTarget(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === 'string' && from.startsWith('/') && !from.startsWith('/login')
    ? from
    : '/';
}

/** Page de connexion e-mail / mot de passe. Les valeurs sont transmises telles quelles à authProvider.login. */
export function LoginPage({ extra }: LoginPageProps) {
  const { app } = useBncConfig();
  const { login, status } = useAuth();
  const router = useRouterAdapter();
  const location = router.useLocation();
  const navigate = router.useNavigate();
  const t = useT();
  const { token } = theme.useToken();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (status === 'authenticated') {
    return <router.Navigate to={redirectTarget(location.state)} replace />;
  }

  const onFinish = async (values: LoginFormValues) => {
    setSubmitting(true);
    setError(null);
    try {
      const result = await login({ ...values });
      if (result.success) {
        navigate(result.redirectTo ?? redirectTarget(location.state), { replace: true });
      } else {
        setError(
          result.error
            ? t(result.error, { defaultValue: result.error })
            : t('auth.invalidCredentials'),
        );
      }
    } catch {
      setError(t('states.errorTitle'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Flex vertical style={{ minHeight: '100vh', background: token.colorBgLayout }}>
      <Flex justify="flex-end" gap={8} style={{ padding: 16 }}>
        <ThemeSwitcher size="small" />
        <LanguageSwitcher size="small" />
      </Flex>
      <Flex flex={1} align="center" justify="center" style={{ padding: 16 }}>
        <Card style={{ width: '100%', maxWidth: 400 }} styles={{ body: { padding: 32 } }}>
          <Flex vertical align="center" gap={4} style={{ marginBottom: 24 }}>
            {app.logo && <img src={app.logo} alt="" width={48} height={48} />}
            <Typography.Title level={3} style={{ margin: '12px 0 0' }}>
              {app.name}
            </Typography.Title>
            <Typography.Text type="secondary">{t('auth.subtitle')}</Typography.Text>
          </Flex>

          {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

          <Form<LoginFormValues>
            layout="vertical"
            requiredMark={false}
            initialValues={{ remember: true }}
            onFinish={onFinish}
          >
            <Form.Item
              name="email"
              label={t('auth.email')}
              rules={[
                { required: true, message: t('auth.emailRequired') },
                { type: 'email', message: t('auth.emailInvalid') },
              ]}
            >
              <Input prefix={<MailOutlined />} autoComplete="username" size="large" />
            </Form.Item>
            <Form.Item
              name="password"
              label={t('auth.password')}
              rules={[{ required: true, message: t('auth.passwordRequired') }]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                autoComplete="current-password"
                size="large"
              />
            </Form.Item>
            <Form.Item name="remember" valuePropName="checked">
              <Checkbox>{t('auth.remember')}</Checkbox>
            </Form.Item>
            <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
              {t('auth.submit')}
            </Button>
          </Form>

          {extra && <div style={{ marginTop: 24 }}>{extra}</div>}
        </Card>
      </Flex>
    </Flex>
  );
}
