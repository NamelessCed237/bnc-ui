import { useCallback, useMemo, useState } from 'react';
import { formConfigOf } from '../crud/shared';
import { useCreate, useOne, useUpdate } from '../data/hooks';
import { isHttpError, type Id } from '../data/types';
import { useFieldAccess, useVisibleFields } from '../fields/access';
import { pickFields, useFieldText, type AnyField, type FieldEntry } from '../fields/helpers';
import { useT } from '../i18n/I18nProvider';
import type { AnyResource } from '../resources/registry';
import { humanize, useResolveText, type I18nText } from '../text';
import { schemaErrors, validateField } from './validation';

type Row = Record<string, unknown>;

export interface FormGroup {
  title?: string;
  entries: FieldEntry[];
}

export interface UseResourceFormOptions {
  resource: AnyResource;
  action: 'create' | 'edit';
  /** Enregistrement modifié (édition). */
  id?: Id;
  /** Valeurs de départ ajoutées (création), ex. la catégorie depuis sa fiche. */
  initialValues?: Row;
  /** Après l'enregistrement. */
  onSaved?: (record: Row) => void;
}

const isVisible = (config: AnyField, values: Row) =>
  !config.visibleWhen || config.visibleWhen(values);

/**
 * Formulaire d'une resource sans interface : champs (étapes, champs conditionnels, droits des
 * rôles), valeurs, validation par champ et par schéma, envoi, erreurs du serveur.
 * Chaque plateforme n'a plus qu'à afficher `groups` et brancher `setValue`.
 */
