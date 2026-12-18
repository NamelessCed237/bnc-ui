// @bnc/native : rendu mobile (React Native, Expo Router, React Native Paper) de bnc-ui.
// Tout le cœur partagé avec le web (resources, données, auth, permissions, i18n) vient de
// @bnc/core et reste importable depuis '@bnc/native'.
// Le layout à tiroir est importé à part : '@bnc/native/drawer'.
export * from '@bnc/core';

export { BncNativeApp, type BncNativeAppProps } from './BncNativeApp';
export { defineNativeConfig, type BncNativeConfig } from './config';
export { nativeI18nPlatform, needsRestartForDirection } from './i18n';
export { iconName } from './icons';
export { Splash } from './Splash';
export { createNativeStorage, nativeStorage, type NativeStorage } from './storage';
export { buildPaperTheme, type NativeThemeOptions, type ThemeMode } from './theme';
export { NativeThemeProvider, useThemeMode } from './ThemeProvider';

// Écrans
export { HomeScreen } from './screens/HomeScreen';
export { LoginScreen, type LoginScreenProps } from './screens/LoginScreen';
export { ResourceListScreen, type ResourceListScreenProps } from './screens/ResourceListScreen';
export { SettingsScreen } from './screens/SettingsScreen';
