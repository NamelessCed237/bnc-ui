import { PlusOutlined } from '@ant-design/icons';
import { Can, PageHeader, useResourceLabel, useResourcePage, useT } from '@bnc/ui';
import { Button, Card, List, Tag } from 'antd';

const CATEGORIES = ['Électronique', 'Maison', 'Jardin', 'Sport', 'Livres'];

/** Page écrite à la main : elle profite quand même du routing, du breadcrumb et des permissions. */
export function CategoryList() {
  const { resource } = useResourcePage();
  const label = useResourceLabel()(resource);
  const t = useT();
  return (
    <>
      <PageHeader
        title={label}
        subtitle={t('app.categories.custom')}
        extra={
          <Can resource="categories" action="create">
            <Button type="primary" icon={<PlusOutlined />}>
              {t('common.create')}
            </Button>
          </Can>
        }
      />
      <Card>
        <List
          dataSource={CATEGORIES}
          renderItem={(name, index) => (
            <List.Item extra={<Tag>{(index + 1) * 7}</Tag>}>{name}</List.Item>
          )}
        />
      </Card>
    </>
  );
}