export function useResourceForm({
  resource,
  action,
  id,
  initialValues,
  onSaved,
}: UseResourceFormOptions) {
  const t = useT();
  const resolve = useResolveText();
  const text = useFieldText(resource.name);
  const config = formConfigOf(resource, action);
  const record = useOne<Row>({
    resource: resource.name,
    id,
    enabled: action === 'edit' && id !== undefined,
  });
  const create = useCreate<Row>();
  const update = useUpdate<Row>();
  const access = useFieldAccess();
  const current = action === 'edit' ? record.data : undefined;
  const definitions = useVisibleFields(
    (resource.fields ?? {}) as Record<string, AnyField>,
    current,
  );

  const stepTitle = useCallback(
    (title: I18nText | undefined) =>
      title === undefined
        ? undefined
        : typeof title === 'string' && !title.includes('.')
          ? t(`resources.${resource.name}.steps.${title}`, { defaultValue: humanize(title) })
          : resolve(title),
    [t, resolve, resource.name],
  );

  const groups: FormGroup[] = useMemo(
    () =>
      config.steps?.length
        ? config.steps.map((step) => ({
            title: stepTitle(step.title),
            entries: pickFields(definitions, step.fields as string[]),
          }))
        : [
            {
              entries: pickFields(
                definitions,
                config.fields as string[] | undefined,
                (entry) => entry.config.editable !== false,
              ),
            },
          ],
    [config.steps, config.fields, definitions, stepTitle],
  );
  const entries = useMemo(() => groups.flatMap((group) => group.entries), [groups]);

  // Valeurs de départ : défauts des champs et de la config (création), enregistrement (édition).
  // Les saisies de l'utilisateur s'y ajoutent dans `edited`.
  const initial = useMemo<Row | undefined>(() => {
    if (action === 'edit') return current ? { ...current } : undefined;
    const defaults = Object.fromEntries(
      entries
        .filter((entry) => entry.config.defaultValue !== undefined)
        .map((entry) => [entry.key, entry.config.defaultValue]),
    );
    return { ...defaults, ...config.initialValues, ...initialValues };
  }, [action, current, entries, config.initialValues, initialValues]);
  const [edited, setEdited] = useState<Row>({});
  const values = useMemo(() => ({ ...initial, ...edited }), [initial, edited]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const readOnly = useCallback(
    (entry: FieldEntry) => !access.canEdit(entry.config, current),
    [access, current],
  );
  const visible = useCallback((entry: FieldEntry) => isVisible(entry.config, values), [values]);

  const setValue = useCallback((key: string, value: unknown) => {
    setEdited((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => {
      if (!previous[key]) return previous;
      const { [key]: _removed, ...rest } = previous;
      return rest;
    });
  }, []);

  const validate = async (list: FieldEntry[]) => {
    const found: Record<string, string> = {};
    for (const entry of list) {
      if (!isVisible(entry.config, values) || readOnly(entry)) continue;
      const message = await validateField(
        entry.config,
        values[entry.key],
        text.label(entry.key, entry.config),
        t,
      );
      if (message) found[entry.key] = message;
    }
    return found;
  };

  /** Erreurs par champ (et étape de la première). Les autres messages vont dans `formError`. */
  const showErrors = (found: Record<string, string | string[]>) => {
    const known = new Set(entries.map((entry) => entry.key));
    const byField: Record<string, string> = {};
    const others: string[] = [];
    for (const [name, messages] of Object.entries(found)) {
      const message = Array.isArray(messages) ? messages.join(', ') : messages;
      if (known.has(name)) byField[name] = message;
      else others.push(message);
    }
    setErrors(byField);
    const first = groups.findIndex((group) => group.entries.some((entry) => byField[entry.key]));
    if (first >= 0) setStep(first);
    setFormError(others.length ? others.join(' · ') : null);
  };

  /** Valeurs envoyées : champs visibles et modifiables ; un champ vidé qui avait une valeur part à null. */
  const collect = (): Row => {
    const out: Row = {};
    for (const entry of entries) {
      if (!isVisible(entry.config, values) || readOnly(entry)) continue;
      const value = values[entry.key];
      if (value !== undefined && value !== '') out[entry.key] = value;
      else if (current?.[entry.key] !== undefined && current[entry.key] !== null)
        out[entry.key] = null;
    }
    return out;
  };

  /** Étape suivante si l'étape courante est valide. */
  const next = async (): Promise<boolean> => {
    const found = await validate(groups[step]?.entries ?? []);
    setErrors(found);
    if (Object.keys(found).length) return false;
    setStep((index) => Math.min(index + 1, groups.length - 1));
    return true;
  };

  const previous = () => setStep((index) => Math.max(index - 1, 0));

  /** Valide tout, puis crée ou met à jour. Renvoie l'enregistrement, ou null en cas d'erreur. */
  const submit = async (): Promise<Row | null> => {
    setFormError(null);
    const found = await validate(entries);
    if (Object.keys(found).length) {
      showErrors(found);
      return null;
    }
    const collected = collect();
    if (config.schema) {
      const issues = await schemaErrors(config.schema, collected);
      if (issues) {
        showErrors(issues);
        return null;
      }
    }
    setSubmitting(true);
    try {
      const payload = config.transform ? config.transform(collected) : collected;
      const saved =
        action === 'create'
          ? await create.mutateAsync({ resource: resource.name, variables: payload })
          : await update.mutateAsync({ resource: resource.name, id: id as Id, variables: payload });
      onSaved?.(saved);
      return saved;
    } catch (error) {
      if (isHttpError(error) && error.errors) showErrors(error.errors);
      else setFormError(error instanceof Error ? error.message : t('states.errorTitle'));
      return null;
    } finally {
      setSubmitting(false);
    }
  };

  return {
    config,
    /** Chargement de l'enregistrement (édition). */
    loading: action === 'edit' && !current && record.isLoading,
    loadError: action === 'edit' ? (record.error ?? null) : null,
    record: current,
    groups,
    step,
    isLast: step >= groups.length - 1,
    setStep,
    next,
    previous,
    values,
    setValue,
    errors,
    formError,
    visible,
    readOnly,
    label: (entry: FieldEntry) => text.label(entry.key, entry.config),
    help: (entry: FieldEntry) => text.optional(entry.config.help),
    placeholder: (entry: FieldEntry) => text.optional(entry.config.placeholder),
    submit,
    submitting,
  };
}

export type ResourceFormState = ReturnType<typeof useResourceForm>;
