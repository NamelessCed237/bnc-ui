import {
  recordLabel,
  useCan,
  useList,
  useOptionalResourceRegistry,
  useResourceLabel,
  useT,
} from '@bnc/core';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useLayoutEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Divider, List, Text, useTheme } from 'react-native-paper';

const PAGE_SIZE = 20;

export interface ResourceListScreenProps {
  /** Resource affichée. Défaut : le paramètre de route `resource` (fichier `app/[resource]/index.tsx`). */
  resource?: string;
}

/**
 * Liste d'une resource : enregistrements, défilement par pages, actualisation en tirant.
 * Les filtres, la recherche, les fiches et les formulaires arrivent avec l'étape M3.
 */
export function ResourceListScreen(props: ResourceListScreenProps) {
  const params = useLocalSearchParams<{ resource?: string }>();
  const name = props.resource ?? params.resource ?? '';
  const t = useT();
  const theme = useTheme();
  const navigation = useNavigation();
  const registry = useOptionalResourceRegistry();
  const resourceLabel = useResourceLabel();
  const resource = registry?.get(name);
  const allowed = useCan(name, 'list');
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const title = resource ? resourceLabel(resource) : name;
  useLayoutEffect(() => {
    navigation.setOptions({ title });
  }, [navigation, title]);

  const list = useList<Record<string, unknown>>({
    resource: name,
    pagination: { current: 1, pageSize },
    sorters:
      resource?.list && typeof resource.list === 'object' && resource.list.defaultSort
        ? [resource.list.defaultSort]
        : [],
    enabled: !!resource && allowed,
  });

  if (!resource) return <Message text={t('errors.notFoundTitle')} />;
  if (!allowed) return <Message text={t('errors.forbiddenSubtitle')} />;
  if (list.isError && !list.data) {
    return (
      <Message text={list.error.message}>
        <Button onPress={() => void list.refetch()}>{t('common.retry')}</Button>
      </Message>
    );
  }

  const rows = list.data?.data ?? [];
  const total = list.data?.total ?? 0;
  const idField = resource.idField;

  return (
    <FlatList
      style={{ backgroundColor: theme.colors.background }}
      data={rows}
      keyExtractor={(row) => String(row[idField])}
      ItemSeparatorComponent={Divider}
      renderItem={({ item }) => <List.Item title={recordLabel(resource, item)} />}
      refreshControl={
        <RefreshControl
          refreshing={list.isRefetching && rows.length > 0}
          onRefresh={() => void list.refetch()}
        />
      }
      onEndReachedThreshold={0.5}
      onEndReached={() => {
        if (!list.isFetching && rows.length < total) setPageSize(pageSize + PAGE_SIZE);
      }}
      ListEmptyComponent={
        list.isLoading ? (
          <ActivityIndicator style={styles.loading} />
        ) : (
          <Message text={t('states.emptyDescription')} />
        )
      }
      ListFooterComponent={
        rows.length && rows.length < total ? (
          <Button
            style={styles.more}
            loading={list.isFetching}
            onPress={() => setPageSize(pageSize + PAGE_SIZE)}
          >
            {t('crud.table.loadMore')}
          </Button>
        ) : undefined
      }
    />
  );
}

function Message({ text, children }: { text: string; children?: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.message}>
      <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant }}>
        {text}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: 48 },
  more: { margin: 12 },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
});
