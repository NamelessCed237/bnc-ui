import { Flex, Spin } from 'antd';
import { useT } from '../i18n/I18nProvider';

export function FullPageSpin() {
  const t = useT();
  return (
    <Flex align="center" justify="center" style={{ minHeight: '60vh' }}>
      <Spin size="large" aria-label={t('common.loading')} />
    </Flex>
  );
}
