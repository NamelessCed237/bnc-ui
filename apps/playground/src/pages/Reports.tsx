import { PageHeader, useT } from '@bnc/ui';
import { Card, Col, Progress, Row, Statistic } from 'antd';

/** Route personnalisée (config.routes) : réservée aux rôles admin et editor. */
export function Reports() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('app.reports.title')} subtitle={t('app.reports.subtitle')} />
      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card>
            <Statistic title={t('app.reports.revenue')} value={48250} suffix="€" />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card>
            <Statistic title={t('app.reports.orders')} value={312} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card>
            <Progress type="dashboard" percent={72} />
          </Card>
        </Col>
      </Row>
    </>
  );
}
