import type { AnyResource } from '../../core/resources/registry';
import type { FormConfig, ShowConfig } from '../../core/resources/types';
import { useResourceRegistry } from '../../core/resources/RegistryContext';
import { useRouterAdapter } from '../../router/RouterContext';

type Row = Record<string, unknown>;

const asConfig = <C>(value: unknown): C | undefined =>
  value && typeof value === 'object' && !('$$typeof' in value) ? (value as C) : undefined;

/** Config du formulaire : celle de l'action, complétée par celle de la création (édition = mêmes champs). */
export function formConfigOf(resource: AnyResource, action: 'create' | 'edit'): FormConfig<Row> {
  const create = asConfig<FormConfig<Row>>(resource.create) ?? {};
  if (action === 'create') return create;
  const edit = asConfig<FormConfig<Row>>(resource.edit) ?? {};
  return {
    ...create,
    ...edit,
    // Les étapes de la création servent à l'édition, sauf si l'édition choisit ses propres champs.
    steps: edit.steps ?? (edit.fields ? undefined : create.steps),
    initialValues: undefined,
  };
}

export function showConfigOf(resource: AnyResource): ShowConfig<Row> {
  return asConfig<ShowConfig<Row>>(resource.show) ?? {};
}

/** Retour vers la page d'origine (liste filtrée…) ou, à défaut, vers `fallback`. */
export function useGoBack(fallback: string) {
  const router = useRouterAdapter();
  const navigate = router.useNavigate();
  const { state } = router.useLocation();
  const from = (state as { from?: string } | null)?.from;
  return (to?: string) => navigate(to ?? from ?? fallback);
}

/** Chemins de la resource courante. */
export function usePaths(resource: AnyResource) {
  const registry = useResourceRegistry();
  return {
    list: resource.path,
    show: (id: string | number) => registry.pathTo(resource.name, 'show', id),
    edit: (id: string | number) => registry.pathTo(resource.name, 'edit', id),
    create: registry.pathTo(resource.name, 'create'),
  };
}
