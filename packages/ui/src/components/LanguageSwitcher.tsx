import { GlobalOutlined } from '@ant-design/icons';
import { Select } from 'antd';
import { useState, type CSSProperties } from 'react';
import { useLocale, useT } from '../i18n/I18nProvider';

export interface LanguageSwitcherProps {
  size?: 'small' | 'middle' | 'large';
  style?: CSSProperties;
}

export function LanguageSwitcher({ size, style }: LanguageSwitcherProps) {
  const { locale, locales, setLocale } = useLocale();
  const t = useT();
  const [loading, setLoading] = useState(false);

  const onChange = async (code: string) => {
    setLoading(true);
    try {
      await setLocale(code);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Select
      aria-label={t('language.label')}
      size={size}
      style={{ minWidth: 130, ...style }}
      value={locale}
      loading={loading}
      onChange={onChange}
      prefix={<GlobalOutlined />}
      options={locales.map(({ code, label }) => ({ value: code, label }))}
      popupMatchSelectWidth={false}
    />
  );
}
