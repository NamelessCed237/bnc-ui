import {
  type AnyResource,
  type Id,
  recordLabel,
  useCan,
  useOptionalResourceRegistry,
  useT,
} from '@bncui/core';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { useTheme } from 'react-native-paper';
import { ResourceFormView, useNativeForm } from '../components/ResourceForm';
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

  const form = useNativeForm({
    resource,
    action,
    id,
    initialValues,
    onSaved: (saved) => {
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

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ResourceFormView form={form} resource={resource} fullScreen />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
