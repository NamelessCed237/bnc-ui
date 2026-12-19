import { Alert, Button, Col, Flex, Form, Row, Steps, type FormInstance, type FormRule } from 'antd';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  type AnyField,
  type AnyResource,
  type FieldEntry,
  type FormStep,
  humanize,
  type I18nText,
  isHttpError,
  pickFields,
  type StandardSchema,
  useFieldText,
  useOptionalResourceRegistry,
  useResolveText,
  useT,
  useFieldAccess,
  useVisibleFields,
} from '@bncui/core';
import { FieldInput } from '../fields/FieldInput';

export interface FormBuilderProps {
  /** Resource dont les champs sont utilisés (nom ou objet). */
  resource?: string | AnyResource;
  /** Définitions des champs, sans resource (ou pour remplacer les siennes). */
  definitions?: Record<string, AnyField>;
  /** Champs affichés, dans l'ordre. Défaut : tous les champs modifiables. */
  fields?: string[];
  /** Formulaire en étapes. */
  steps?: Array<FormStep<Record<string, unknown>>>;
  /** Validation globale (Standard Schema : zod 4, valibot, arktype…). */
  schema?: StandardSchema;
  columns?: 1 | 2;
  initialValues?: Record<string, unknown>;
  /** Reçoit les valeurs des champs visibles. Une `HttpError` avec `errors` est affichée sur les champs. */
  onSubmit: (values: Record<string, unknown>) => unknown;
  onCancel?: () => void;
  submitText?: ReactNode;
  /** Envoi en cours (bouton en chargement). */
  submitting?: boolean;
  disabled?: boolean;
  form?: FormInstance;
  /** Contenu ajouté à gauche des boutons. */
  footerExtra?: ReactNode;
}

const FULL_WIDTH = new Set(['textarea', 'upload', 'image']);

function buildRules(config: AnyField): FormRule[] {
  const rules: FormRule[] = [];
  if (config.required) rules.push({ required: true });
  if (config.type === 'email') rules.push({ type: 'email' });
  if (config.type === 'url') rules.push({ type: 'url' });
  // Les règles du core ont la forme de celles d'antd.
  return [...rules, ...((config.rules ?? []) as FormRule[])];
}

function isVisible(config: AnyField, values: Record<string, unknown>): boolean {
  return !config.visibleWhen || config.visibleWhen(values);
}

function FieldItem({
  resourceName,
  entry,
  span,
  readOnly,
}: {
  resourceName?: string;
  entry: FieldEntry;
  span: number;
  /** Visible mais non modifiable pour les rôles de l'utilisateur. */
  readOnly?: boolean;
}) {
  const text = useFieldText(resourceName);
  const { key, config } = entry;
  const item = (
    <Col xs={24} md={FULL_WIDTH.has(config.type) ? 24 : span}>
      <Form.Item
        name={key}
        label={text.label(key, config)}
        rules={readOnly ? undefined : buildRules(config)}
        extra={text.optional(config.help)}
      >
        <FieldInput resource={resourceName} name={key} config={config} disabled={readOnly} />
      </Form.Item>
    </Col>
  );
  if (!config.visibleWhen) return item;
  return (
    <Form.Item noStyle shouldUpdate>
      {(form) =>
        isVisible(config, form.getFieldsValue(true) as Record<string, unknown>) ? item : null
      }
    </Form.Item>
  );
}

/**
 * Formulaire généré à partir des champs d'une resource (ou de définitions libres) :
 * saisies selon le type, validation, champs conditionnels, étapes, erreurs du serveur.
 */
