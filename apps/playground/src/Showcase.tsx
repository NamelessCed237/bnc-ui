import { DeleteOutlined, EditOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import {
  LanguageSwitcher,
  ThemeSwitcher,
  useBncConfig,
  useLocale,
  useT,
  useThemeMode,
} from '@bnc/ui';
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Empty,
  Flex,
  Form,
  Input,
  Layout,
  Pagination,
  Row,
  Select,
  Space,
  Statistic,
  Switch,
  Table,
  Tag,
  TimePicker,
  Typography,
  theme,
} from 'antd';
import dayjs from 'dayjs';

const rows = Array.from({ length: 23 }, (_, i) => ({
  key: i + 1,
  name: `Produit ${i + 1}`,
  price: (i + 1) * 12.5,
  status: (['draft', 'published', 'archived'] as const)[i % 3],
  createdAt: dayjs()
    .subtract(i * 3, 'day')
    .toDate(),
}));

export function Showcase() {
  const config = useBncConfig();
  const t = useT();
  const { locale, direction } = useLocale();
  const { mode, resolvedMode } = useThemeMode();
  const { token } = theme.useToken();
  const { modal } = App.useApp();

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          background: token.colorBgContainer,
          borderBottom: `1px solid ${token.colorBorderSecondary}`,
          paddingInline: 24,
        }}
      >
        <img src={config.app.logo} alt="" width={28} height={28} />
        <Typography.Title level={4} style={{ margin: 0, flex: 1 }}>
          {config.app.name}
        </Typography.Title>
        <ThemeSwitcher />
        <LanguageSwitcher />
      </Layout.Header>

      <Layout.Content style={{ padding: 24, maxWidth: 1200, width: '100%', marginInline: 'auto' }}>
        <Flex vertical gap={16}>
          <Alert
            type="info"
            showIcon
            title={`locale = ${locale} · dir = ${direction} · ${t('theme.label')} = ${t(`theme.${mode}`)} (${resolvedMode}) · ${dayjs().format('dddd D MMMM YYYY')}`}
          />

          <Row gutter={[16, 16]}>
            {[
              { title: t('common.create'), value: 128 },
              { title: t('common.edit'), value: 42 },
              { title: t('common.delete'), value: 7 },
              { title: t('common.export'), value: 3 },
            ].map((stat) => (
              <Col key={stat.title} xs={12} md={6}>
                <Card>
                  <Statistic title={stat.title} value={stat.value} />
                </Card>
              </Col>
            ))}
          </Row>

          <Row gutter={[16, 16]}>
            <Col xs={24} lg={14}>
              <Card
                title={t('common.actions')}
                extra={
                  <Button type="primary" icon={<PlusOutlined />}>
                    {t('common.create')}
                  </Button>
                }
              >
                <Table
                  size="small"
                  dataSource={rows}
                  pagination={{ pageSize: 5, showSizeChanger: true, showQuickJumper: true }}
                  columns={[
                    {
                      title: 'Nom',
                      dataIndex: 'name',
                      sorter: (a, b) => a.name.localeCompare(b.name),
                    },
                    {
                      title: 'Prix',
                      dataIndex: 'price',
                      align: 'end',
                      render: (v: number) =>
                        new Intl.NumberFormat(locale, {
                          style: 'currency',
                          currency: 'EUR',
                        }).format(v),
                    },
                    {
                      title: 'Statut',
                      dataIndex: 'status',
                      filters: ['draft', 'published', 'archived'].map((s) => ({
                        text: s,
                        value: s,
                      })),
                      onFilter: (value, record) => record.status === value,
                      render: (s: string) => (
                        <Tag
                          color={s === 'published' ? 'green' : s === 'draft' ? 'gold' : 'default'}
                        >
                          {s}
                        </Tag>
                      ),
                    },
                    {
                      title: 'Date',
                      dataIndex: 'createdAt',
                      render: (d: Date) => dayjs(d).format('D MMM YYYY'),
                    },
                    {
                      title: t('common.actions'),
                      key: 'actions',
                      render: () => (
                        <Space>
                          <Button
                            size="small"
                            icon={<EditOutlined />}
                            aria-label={t('common.edit')}
                          />
                          <Button
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                            aria-label={t('common.delete')}
                          />
                        </Space>
                      ),
                    },
                  ]}
                />
              </Card>
            </Col>

            <Col xs={24} lg={10}>
              <Card title={t('common.edit')}>
                <Form layout="vertical">
                  <Form.Item label="Nom" required>
                    <Input placeholder="Produit" prefix={<SearchOutlined />} />
                  </Form.Item>
                  <Form.Item label="Date">
                    <DatePicker style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item label="Période">
                    <DatePicker.RangePicker style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item label="Heure">
                    <TimePicker style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item label="Statut">
                    <Select
                      options={['draft', 'published', 'archived'].map((v) => ({
                        value: v,
                        label: v,
                      }))}
                      placeholder={t('common.search')}
                    />
                  </Form.Item>
                  <Form.Item label={t('theme.dark')}>
                    <Switch />
                  </Form.Item>
                  <Space>
                    <Button type="primary">{t('common.save')}</Button>
                    <Button>{t('common.cancel')}</Button>
                    <Button
                      danger
                      onClick={() =>
                        modal.confirm({ title: t('common.confirm'), content: t('common.delete') })
                      }
                    >
                      {t('common.delete')}
                    </Button>
                  </Space>
                </Form>
              </Card>
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col xs={24} md={12}>
              <Card>
                <Empty description={t('states.emptyDescription')} />
              </Card>
            </Col>
            <Col xs={24} md={12}>
              <Card>
                <Flex vertical gap={12} align="center">
                  <Alert
                    type="error"
                    showIcon
                    title={t('states.errorTitle')}
                    description={t('states.errorDescription')}
                  />
                  <Pagination total={240} showSizeChanger />
                </Flex>
              </Card>
            </Col>
          </Row>
        </Flex>
      </Layout.Content>
    </Layout>
  );
}
