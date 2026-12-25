import {
  PaymentButton,
  ResourceDetails,
  ResourceForm,
  ResourceSelect,
  ResourceStat,
  ResourceTable,
  useT,
  type Id,
} from '@bncui/native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Card, Text } from 'react-native-paper';

/** Composants pilotés par une resource, dans un écran écrit à la main (web : `ResourceDemo`). */
export default function ComponentsScreen() {
  const t = useT();
  const [category, setCategory] = useState<Id>();
  const [product, setProduct] = useState<Id>();

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Text variant="bodyMedium">{t('app.resourceDemo.subtitle')}</Text>
      <View style={styles.stats}>
        <ResourceStat resource="products" icon="shopping" style={styles.stat} />
        <ResourceStat
          resource="products"
          title={t('app.resourceDemo.published')}
          filters={[{ field: 'status', operator: 'eq', value: 'published' }]}
          icon="check-circle"
          style={styles.stat}
        />
        <ResourceStat resource="categories" icon="tag-multiple" style={styles.stat} />
      </View>

      <Card mode="outlined">
        <Card.Title title="ResourceSelect" />
        <Card.Content style={styles.fields}>
          <ResourceSelect
            resource="categories"
            placeholder={t('app.resourceDemo.pickCategory')}
            value={category}
            onChange={(value) => {
              setCategory(value as Id | undefined);
              setProduct(undefined);
            }}
          />
          <ResourceSelect
            key={String(category)}
            resource="products"
            placeholder={t('app.resourceDemo.pickProduct')}
            // Choix limités à la catégorie retenue : la recherche reste côté serveur.
            filters={
              category !== undefined
                ? [{ field: 'categoryId', operator: 'eq', value: category }]
                : undefined
            }
            value={product}
            onChange={(value) => setProduct(value as Id | undefined)}
          />
          {product !== undefined ? (
            <ResourceDetails
              resource="products"
              id={product}
              fields={['sku', 'price', 'stock', 'status']}
            />
          ) : (
            <Text variant="bodySmall">{t('app.resourceDemo.detailsHint')}</Text>
          )}
        </Card.Content>
      </Card>

      <Card mode="outlined">
        <Card.Title title="ResourceForm" />
        <Card.Content>
          <ResourceForm resource="categories" action="create" />
        </Card.Content>
      </Card>

      <Card mode="outlined">
        <Card.Title title="PaymentButton" />
        <Card.Content>
          <PaymentButton orderId="CMD-0001" />
        </Card.Content>
      </Card>

      <Card mode="outlined">
        <Card.Title title="ResourceTable" />
        <ResourceTable
          resource="products"
          columns={['categoryId', 'price', 'stock', 'status']}
          pageSize={5}
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 16 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  stat: { flexGrow: 1, flexBasis: 160 },
  fields: { gap: 12 },
});
