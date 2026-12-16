import { AppstoreOutlined, ArrowLeftOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { Card, Col, Empty, Flex, Row, Typography, theme } from 'antd';
import { useAuth } from '../core/auth/AuthContext';
import { useAccess } from '../core/access/AccessContext';
import { useResourceLabel, useResourceRegistry } from '../core/resources/RegistryContext';
import { useLocale, useT } from '../i18n/I18nProvider';
import { useRouterAdapter } from '../router/RouterContext';

/** Accueil par défaut : message de bienvenue et raccourcis vers les resources accessibles. */
export function HomePage() {
  const { identity } = useAuth();
  const registry = useResourceRegistry();
  const { can } = useAccess();
  const label = useResourceLabel();
  const { Link } = useRouterAdapter();
  const { token } = theme.useToken();
  const t = useT();
  const { direction } = useLocale();
  const Arrow = direction === 'rtl' ? ArrowLeftOutlined : ArrowRightOutlined;

  const resources = registry.all.filter(
    (resource) => resource.pages.list && !resource.menu?.hidden && can(resource.name, 'list'),
  );

  return (
    <>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        {identity?.name ? t('home.welcome', { name: identity.name }) : t('home.welcomeAnonymous')}
      </Typography.Title>
      <Typography.Paragraph type="secondary">{t('home.subtitle')}</Typography.Paragraph>

      {resources.length === 0 ? (
        <Card>
          <Empty description={t('states.emptyDescription')} />
        </Card>
      ) : (
        <Row gutter={[16, 16]}>
          {resources.map((resource) => (
            <Col key={resource.name} xs={24} sm={12} lg={8} xl={6}>
              <Link to={resource.path} style={{ display: 'block' }}>
                <Card hoverable>
                  <Flex align="center" gap={16}>
                    <Flex
                      align="center"
                      justify="center"
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: token.borderRadiusLG,
                        background: token.colorPrimaryBg,
                        color: token.colorPrimary,
                        fontSize: 20,
                        flexShrink: 0,
                      }}
                    >
                      {resource.icon ?? <AppstoreOutlined />}
                    </Flex>
                    <Typography.Text strong style={{ flex: 1 }} ellipsis>
                      {label(resource)}
                    </Typography.Text>
                    <Arrow style={{ color: token.colorTextTertiary }} aria-label={t('home.open')} />
                  </Flex>
                </Card>
              </Link>
            </Col>
          ))}
        </Row>
      )}
    </>
  );
}