export function FormBuilder({
  resource,
  definitions,
  fields,
  steps,
  schema,
  columns = 1,
  initialValues,
  onSubmit,
  onCancel,
  submitText,
  submitting,
  disabled,
  form: externalForm,
  footerExtra,
}: FormBuilderProps) {
  const t = useT();
  const resolve = useResolveText();
  const registry = useOptionalResourceRegistry();
  const [ownForm] = Form.useForm();
  const form = externalForm ?? ownForm;
  const [current, setCurrent] = useState(0);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const shownStep = useRef(0);
  // Au changement d'étape, le bouton « Suivant » disparaît : sans ce focus explicite, le drawer
  // le renverrait sur un autre champ (un sélecteur de date s'ouvrirait tout seul).
  useEffect(() => {
    if (shownStep.current === current) return;
    shownStep.current = current;
    primaryRef.current?.focus();
  }, [current]);
  const [formError, setFormError] = useState<string | null>(null);

  const resourceObject = typeof resource === 'string' ? registry?.get(resource) : resource;
  const resourceName = typeof resource === 'string' ? resource : resource?.name;
  const declared = (definitions ?? resourceObject?.fields ?? {}) as Record<string, AnyField>;
  // Droits des rôles sur les champs : invisibles retirés, non modifiables en lecture seule.
  const fieldAccess = useFieldAccess();
  const allDefinitions = useVisibleFields(declared, initialValues);
  const readOnly = (config: AnyField) => !fieldAccess.canEdit(config, initialValues);

  const groups = steps?.length
    ? steps.map((step) => ({ title: step.title, entries: pickFields(allDefinitions, step.fields) }))
    : [
        {
          title: undefined,
          entries: pickFields(allDefinitions, fields, (entry) => entry.config.editable !== false),
        },
      ];

  const entries = groups.flatMap((group) => group.entries);
  // Titre d'étape : un nom court ('general') renvoie à la clé `resources.<resource>.steps.general`.
  const stepTitle = (title: I18nText | undefined) =>
    typeof title === 'string' && resourceName && !title.includes('.')
      ? t(`resources.${resourceName}.steps.${title}`, { defaultValue: humanize(title) })
      : resolve(title);
  const isLast = current >= groups.length - 1;
  const span = columns === 2 ? 12 : 24;

  /** Valeurs des champs visibles. Un champ vidé qui avait une valeur est envoyé à null. */
  const collect = (): Record<string, unknown> => {
    const all = form.getFieldsValue(true) as Record<string, unknown>;
    const values: Record<string, unknown> = {};
    for (const { key, config } of entries) {
      // Un champ en lecture seule n'est jamais envoyé : le serveur garde sa valeur.
      if (!isVisible(config, all) || readOnly(config)) continue;
      const value = all[key];
      if (value !== undefined) values[key] = value;
      else if (initialValues && initialValues[key] !== undefined && initialValues[key] !== null)
        values[key] = null;
    }
    return values;
  };

  const showErrors = (errors: Record<string, string | string[]>) => {
    const known = new Set(entries.map((entry) => entry.key));
    const fieldErrors = Object.entries(errors).filter(([name]) => known.has(name));
    form.setFields(
      fieldErrors.map(([name, messages]) => ({
        name,
        errors: Array.isArray(messages) ? messages : [messages],
      })),
    );
    // Aller à l'étape de la première erreur.
    const firstStep = groups.findIndex((group) => group.entries.some((entry) => errors[entry.key]));
    if (firstStep >= 0) setCurrent(firstStep);
    const others = Object.entries(errors).filter(([name]) => !known.has(name));
    return others.map(([, messages]) => (Array.isArray(messages) ? messages.join(', ') : messages));
  };

  const submit = async () => {
    setFormError(null);
    const values = collect();
    if (schema) {
      const result = await schema['~standard'].validate(values);
      if (result.issues) {
        const errors: Record<string, string[]> = {};
        for (const issue of result.issues) {
          const head = issue.path?.[0];
          const name = String(typeof head === 'object' && head !== null ? head.key : (head ?? ''));
          (errors[name] ??= []).push(issue.message);
        }
        const others = showErrors(errors);
        if (others.length) setFormError(others.join(' · '));
        return;
      }
    }
    try {
      await onSubmit(values);
    } catch (error) {
      if (isHttpError(error) && error.errors) {
        const others = showErrors(error.errors);
        setFormError(others.length ? others.join(' · ') : null);
      } else {
        setFormError(error instanceof Error ? error.message : t('states.errorTitle'));
      }
    }
  };

  const next = async () => {
    try {
      const all = form.getFieldsValue(true) as Record<string, unknown>;
      await form.validateFields(
        groups[current]!.entries.filter((entry) => isVisible(entry.config, all)).map(
          (entry) => entry.key,
        ),
      );
      setCurrent((step) => step + 1);
    } catch {
      // Les erreurs sont affichées sous les champs.
    }
  };

  // Entrée dans une étape intermédiaire : étape suivante, pas d'envoi.
  const onKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    const target = event.target as HTMLElement;
    if (event.key === 'Enter' && !isLast && target.tagName === 'INPUT') {
      event.preventDefault();
      void next();
    }
  };

  const defaults = Object.fromEntries(
    entries
      .filter((entry) => entry.config.defaultValue !== undefined)
      .map((entry) => [entry.key, entry.config.defaultValue]),
  );

  return (
    <Form
      form={form}
      layout="vertical"
      disabled={disabled}
      initialValues={{ ...defaults, ...initialValues }}
      onFinish={() => (isLast ? submit() : next())}
      onKeyDown={onKeyDown}
      scrollToFirstError
    >
      {groups.length > 1 ? (
        <Steps
          size="small"
          current={current}
          onChange={(step) => step < current && setCurrent(step)}
          items={groups.map((group) => ({ title: stepTitle(group.title) }))}
          style={{ marginBottom: 24 }}
        />
      ) : null}
      {formError ? (
        <Alert type="error" showIcon title={formError} style={{ marginBottom: 16 }} />
      ) : null}
      {groups.map((group, index) => (
        // Les étapes cachées restent montées : leurs valeurs sont conservées.
        <div key={index} hidden={index !== current}>
          <Row gutter={16}>
            {group.entries.map((entry) => (
              <FieldItem
                key={entry.key}
                resourceName={resourceName}
                entry={entry}
                span={span}
                readOnly={readOnly(entry.config)}
              />
            ))}
          </Row>
        </div>
      ))}
      <Flex justify="space-between" align="center" gap={8} wrap>
        <div>{footerExtra}</div>
        <Flex gap={8}>
          {onCancel ? <Button onClick={onCancel}>{t('common.cancel')}</Button> : null}
          {current > 0 ? (
            <Button onClick={() => setCurrent((step) => step - 1)}>
              {t('crud.form.previous')}
            </Button>
          ) : null}
          {/* Clés distinctes : réutiliser le même nœud DOM le ferait passer en `submit`
              pendant le clic sur « Suivant », ce qui soumettrait le formulaire. */}
          {isLast ? (
            <Button
              key="submit"
              ref={primaryRef}
              type="primary"
              htmlType="submit"
              loading={submitting}
            >
              {submitText ?? t('common.save')}
            </Button>
          ) : (
            <Button key="next" ref={primaryRef} type="primary" onClick={() => void next()}>
              {t('crud.form.next')}
            </Button>
          )}
        </Flex>
      </Flex>
    </Form>
  );
}
