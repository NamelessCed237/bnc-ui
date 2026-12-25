import { InboxOutlined, ShoppingOutlined, TagsOutlined } from '@ant-design/icons';
import {
  PageHeader,
  PaymentButton,
  ResourceDetails,
  ResourceForm,
  ResourceSelect,
  ResourceStat,
  ResourceTable,
  useT,
  type Id,
} from '@bncui/ui';
import { Card, Col, Flex, Row, Typography } from 'antd';
import { useState } from 'react';

/** Composants pilotés par une resource, utilisés hors des pages générées. */
export function ResourceDemo() {
  const t = useT();
  const [category, setCategory] = useState<Id>();
  const [product, setProduct] = useState<Id>();

  return (
    <>
      <PageHeader title={t('app.resourceDemo.title')} subtitle={t('app.resourceDemo.subtitle')} />
      <Flex vertical gap={16}>
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={8}>
            <ResourceStat resource="products" icon={<ShoppingOutlined />} />
          </Col>
          <Col xs={24} sm={12} lg={8}>
            <ResourceStat
              resource="products"
              title={t('app.resourceDemo.published')}
              filters={[{ field: 'status', operator: 'eq', value: 'published' }]}
              icon={<InboxOutlined />}
            />
          </Col>
          <Col xs={24} lg={8}>
            <ResourceStat resource="categories" icon={<TagsOutlined />} />
          </Col>
        </Row>

        <Row gutter={[16, 16]}>
          <Col xs={24} lg={12}>
            <Card title="ResourceSelect" style={{ height: '100%' }}>
              <Flex vertical gap={12}>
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
                    columns={2}
                  />
                ) : (
                  <Typography.Text type="secondary">
                    {t('app.resourceDemo.detailsHint')}
                  </Typography.Text>
                )}
              </Flex>
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card title="ResourceForm" style={{ height: '100%' }}>
              <ResourceForm resource="categories" action="create" />
            </Card>
          </Col>
        </Row>

        <Card title="PaymentButton">
          <PaymentButton orderId="CMD-0001" />
        </Card>

        <Card title="ResourceTable">
          <ResourceTable
            resource="products"
            columns={['name', 'categoryId', 'price', 'stock', 'status', 'publishedAt']}
            pageSize={5}
            bulkActions={false}
          />
        </Card>
      </Flex>
    </>
  );
}
