import { useCanFn } from '../access/AccessContext';
import { useDelete, useInvalidate, useUpdate } from '../data/hooks';
import type { Id } from '../data/types';
import { recordLabel } from '../fields/helpers';
import { useT } from '../i18n/I18nProvider';
import type { AnyResource } from '../resources/registry';
import { useOptionalResourceRegistry } from '../resources/RegistryContext';
import type { ResourceIcon, RowActionConfig } from '../resources/types';
import { useResolveText } from '../text';

type Row = Record<string, unknown>;

export interface RecordAction {
  key: string;
  label: string;
  /** Nom d'icône neutre (Material Community Icons). */
  icon?: ResourceIcon;
  danger?: boolean;
  /** Message à confirmer avant d'agir, ou null. */
  confirm: string | null;
  /** Lance l'action. Les erreurs remontent à l'appelant (message à afficher). */
  run: () => Promise<unknown>;
}

export interface UseRecordActionsOptions {
  /** Navigation de la plateforme, ex. `(to) => router.push(to)`. */
  navigate: (to: string) => void;
  /** Après une suppression (ex. revenir à la liste). */
  onDeleted?: () => void;
  /** Actions retirées (ex. 'show' sur la fiche elle-même). */
  exclude?: string[];
  /** Chemin d'une page. Défaut : `registry.pathTo` (chemins web de la resource). */
  pathTo?: (name: string, action: 'show' | 'edit', id: Id) => string;
}

/**
 * Actions permises sur un enregistrement : voir, modifier, supprimer et actions du projet
 * (`actions.row`), avec libellé, icône, confirmation et exécution. Commun au web et au mobile.
 */
export function useRecordActions(resource: AnyResource, options: UseRecordActionsOptions) {
  const t = useT();
  const resolve = useResolveText();
  const can = useCanFn();
  const update = useUpdate<Row>();
  const remove = useDelete<Row>();
  const invalidate = useInvalidate();
  const registry = useOptionalResourceRegistry();
  const pages = resource.pages;
  const pathTo =
    options.pathTo ??
    ((name: string, action: 'show' | 'edit', id: Id) =>
      registry?.pathTo(name, action, id) ??
      `/${name}/${String(id)}${action === 'edit' ? '/edit' : ''}`);

  return (record: Row): RecordAction[] => {
    const id = record[resource.idField] as Id;
    const title = recordLabel(resource, record);
    const declared = resource.actions?.row ?? ['show', 'edit', 'delete'];
    return declared.flatMap((action): RecordAction[] => {
      if (typeof action === 'string') {
        if (options.exclude?.includes(action)) return [];
        if (action !== 'delete' && !pages[action]) return [];
        if (!can(resource.name, action, record)) return [];
        if (action === 'show')
          return [
            {
              key: 'show',
              label: t('common.show'),
              icon: 'eye',
              confirm: null,
              run: async () => options.navigate(pathTo(resource.name, 'show', id)),
            },
          ];
        if (action === 'edit')
          return [
            {
              key: 'edit',
              label: t('common.edit'),
              icon: 'pencil',
              confirm: null,
              run: async () => options.navigate(pathTo(resource.name, 'edit', id)),
            },
          ];
        return [
          {
            key: 'delete',
            label: t('common.delete'),
            icon: 'delete',
            danger: true,
            confirm: t('crud.confirm.deleteOne', { title }),
            run: async () => {
              await remove.mutateAsync({ resource: resource.name, id });
              options.onDeleted?.();
            },
          },
        ];
      }
      const custom = action as RowActionConfig<Row>;
      if (
        options.exclude?.includes(custom.key) ||
        custom.hidden?.(record) ||
        !can(resource.name, custom.key, record)
      )
        return [];
      return [
        {
          key: custom.key,
          label:
            custom.label !== undefined
              ? resolve(custom.label)
              : t(`resources.${resource.name}.actions.${custom.key}`, { defaultValue: custom.key }),
          icon: custom.icon,
          danger: custom.danger,
          confirm: custom.confirm
            ? typeof custom.confirm === 'boolean'
              ? t('crud.confirm.action')
              : resolve(custom.confirm)
            : null,
          run: async () =>
            custom.onClick({
              record,
              update: (variables) => update.mutateAsync({ resource: resource.name, id, variables }),
              navigate: options.navigate,
              refresh: () => invalidate(resource.name),
            }),
        },
      ];
    });
  };
}
