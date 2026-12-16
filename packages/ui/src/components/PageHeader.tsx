import { ArrowLeftOutlined } from '@ant-design/icons';
import { Button, Flex, Typography } from 'antd';
import type { ReactNode } from 'react';
import { useT } from '../i18n/I18nProvider';
import { useRouterAdapter } from '../router/RouterContext';

export interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Boutons à droite du titre. */
  extra?: ReactNode;
  /** URL du bouton retour. */
  backTo?: string;
}

export function PageHeader({ title, subtitle, extra, backTo }: PageHeaderProps) {
  const t = useT();
  const navigate = useRouterAdapter().useNavigate();
  return (
    <Flex align="center" justify="space-between" gap={16} wrap style={{ marginBottom: 24 }}>
      <Flex align="center" gap={12}>
        {backTo && (
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            aria-label={t('common.back')}
            onClick={() => navigate(backTo)}
          />
        )}
        <div>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {title}
          </Typography.Title>
          {subtitle && <Typography.Text type="secondary">{subtitle}</Typography.Text>}
        </div>
      </Flex>
      {extra && <Flex gap={8}>{extra}</Flex>}
    </Flex>
  );
}
