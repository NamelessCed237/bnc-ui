import { Card, Flex, Typography } from 'antd';
import type { ReactNode } from 'react';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { PageHeader } from '../components/PageHeader';
import { ThemeCustomizer } from '../components/ThemeCustomizer';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { useT } from '@bncui/core';
import { useThemeMode } from '../theme/ThemeProvider';

function SettingRow({
  title,
  description,
  control,
}: {
  title: string;
  description: string;
  control: ReactNode;
}) {
  return (
    <Flex justify="space-between" align="center" gap={16} wrap>
      <div>
        <Typography.Text strong>{title}</Typography.Text>
        <br />
        <Typography.Text type="secondary">{description}</Typography.Text>
      </div>
      {control}
    </Flex>
  );
}

export function SettingsPage() {
  const t = useT();
  const { userColors } = useThemeMode();
  return (
    <>
      <PageHeader title={t('settings.title')} />
      <Flex vertical gap={16} style={{ maxWidth: 720 }}>
        <Card>
          <SettingRow
            title={t('settings.appearance')}
            description={t('settings.appearanceDescription')}
            control={<ThemeSwitcher variant="labels" />}
          />
        </Card>
        {userColors ? (
          <Card>
            <Typography.Text strong>{t('theme.colors')}</Typography.Text>
            <Typography.Paragraph type="secondary">
              {t('theme.colorsDescription')}
            </Typography.Paragraph>
            <ThemeCustomizer />
          </Card>
        ) : null}
        <Card>
          <SettingRow
            title={t('settings.language')}
            description={t('settings.languageDescription')}
            control={<LanguageSwitcher />}
          />
        </Card>
      </Flex>
    </>
  );
}
