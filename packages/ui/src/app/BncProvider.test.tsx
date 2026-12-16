import { act, render, screen, waitFor } from '@testing-library/react';
import { DatePicker } from 'antd';
import { describe, expect, it } from 'vitest';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { useLocale, useT } from '../i18n/I18nProvider';
import { useThemeMode } from '../theme/ThemeProvider';
import { BncProvider } from './BncProvider';
import { defineConfig } from './config';

const config = defineConfig({
  app: { name: 'Test' },
  theme: { primaryColor: '#7c3aed', defaultMode: 'light' },
  i18n: { defaultLocale: 'fr', detectBrowserLocale: false },
});

function Probe() {
  const t = useT();
  const { setLocale } = useLocale();
  const { setMode, resolvedMode } = useThemeMode();
  return (
    <div>
      <span data-testid="text">{t('common.save')}</span>
      <span data-testid="mode">{resolvedMode}</span>
      <button onClick={() => void setLocale('en')}>to-en</button>
      <button onClick={() => setMode('dark')}>to-dark</button>
      <DatePicker open={false} />
    </div>
  );
}

describe('BncProvider', () => {
  it('rend les sélecteurs et bascule langue et thème ensemble', async () => {
    render(
      <BncProvider config={config}>
        <ThemeSwitcher />
        <LanguageSwitcher />
        <Probe />
      </BncProvider>,
    );
    expect(screen.getByTestId('text').textContent).toBe('Enregistrer');
    // La locale antd suit : placeholder du DatePicker en français.
    expect(screen.getByPlaceholderText('Sélectionner une date')).toBeTruthy();

    act(() => screen.getByText('to-en').click());
    await waitFor(() => expect(screen.getByTestId('text').textContent).toBe('Save'));
    expect(screen.getByPlaceholderText('Select date')).toBeTruthy();

    act(() => screen.getByText('to-dark').click());
    expect(screen.getByTestId('mode').textContent).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });
});
