import { useAuth, useOptionalBncConfig, useT } from '@bncui/core';
import { Redirect, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, Surface, Text, TextInput, useTheme } from 'react-native-paper';

export interface LoginScreenProps {
  /** Contenu sous le formulaire (ex. comptes de démo). */
  footer?: ReactNode;
  /** Où aller après la connexion. Défaut : '/'. */
  redirectTo?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Connexion par e-mail et mot de passe, via `authProvider.login`. */
export function LoginScreen({ footer, redirectTo = '/' }: LoginScreenProps) {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const appName = useOptionalBncConfig()?.app.name;
  const { status, enabled, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!enabled || status === 'authenticated') return <Redirect href={redirectTo as never} />;

  const emailError = !email
    ? t('auth.emailRequired')
    : !EMAIL.test(email)
      ? t('auth.emailInvalid')
      : null;
  const passwordError = password ? null : t('auth.passwordRequired');

  const submit = async () => {
    setTouched(true);
    if (emailError || passwordError) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await login({ email: email.trim(), password });
      if (result.success) router.replace((result.redirectTo ?? redirectTo) as never);
      else
        setError(
          result.error
            ? t(result.error, { defaultValue: result.error })
            : t('auth.invalidCredentials'),
        );
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('auth.invalidCredentials'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Surface style={styles.card} elevation={1}>
          <View style={styles.header}>
            {appName ? <Text variant="headlineSmall">{appName}</Text> : null}
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {t('auth.subtitle')}
            </Text>
          </View>
          <View>
            <TextInput
              mode="outlined"
              label={t('auth.email')}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="username"
              left={<TextInput.Icon icon="email-outline" />}
              error={touched && !!emailError}
            />
            <HelperText type="error" visible={touched && !!emailError}>
              {emailError}
            </HelperText>
          </View>
          <View>
            <TextInput
              mode="outlined"
              label={t('auth.password')}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoComplete="password"
              textContentType="password"
              onSubmitEditing={() => void submit()}
              left={<TextInput.Icon icon="lock-outline" />}
              right={
                <TextInput.Icon
                  icon={showPassword ? 'eye-off' : 'eye'}
                  onPress={() => setShowPassword(!showPassword)}
                />
              }
              error={touched && !!passwordError}
            />
            <HelperText type="error" visible={touched && !!passwordError}>
              {passwordError}
            </HelperText>
          </View>
          {error ? (
            <HelperText type="error" visible>
              {error}
            </HelperText>
          ) : null}
          <Button mode="contained" loading={submitting} disabled={submitting} onPress={submit}>
            {t('auth.submit')}
          </Button>
        </Surface>
        {footer}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: 16, gap: 16 },
  card: {
    padding: 20,
    borderRadius: 16,
    gap: 4,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  header: { gap: 4, marginBottom: 12 },
});
