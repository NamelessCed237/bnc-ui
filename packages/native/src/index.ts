// @bncui/native : rendu mobile (React Native, Expo Router, React Native Paper) de bnc-ui.
// Tout le cœur partagé avec le web (resources, données, auth, permissions, i18n) vient de
// @bncui/core et reste importable depuis '@bncui/native'.
// Le layout à tiroir est importé à part : '@bncui/native/drawer'.
export * from '@bncui/core';

export { BncNativeApp, type BncNativeAppProps } from './BncNativeApp';
export { defineNativeConfig, type BncNativeConfig } from './config';
export { FeedbackProvider, useFeedback, type Feedback } from './feedback';
export { nativePath, parseParam, withQuery } from './routes';
export { useExtraParams, useScreenHeader } from './paths';
export { useNativeActions } from './crud/useNativeActions';
export { FieldValue, RelationText, type FieldValueProps } from './fields/FieldValue';
export { FieldInput, type FieldInputProps } from './fields/FieldInput';
export { OptionPicker, type OptionPickerProps, type PickerOption } from './fields/OptionPicker';
export { nativeI18nPlatform, needsRestartForDirection } from './i18n';
export { iconName } from './icons';
export { Splash } from './Splash';
export { createNativeStorage, nativeStorage, type NativeStorage } from './storage';
export { buildPaperTheme, type NativeThemeOptions, type ThemeMode } from './theme';
export { NativeThemeProvider, useThemeMode } from './ThemeProvider';

// Balises pour les écrans écrits à la main : mêmes noms et props principales que dans @bncui/ui
export { ResourceDetails, type ResourceDetailsProps } from './components/ResourceDetails';
export { ResourceForm, type ResourceFormProps } from './components/ResourceForm';
export { ResourceSelect, type ResourceSelectProps } from './components/ResourceSelect';
export { ResourceStat, type ResourceStatProps } from './components/ResourceStat';
export { ResourceTable, type ResourceTableProps } from './components/ResourceTable';
export { ResourceValue, type ResourceValueProps } from './components/ResourceValue';
export { PaymentButton, type PaymentButtonProps } from './components/PaymentButton';
export { ThemeCustomizer } from './components/ThemeCustomizer';
export { StatCard, type StatCardProps } from './components/StatCard';

// Écrans
export { HomeScreen, type HomeScreenProps } from './screens/HomeScreen';
export { LoginScreen, type LoginScreenProps } from './screens/LoginScreen';
export { ResourceListScreen, type ResourceListScreenProps } from './screens/ResourceListScreen';
export { ResourceShowScreen, type ResourceShowScreenProps } from './screens/ResourceShowScreen';
export { ResourceFormScreen, type ResourceFormScreenProps } from './screens/ResourceFormScreen';
export { Message } from './screens/Message';
export { SettingsScreen } from './screens/SettingsScreen';
