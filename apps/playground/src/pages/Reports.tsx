import { DollarOutlined, ShoppingCartOutlined, ShoppingOutlined } from '@ant-design/icons';
import { Column, Pie } from '@ant-design/charts';
import {
  ChartCard,
  PageHeader,
  StatCard,
  useChartTheme,
  useFormatters,
  useList,
  useT,
} from '@bnc/ui';
import { Col, Row } from 'antd';
import type { Product } from '../resources/catalog';
import type { Order } from '../resources/sales';

/** Route personnalisée (config.routes) : indicateurs et graphiques calculés à partir des données. */
export function Reports() {
  const t = useT();
  const format = useFormatters();
  const chartTheme = useChartTheme();
  const orders = useList<Order>({ resource: 'orders' });
  const products = useList<Product>({ resource: 'products' });

  const valid = orders.data?.data.filter((order) => order.status !== 'cancelled') ?? [];
  const revenue = valid.reduce((sum, order) => sum + order.total, 0);
  const byMonth = Object.entries(
    valid.reduce<Record<string, number>>((months, order) => {
      const month = order.createdAt.slice(0, 7);
      months[month] = (months[month] ?? 0) + order.total;
      return months;
    }, {}),
  )
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, total]) => ({ month, total: Math.round(total) }));
  const byStatus = ['draft', 'published', 'archived'].map((status) => ({
    status: t(`resources.products.options.status.${status}`),
    count: products.data?.data.filter((product) => product.status === status).length ?? 0,
  }));

  return (
    <>
      <PageHeader title={t('app.reports.title')} subtitle={t('app.reports.subtitle')} />
      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <StatCard
            title={t('app.reports.revenue')}
            value={revenue}
            formatter={(value) => format.money(Number(value))}
            icon={<DollarOutlined />}
            trend={12.4}
            description={t('app.reports.vsLastMonth')}
            loading={orders.isLoading}
          />
        </Col>
        <Col xs={24} md={8}>
          <StatCard
            title={t('app.reports.orders')}
            value={valid.length}
            icon={<ShoppingCartOutlined />}
            trend={-3.1}
            description={t('app.reports.vsLastMonth')}
            loading={orders.isLoading}
          />
        </Col>
        <Col xs={24} md={8}>
          <StatCard
            title={t('resources.products.label')}
            value={products.data?.total ?? 0}
            icon={<ShoppingOutlined />}
            loading={products.isLoading}
          />
        </Col>
        <Col xs={24} lg={16}>
          <ChartCard
            title={t('app.reports.revenueByMonth')}
            loading={orders.isLoading}
            empty={byMonth.length === 0}
          >
            <Column data={byMonth} xField="month" yField="total" theme={chartTheme} autoFit />
          </ChartCard>
        </Col>
        <Col xs={24} lg={8}>
          <ChartCard title={t('app.reports.productsByStatus')} loading={products.isLoading}>
            <Pie
              data={byStatus}
              angleField="count"
              colorField="status"
              innerRadius={0.6}
              theme={chartTheme}
              autoFit
            />
          </ChartCard>
        </Col>
      </Row>
    </>
  );
}
