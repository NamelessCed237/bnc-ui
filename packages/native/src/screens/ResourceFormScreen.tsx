import {
  type AnyResource,
  type Id,
  recordLabel,
  useCan,
  useOptionalResourceRegistry,
  useResourceForm,
  useT,
} from '@bncui/core';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Button,
  HelperText,
  ProgressBar,
  Text,
  useTheme,
} from 'react-native-paper';
import { useFeedback } from '../feedback';
import { FieldInput } from '../fields/FieldInput';
import { nativePath, parseParam, useExtraParams, useScreenHeader } from '../paths';
import { Message } from './Message';

type Row = Record<string, unknown>;

export interface ResourceFormScreenProps {
  action: 'create' | 'edit';
  /** Défaut : paramètres de route `resource` et `id`. */
  resource?: string;
  id?: Id;
  /** Après l'enregistrement. Défaut : la fiche (ou la liste si la resource n'a pas de fiche). */
  onSaved?: (record: Row) => void;
}

/**
 * Formulaire de création ou d'édition (fichiers `app/[resource]/create.tsx` et
 * `app/[resource]/[id]/edit.tsx`) : étapes, champs conditionnels, droits des rôles, validation,
 * erreurs du serveur. Les paramètres de route qui correspondent à un champ le préremplissent.
 */
export function ResourceFormScreen(props: ResourceFormScreenProps) {
  const params = useLocalSearchParams<{ resource?: string; id?: string }>();
  const name = props.resource ?? params.resource ?? '';
  const id = props.action === 'edit' ? (props.id ?? params.id) : undefined;
  const t = useT();
  const resource = useOptionalResourceRegistry()?.get(name);
  const allowed = useCan(name, props.action);
  if (!resource || !resource.pages[props.action] || (props.action === 'edit' && id === undefined)) {
    return <Message text={t('errors.notFoundTitle')} />;
  }
  if (!allowed) return <Message text={t('errors.forbiddenSubtitle')} />;
  return (
    <FormContent
      key={`${name}:${props.action}:${String(id)}`}
      {...props}
      resource={resource}
      id={id}
    />
  );
}

function FormContent({
  resource,
  action,
  id,
  onSaved,
}: Omit<ResourceFormScreenProps, 'resource'> & { resource: AnyResource }) {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const feedback = useFeedback();
  const extra = useExtraParams();
  const canShow = useCan(resource.name, 'show') && !!resource.pages.show;
  const extraKey = JSON.stringify(extra);
  const fieldDefs = resource.fields;
  const initialValues = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(JSON.parse(extraKey) as Record<string, string>)
          .filter(([key]) => key in (fieldDefs ?? {}))
          .map(([key, value]) => [key, parseParam(value)]),
      ),
    [extraKey, fieldDefs],
  );

  const form = useResourceForm({
    resource,
    action,
    id,
    initialValues,
    onSaved: (saved) => {
      feedback.notify(
        t(action === 'create' ? 'crud.notifications.created' : 'crud.notifications.updated'),
      );
      if (onSaved) return onSaved(saved);
      const savedId = saved?.[resource.idField] as Id | undefined;
      if (canShow && savedId !== undefined)
        router.replace(nativePath(resource.name, 'show', savedId) as never);
      else if (router.canGoBack()) router.back();
      else router.replace(nativePath(resource.name, 'list') as never);
    },
  });

  const title =
    action === 'create'
      ? t('crud.createTitle')
      : t('crud.editTitle', { title: form.record ? recordLabel(resource, form.record) : '' });
  useScreenHeader(title, {
    back:
      id !== undefined && canShow
        ? nativePath(resource.name, 'show', id)
        : nativePath(resource.name, 'list'),
  });

  if (form.loading) return <ActivityIndicator style={styles.loading} />;
  if (form.loadError)
    return <Message text={form.loadError.message || t('crud.notFoundSubtitle')} />;

  const group = form.groups[form.step];
  const steps = form.groups.length;

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {steps > 1 ? (
        <View style={styles.steps}>
          <Text variant="labelLarge">
            {form.step + 1}/{steps}
            {group?.title ? ` · ${group.title}` : ''}
          </Text>
          <ProgressBar progress={(form.step + 1) / steps} />
        </View>
      ) : null}
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {group?.entries.filter(form.visible).map((entry) => (
          <FieldInput
            key={entry.key}
            resource={resource.name}
            field={entry.key}
            config={entry.config}
            label={`${form.label(entry)}${entry.config.required ? ' *' : ''}`}
            placeholder={form.placeholder(entry)}
            help={form.help(entry)}
            value={form.values[entry.key]}
            onChange={(value) => form.setValue(entry.key, value)}
            disabled={form.readOnly(entry) || form.submitting}
            error={form.errors[entry.key]}
          />
        ))}
        {form.formError ? (
          <HelperText type="error" visible style={styles.formError}>
            {form.formError}
          </HelperText>
        ) : null}
      </ScrollView>
      <View
        style={[
          styles.footer,
          { borderTopColor: theme.colors.outlineVariant, backgroundColor: theme.colors.surface },
        ]}
      >
        {form.step > 0 ? (
          <Button mode="outlined" onPress={form.previous} disabled={form.submitting}>
            {t('crud.form.previous')}
          </Button>
        ) : (
          <View />
        )}
        {form.isLast ? (
          <Button
            mode="contained"
            icon="content-save"
            loading={form.submitting}
            disabled={form.submitting}
            onPress={() => void form.submit()}
          >
            {t('common.save')}
          </Button>
        ) : (
          <Button
            mode="contained"
            icon="arrow-right"
            contentStyle={styles.reverse}
            onPress={() => void form.next()}
          >
            {t('crud.form.next')}
          </Button>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  loading: { marginTop: 48 },
  steps: { paddingHorizontal: 16, paddingTop: 12, gap: 8 },
  content: { padding: 16, gap: 8, paddingBottom: 32 },
  formError: { fontSize: 14 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  reverse: { flexDirection: 'row-reverse' },
});
