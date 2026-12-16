import { PlusOutlined } from '@ant-design/icons';
import {
  Can,
  PageHeader,
  useList,
  useResourceLabel,
  useResourceNavigation,
  useResourcePage,
  useRouterAdapter,
  useT,
} from '@bnc/ui';
import { Badge, Button, Card, Col, Row, Skeleton, Typography } from 'antd';
import type { Category } from '../resources/catalog';

/**
 * Page de liste écrite à la main : elle lit les données avec `useList` et garde
 * le routing, le breadcrumb, les permissions et les pages générées (fiche, création en modal).
 */
export function CategoryList() {
  const { resource } = useResourcePage();
  const label = useResourceLabel()(resource);
  const paths = useResourceNavigation();
  const navigate = useRouterAdapter().useNavigate();
  const t = useT();
  const categories = useList<Category>({
    resource: 'categories',
    sorters: [{ field: 'name', order: 'asc' }],
  });
  const products = useList<{ categoryId: number }>({ resource: 'products' });

  const count = (id: number) =>
    products.data?.data.filter((product) => product.categoryId === id).length ?? 0;

  return (
    <>
      <PageHeader
        title={label}
        subtitle={t('app.categories.custom')}
        extra={
          <Can resource="categories" action="create">
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => navigate(paths.create('categories'))}
            >
              {t('common.create')}
            </Button>
          </Can>
        }
      />
      {categories.isLoading ? (
        <Skeleton active />
      ) : (
        <Row gutter={[16, 16]}>
          {categories.data?.data.map((category) => (
            <Col key={category.id} xs={24} sm={12} lg={8}>
              <Badge.Ribbon
                text={t('app.categories.products', { count: count(category.id) })}
                color={category.color}
              >
                <Card hoverable onClick={() => navigate(paths.show('categories', category.id))}>
                  <Typography.Title level={5} style={{ margin: 0 }}>
                    {category.name}
                  </Typography.Title>
                  <Typography.Text type="secondary">/{category.slug}</Typography.Text>
                </Card>
              </Badge.Ribbon>
            </Col>
          ))}
        </Row>
      )}
    </>
  );
}
