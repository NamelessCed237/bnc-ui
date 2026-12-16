import { App, Card, Drawer, Grid, Modal, Result, Skeleton } from 'antd';
import { useState } from 'react';
import { FormBuilder } from '../../components/FormBuilder';
import { PageHeader } from '../../components/PageHeader';
import { useCan } from '../../core/access/AccessContext';
import type { AnyResource } from '../../core/resources/registry';
import {
  useResourceLabel,
  useResourcePage,
  useResourceRegistry,
} from '../../core/resources/RegistryContext';
import type { Id } from '../../core/resources/types';
import { useCreate, useOne, useUpdate } from '../../data/hooks';
import { recordLabel } from '../../fields/helpers';
import { useT } from '../../i18n/I18nProvider';
import { useRouterAdapter } from '../../router/RouterContext';
import { formConfigOf, useGoBack, usePaths } from './shared';

type Row = Record<string, unknown>;

export interface ResourceFormProps {
  /** Resource (nom ou définition). */
  resource: string | AnyResource;
  action: 'create' | 'edit';
  id?: Id;
  /** Après l'enregistrement. */
  onSaved?: (record: Row) => void;
  /** Affiche un bouton Annuler. */
  onCancel?: () => void;
}

/**
 * Formulaire de création ou d'édition d'une resource, avec chargement, envoi et notifications.
 * S'utilise aussi hors des pages générées : `<ResourceForm resource="products" action="create" />`.
 */
export function ResourceForm(props: ResourceFormProps) {
  const registry = useResourceRegistry();
  const resource =
    typeof props.resource === 'string' ? registry.get(props.resource) : props.resource;
  if (!resource) throw new Error(`ResourceForm : resource « ${String(props.resource)} » inconnue.`);
  return <ResourceFormInner {...props} resource={resource} />;
}

function ResourceFormInner({
  resource,
  action,
  id,
  onSaved,
  onCancel,
}: ResourceFormProps & { resource: AnyResource }) {
  const t = useT();
  const { message } = App.useApp();
  const config = formConfigOf(resource, action);
  const record = useOne<Row>({ resource: resource.name, id, enabled: action === 'edit' });
  const create = useCreate<Row>();
  const update = useUpdate<Row>();

  if (action === 'edit' && record.isLoading) return <Skeleton active paragraph={{ rows: 6 }} />;
  if (action === 'edit' && record.isError) {
    return <Result status="404" title={t('crud.notFoundTitle')} subTitle={record.error.message} />;
  }

  const submit = async (values: Record<string, unknown>) => {
    const payload = config.transform ? config.transform(values) : values;
    const saved =
      action === 'create'
        ? await create.mutateAsync({ resource: resource.name, variables: payload })
        : await update.mutateAsync({ resource: resource.name, id: id as Id, variables: payload });
    message.success(
      t(action === 'create' ? 'crud.notifications.created' : 'crud.notifications.updated'),
    );
    onSaved?.(saved);
  };

  return (
    <FormBuilder
      key={action === 'edit' ? record.dataUpdatedAt : 'create'}
      resource={resource}
      fields={config.fields}
      steps={config.steps}
      schema={config.schema}
      columns={config.columns}
      initialValues={action === 'edit' ? record.data : (config.initialValues as Row | undefined)}
      submitting={create.isPending || update.isPending}
      submitText={action === 'create' ? t('common.create') : t('common.save')}
      onSubmit={submit}
      onCancel={onCancel}
    />
  );
}

/** Titre de la page ou du panneau : « Créer · Produits » ou « Modifier · Clavier ». */
function useFormTitle(resource: AnyResource, action: 'create' | 'edit', id?: Id) {
  const t = useT();
  const label = useResourceLabel()(resource);
  const record = useOne<Row>({ resource: resource.name, id, enabled: action === 'edit' });
  if (action === 'create') return { title: t('crud.createTitle'), subtitle: label };
  return {
    title: t('crud.editTitle', {
      title: record.data ? recordLabel(resource, record.data) : `#${String(id)}`,
    }),
    subtitle: label,
  };
}

/** Page générée de création ou d'édition (mode 'page'). */
export function FormPage() {
  const { resource, action } = useResourcePage();
  const { id } = useRouterAdapter().useParams();
  const formAction = action === 'edit' ? 'edit' : 'create';
  const paths = usePaths(resource);
  const goBack = useGoBack(
    formAction === 'edit' && id && resource.pages.show ? paths.show(id) : paths.list,
  );
  const canShow = useCan(resource.name, 'show');
  const { title, subtitle } = useFormTitle(resource, formAction, id);

  return (
    <>
      <PageHeader title={title} subtitle={subtitle} backTo={paths.list} />
      <Card style={{ maxWidth: formConfigOf(resource, formAction).columns === 2 ? 1040 : 760 }}>
        <ResourceForm
          resource={resource}
          action={formAction}
          id={id}
          onCancel={() => goBack()}
          onSaved={(saved) => {
            const savedId = saved[resource.idField] as Id | undefined;
            goBack(
              resource.pages.show && canShow && savedId !== undefined
                ? paths.show(savedId)
                : paths.list,
            );
          }}
        />
      </Card>
    </>
  );
}

/**
 * Création ou édition par-dessus la liste (modes 'modal' et 'drawer').
 * L'URL reste celle de l'action (/products/create) : lien direct et bouton retour fonctionnent.
 */
export function FormOverlay({ mode }: { mode: 'modal' | 'drawer' }) {
  const { resource, action } = useResourcePage();
  const { id } = useRouterAdapter().useParams();
  const formAction = action === 'edit' ? 'edit' : 'create';
  const paths = usePaths(resource);
  const goBack = useGoBack(paths.list);
  const { title } = useFormTitle(resource, formAction, id);
  const config = formConfigOf(resource, formAction);
  const screens = Grid.useBreakpoint();
  const [open, setOpen] = useState(true);
  const [target, setTarget] = useState<string | undefined>(undefined);
  const close = (to?: string) => {
    setTarget(to);
    setOpen(false);
  };
  const width = config.width ?? (config.columns === 2 ? 880 : 560);

  const form = (
    <ResourceForm
      resource={resource}
      action={formAction}
      id={id}
      onCancel={() => close()}
      onSaved={() => close()}
    />
  );

  // On navigue à la fin de l'animation de fermeture.
  const afterClose = () => goBack(target);

  return mode === 'drawer' ? (
    <Drawer
      open={open}
      title={title}
      size={screens.md ? width : '100%'}
      onClose={() => close()}
      afterOpenChange={(visible) => !visible && afterClose()}
      destroyOnHidden
    >
      {form}
    </Drawer>
  ) : (
    <Modal
      open={open}
      title={title}
      width={width}
      footer={null}
      onCancel={() => close()}
      afterClose={afterClose}
      destroyOnHidden
    >
      {form}
    </Modal>
  );
}
