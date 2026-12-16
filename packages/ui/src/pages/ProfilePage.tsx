import { UserOutlined } from '@ant-design/icons';
import { App, Avatar, Button, Card, Descriptions, Flex, Form, Input, Tag, Typography } from 'antd';
import { useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { useAuth } from '../core/auth/AuthContext';
import type { Identity } from '../core/auth/types';
import { useT } from '../i18n/I18nProvider';

export function ProfilePage() {
  const { identity, roles, provider, refresh } = useAuth();
  const { message } = App.useApp();
  const t = useT();
  const [saving, setSaving] = useState(false);
  const editable = !!provider?.updateProfile;

  const onFinish = async (values: Partial<Identity>) => {
    if (!provider?.updateProfile) return;
    setSaving(true);
    try {
      await provider.updateProfile(values);
      await refresh();
      void message.success(t('profile.updated'));
    } catch {
      void message.error(t('states.errorTitle'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title={t('profile.title')} />
      <Card style={{ maxWidth: 720 }}>
        <Flex align="center" gap={16} style={{ marginBottom: 24 }}>
          <Avatar size={64} src={identity?.avatar} icon={<UserOutlined />} />
          <div>
            <Typography.Title level={4} style={{ margin: 0 }}>
              {identity?.name}
            </Typography.Title>
            <Typography.Text type="secondary">{identity?.email}</Typography.Text>
          </div>
        </Flex>

        <Descriptions column={1} style={{ marginBottom: editable ? 24 : 0 }}>
          <Descriptions.Item label={t('profile.roles')}>
            {roles.length
              ? roles.map((role) => <Tag key={role}>{role}</Tag>)
              : t('profile.noRoles')}
          </Descriptions.Item>
        </Descriptions>

        {editable ? (
          <Form<Partial<Identity>>
            layout="vertical"
            initialValues={{ name: identity?.name, email: identity?.email }}
            onFinish={onFinish}
          >
            <Form.Item name="name" label={t('profile.name')} rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item name="email" label={t('profile.email')} rules={[{ type: 'email' }]}>
              <Input />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={saving}>
              {t('common.save')}
            </Button>
          </Form>
        ) : (
          <Typography.Text type="secondary">{t('profile.readOnly')}</Typography.Text>
        )}
      </Card>
    </>
  );
}
