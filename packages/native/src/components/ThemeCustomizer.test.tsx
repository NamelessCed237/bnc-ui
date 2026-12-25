import { memoryStorage } from '@bncui/core';
import { fireEvent, render, screen } from '@testing-library/react';
import { Text } from 'react-native';
import { useTheme } from 'react-native-paper';
import { describe, expect, it } from 'vitest';
import { BncNativeApp } from '../BncNativeApp';
import { defineNativeConfig, type BncNativeConfig } from '../config';
import { SettingsScreen } from '../screens/SettingsScreen';

function Colors() {
  const { colors } = useTheme();
  return <Text testID="colors">{`${colors.primary} ${colors.secondary}`}</Text>;
}

function show(theme: BncNativeConfig['theme'] = {}, storage = memoryStorage()) {
  const config = defineNativeConfig({
    app: { name: 'Test' },
    storage,
    theme: { defaultMode: 'light', ...theme },
    i18n: { defaultLocale: 'en' },
  });
  render(
    <BncNativeApp config={config}>
      <SettingsScreen />
      <Colors />
    </BncNativeApp>,
  );
  return storage;
}
const colors = () => screen.getByTestId('colors').textContent;

describe('ThemeCustomizer mobile', () => {
  it('applique un thème, puis une couleur de la palette, et mémorise', async () => {
    const storage = show();
    fireEvent.click(await screen.findByText('Forest'));
    expect(colors()).toBe('#16a34a #b98504');
    fireEvent.click(screen.getByText('Secondary'));
    fireEvent.click(screen.getByRole('button', { name: 'Teal' }));
    expect(colors()).toBe('#16a34a #0d9488');
    expect(JSON.parse(storage.getItem('bnc-theme-colors')!)).toEqual({
      primary: '#16a34a',
      secondary: '#0d9488',
    });
  });

  it('accepte un code couleur et signale un code invalide', async () => {
    show();
    const input = await screen.findByLabelText('Color code');
    fireEvent.change(input, { target: { value: '#12' } });
    expect(screen.getByText(/Invalid color code/)).toBeTruthy();
    fireEvent.change(input, { target: { value: '#AA3355' } });
    expect(screen.queryByText(/Invalid color code/)).toBeNull();
    expect(colors()).toMatch(/^#aa3355 /);
  });

  it('disparaît avec userColors: false', async () => {
    show(
      { primaryColor: '#4f46e5', userColors: false },
      memoryStorage({ 'bnc-theme-colors': '{"primary":"#dc2626"}' }),
    );
    expect(await screen.findByText('Language')).toBeTruthy();
    expect(screen.queryByText('Generate a theme')).toBeNull();
    expect(colors()).toMatch(/^#4f46e5 /);
  });
});
