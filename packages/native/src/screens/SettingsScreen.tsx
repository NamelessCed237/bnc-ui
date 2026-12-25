import { useLocale, useT } from '@bncui/core';
import { ScrollView, StyleSheet } from 'react-native';
import { Card, HelperText, RadioButton, SegmentedButtons, useTheme } from 'react-native-paper';
import { ThemeCustomizer } from '../components/ThemeCustomizer';
import { needsRestartForDirection } from '../i18n';
import type { ThemeMode } from '../theme';
import { useThemeMode } from '../ThemeProvider';

/** Paramètres : thème et langue, mémorisés sur l'appareil. */
export function SettingsScreen() {
  const t = useT();
  const theme = useTheme();
  const { mode, setMode, userColors } = useThemeMode();
  const { locale, locales, direction, setLocale } = useLocale();

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}
    >
      <Card mode="contained">
        <Card.Title
          title={t('settings.appearance')}
          subtitle={t('settings.appearanceDescription')}
        />
        <Card.Content>
          <SegmentedButtons
            value={mode}
            onValueChange={(value) => setMode(value as ThemeMode)}
            buttons={[
              { value: 'light', label: t('theme.light'), icon: 'white-balance-sunny' },
              { value: 'dark', label: t('theme.dark'), icon: 'weather-night' },
              { value: 'system', label: t('theme.system'), icon: 'cellphone' },
            ]}
          />
        </Card.Content>
      </Card>
      {userColors ? (
        <Card mode="contained">
          <Card.Title
            title={t('theme.colors')}
            subtitle={t('theme.colorsDescription')}
            subtitleNumberOfLines={3}
            style={styles.longTitle}
          />
          <Card.Content>
            <ThemeCustomizer />
          </Card.Content>
        </Card>
      ) : null}
      <Card mode="contained">
        <Card.Title title={t('settings.language')} subtitle={t('settings.languageDescription')} />
        <Card.Content>
          <RadioButton.Group value={locale} onValueChange={(code) => void setLocale(code)}>
            {locales.map((item) => (
              <RadioButton.Item key={item.code} value={item.code} label={item.label} />
            ))}
          </RadioButton.Group>
          {needsRestartForDirection(direction) ? (
            <HelperText type="info" visible>
              {t('settings.restartForDirection')}
            </HelperText>
          ) : null}
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  // Le sous-titre tient sur plusieurs lignes : la hauteur fixe de Card.Title ne suffit pas.
  longTitle: { paddingVertical: 12 },
});
