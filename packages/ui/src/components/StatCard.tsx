import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons';
import { Card, Flex, Statistic, Typography, theme } from 'antd';
import type { ReactNode } from 'react';

export interface StatCardProps {
  title: ReactNode;
  value: number | string;
  /** Formatage de la valeur (ex. montant). Défaut : nombre localisé par antd. */
  formatter?: (value: number | string) => ReactNode;
  prefix?: ReactNode;
  suffix?: ReactNode;
  icon?: ReactNode;
  /** Évolution en %, positive ou négative. */
  trend?: number;
  /** Texte sous la valeur (ex. « vs mois dernier »). */
  description?: ReactNode;
  loading?: boolean;
}

/** Indicateur clé : titre, valeur, évolution. */
export function StatCard({
  title,
  value,
  formatter,
  prefix,
  suffix,
  icon,
  trend,
  description,
  loading,
}: StatCardProps) {
  const { token } = theme.useToken();
  const up = trend !== undefined && trend >= 0;
  return (
    <Card loading={loading} style={{ height: '100%' }}>
      <Flex justify="space-between" align="flex-start" gap={12}>
        <Statistic
          title={title}
          value={value}
          prefix={prefix}
          suffix={suffix}
          formatter={formatter ? (raw) => formatter(raw as number | string) : undefined}
        />
        {icon ? (
          <Flex
            align="center"
            justify="center"
            style={{
              width: 40,
              height: 40,
              borderRadius: token.borderRadiusLG,
              background: token.colorPrimaryBg,
              color: token.colorPrimary,
              fontSize: 18,
              flexShrink: 0,
            }}
          >
            {icon}
          </Flex>
        ) : null}
      </Flex>
      {trend !== undefined || description ? (
        <Flex gap={6} align="center" style={{ marginTop: 8 }}>
          {trend !== undefined ? (
            <Typography.Text style={{ color: up ? token.colorSuccess : token.colorError }}>
              {up ? <ArrowUpOutlined /> : <ArrowDownOutlined />} {Math.abs(trend).toLocaleString()}{' '}
              %
            </Typography.Text>
          ) : null}
          {description ? <Typography.Text type="secondary">{description}</Typography.Text> : null}
        </Flex>
      ) : null}
    </Card>
  );
}
