import {
  type AnyResource,
  type CrudFilter,
  useCan,
  useOptionalResourceRegistry,
  useResourceLabel,
  useResourceList,
  useT,
} from '@bncui/core';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FAB, useTheme } from 'react-native-paper';
import { ListButtons, ResourceListView, type ListDialog } from '../components/ResourceTable';
import { nativePath, parseParam, useExtraParams, useScreenHeader, withQuery } from '../paths';
import { Message } from './Message';

export interface ResourceListScreenProps {
  /** Resource affichée. Défaut : le paramètre de route `resource` (fichier `app/[resource]/index.tsx`). */
  resource?: string;
}

/**
 * Liste d'une resource : recherche, filtres et tri déduits des champs, défilement par pages,
 * actualisation en tirant, actions (appui long), création. Les paramètres de route qui
 * correspondent à un champ filtrent la liste : `/orders?customerId=3`.
 */
export function ResourceListScreen(props: ResourceListScreenProps) {
  const params = useLocalSearchParams<{ resource?: string }>();
  const name = props.resource ?? params.resource ?? '';
  const t = useT();
  const registry = useOptionalResourceRegistry();
  const resource = registry?.get(name);
  const allowed = useCan(name, 'list');
  if (!resource) return <Message text={t('errors.notFoundTitle')} />;
  if (!allowed) return <Message text={t('errors.forbiddenSubtitle')} />;
  return <ListContent key={name} resource={resource} />;
}

function ListContent({ resource }: { resource: AnyResource }) {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const resourceLabel = useResourceLabel();
  const extra = useExtraParams();
  const canCreate = useCan(resource.name, 'create') && !!resource.pages.create;

  // Paramètres de route → filtres permanents et valeurs de départ de la création.
  const fields = (resource.fields ?? {}) as Record<string, unknown>;
  const fixed = Object.entries(extra).filter(([key]) => key in fields);
  const fixedKey = new URLSearchParams(fixed).toString();
  const permanentFilters = useMemo<CrudFilter[] | undefined>(() => {
    const pairs = [...new URLSearchParams(fixedKey)];
    return pairs.length
      ? pairs.map(([field, value]) => ({ field, operator: 'eq', value: parseParam(value) }))
      : undefined;
  }, [fixedKey]);
  const list = useResourceList({
    resource,
    permanentFilters,
    hiddenColumns: fixed.map(([key]) => key),
  });

  const [dialog, setDialog] = useState<ListDialog>(null);
  const sortable = list.sortOptions.length > 0;
  const filterable = list.filterEntries.length > 0;
  const { activeFilters } = list;
  const right = useCallback(
    () => (
      <ListButtons
        sortable={sortable}
        filterable={filterable}
        activeFilters={activeFilters}
        onOpen={setDialog}
      />
    ),
    [sortable, filterable, activeFilters],
  );
  // Liste filtrée par un parent (`?categoryId=3`) : retour plutôt que menu.
  useScreenHeader(resourceLabel(resource), {
    right,
    back: fixed.length ? nativePath(resource.name, 'list') : undefined,
  });

  return (
    <View style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <ResourceListView
        resource={resource}
        list={list}
        dialog={dialog}
        onDialog={setDialog}
        scrollable
        bottomInset={canCreate ? 96 : undefined}
      />
      {canCreate ? (
        <FAB
          icon="plus"
          label={t('common.create')}
          style={styles.fab}
          onPress={() =>
            router.push(
              withQuery(nativePath(resource.name, 'create'), Object.fromEntries(fixed)) as never,
            )
          }
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  fab: { position: 'absolute', right: 16, bottom: 16 },
});
