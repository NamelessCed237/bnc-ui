import {
  type AnyResource,
  type Id,
  type ResourceFormState,
  useResourceForm,
  type UseResourceFormOptions,
  useResourceRegistry,
  useT,
} from '@bncui/core';
import { ScrollView, StyleSheet, View } from 'react-native';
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
import { Message } from '../screens/Message';

type Row = Record<string, unknown>;

export interface ResourceFormProps {
  /** Resource (nom ou définition). */
  resource: string | AnyResource;
  action: 'create' | 'edit';
  id?: Id;
  /** Valeurs de départ (création), ex. `{ categoryId: 3 }`. */
  initialValues?: Row;
  /** Après l'enregistrement. */
  onSaved?: (record: Row) => void;
  /** Affiche un bouton Annuler. */
  onCancel?: () => void;
}

/**
 * Formulaire de création ou d'édition d'une resource, avec chargement, validation, envoi et
 * messages. À placer dans un écran qui défile :
 * `<ResourceForm resource="products" action="create" onSaved={…} />`.
 */
export function ResourceForm(props: ResourceFormProps) {
  const registry = useResourceRegistry();
  const resource =
    typeof props.resource === 'string' ? registry.get(props.resource) : props.resource;
  if (!resource) throw new Error(`ResourceForm : resource « ${String(props.resource)} » inconnue.`);
  // Une autre resource ou un autre enregistrement repart d'un formulaire neuf.
  return (
    <ResourceFormInner
      key={`${resource.name}:${props.action}:${String(props.id)}`}
      {...props}
      resource={resource}
    />
  );
}

function ResourceFormInner({
  onCancel,
  ...options
}: ResourceFormProps & { resource: AnyResource }) {
  const form = useNativeForm(options);
  return <ResourceFormView form={form} resource={options.resource} onCancel={onCancel} />;
}

/** `useResourceForm` avec le message « Créé » ou « Modifié » après l'enregistrement. */
export function useNativeForm(options: UseResourceFormOptions) {
  const t = useT();
  const feedback = useFeedback();
  return useResourceForm({
    ...options,
    onSaved: (saved) => {
      feedback.notify(
        t(
          options.action === 'create' ? 'crud.notifications.created' : 'crud.notifications.updated',
        ),
      );
      options.onSaved?.(saved);
    },
  });
}

/** Affichage d'un formulaire : étapes, champs, erreurs, boutons. */
export function ResourceFormView({
  form,
  resource,
  onCancel,
  fullScreen,
}: {
  form: ResourceFormState;
  resource: AnyResource;
  onCancel?: () => void;
  /** Écran entier : les champs défilent, les boutons restent en bas. */
  fullScreen?: boolean;
}) {
  const t = useT();
  const theme = useTheme();
  if (form.loading) return <ActivityIndicator style={styles.loading} />;
  if (form.loadError)
    return <Message text={form.loadError.message || t('crud.notFoundSubtitle')} />;

  const group = form.groups[form.step];
  const steps = form.groups.length;
  const fields = (
    <>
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
    </>
  );

  return (
    <View style={fullScreen ? styles.screen : styles.inline}>
      {steps > 1 ? (
        <View style={[styles.steps, fullScreen && styles.screenSteps]}>
          <Text variant="labelLarge">
            {form.step + 1}/{steps}
            {group?.title ? ` · ${group.title}` : ''}
          </Text>
          <ProgressBar progress={(form.step + 1) / steps} />
        </View>
      ) : null}
      {fullScreen ? (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {fields}
        </ScrollView>
      ) : (
        <View style={styles.fields}>{fields}</View>
      )}
      <View
        style={[
          styles.footer,
          fullScreen && [
            styles.screenFooter,
            { borderTopColor: theme.colors.outlineVariant, backgroundColor: theme.colors.surface },
          ],
        ]}
      >
        <View style={styles.buttons}>
          {onCancel ? (
            <Button onPress={onCancel} disabled={form.submitting}>
              {t('common.cancel')}
            </Button>
          ) : null}
          {form.step > 0 ? (
            <Button mode="outlined" onPress={form.previous} disabled={form.submitting}>
              {t('crud.form.previous')}
            </Button>
          ) : null}
        </View>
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
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { margin: 48 },
  screen: { flex: 1 },
  inline: { gap: 12 },
  steps: { gap: 8 },
  screenSteps: { paddingHorizontal: 16, paddingTop: 12 },
  content: { padding: 16, gap: 8, paddingBottom: 32 },
  fields: { gap: 8 },
  formError: { fontSize: 14 },
  footer: { flexDirection: 'row', justifyContent: 'space-between' },
  screenFooter: { padding: 12, borderTopWidth: StyleSheet.hairlineWidth },
  buttons: { flexDirection: 'row', gap: 8 },
  reverse: { flexDirection: 'row-reverse' },
});
