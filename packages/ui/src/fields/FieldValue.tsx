import { FileOutlined } from '@ant-design/icons';
import { Image, Space, Tag, Typography } from 'antd';
import { useT } from '../i18n/I18nProvider';
import { isEmpty, useFieldOptions, useFieldText, useFormatters, type AnyField } from './helpers';
import { RelationValue, useRelationTarget } from './relations';

export interface FieldValueProps {
  resource?: string;
  name: string;
  config: AnyField;
  value: unknown;
  record?: Record<string, unknown>;
  /** Affichage compact (cellule de tableau). */
  compact?: boolean;
}

function OptionsValue({ resource, name, config, value }: FieldValueProps) {
  const { options } = useFieldOptions(config);
  const text = useFieldText(resource);
  const values = Array.isArray(value) ? value : [value];
  return (
    <Space size={[4, 4]} wrap>
      {values.map((item) => {
        const option = options.find((candidate) => String(candidate.value) === String(item)) ?? {
          value: item as string,
        };
        return (
          <Tag key={String(item)} color={option.color} style={{ marginInlineEnd: 0 }}>
            {text.option(name, option)}
          </Tag>
        );
      })}
    </Space>
  );
}

function RelationField({ resource, config, value }: FieldValueProps) {
  const target = useRelationTarget(resource, config);
  if (!target) return <>{String(value)}</>;
  return <RelationValue target={target} value={value} />;
}

function Files({ config, value, compact }: FieldValueProps) {
  const urls = (Array.isArray(value) ? value : [value]) as string[];
  if (config.type === 'image') {
    const size = compact ? 40 : 96;
    return (
      <Image.PreviewGroup>
        <Space size={4} wrap>
          {(compact ? urls.slice(0, 3) : urls).map((url) => (
            <Image
              key={url}
              src={url}
              width={size}
              height={size}
              style={{ objectFit: 'cover', borderRadius: 6 }}
            />
          ))}
          {compact && urls.length > 3 ? <Tag>+{urls.length - 3}</Tag> : null}
        </Space>
      </Image.PreviewGroup>
    );
  }
  return (
    <Space orientation="vertical" size={0}>
      {urls.map((url) => (
        <Typography.Link key={url} href={url} target="_blank" rel="noreferrer">
          <FileOutlined />{' '}
          {url.startsWith('data:') ? 'fichier' : decodeURIComponent(url.split('/').pop() ?? url)}
        </Typography.Link>
      ))}
    </Space>
  );
}

/** Affichage d'une valeur selon le type de son champ (tableau, fiche détail). */
export function FieldValue(props: FieldValueProps) {
  const { config, value, record, compact } = props;
  const t = useT();
  const format = useFormatters();

  if (config.render) return <>{config.render(value, record ?? {})}</>;
  if (isEmpty(value) && config.type !== 'boolean')
    return <Typography.Text type="secondary">—</Typography.Text>;

  switch (config.type) {
    case 'money':
      return <>{format.money(Number(value), config.currency)}</>;
    case 'number':
      return <>{format.number(Number(value))}</>;
    case 'boolean':
      return (
        <Tag color={value ? 'success' : 'default'}>{t(value ? 'common.yes' : 'common.no')}</Tag>
      );
    case 'date':
      return <>{format.date(value as string)}</>;
    case 'datetime':
      return <>{format.datetime(value as string)}</>;
    case 'select':
    case 'multiselect':
    case 'tags':
      return <OptionsValue {...props} />;
    case 'relation':
      return <RelationField {...props} />;
    case 'upload':
    case 'image':
      return <Files {...props} />;
    case 'email':
      return <Typography.Link href={`mailto:${String(value)}`}>{String(value)}</Typography.Link>;
    case 'url':
      return (
        <Typography.Link href={String(value)} target="_blank" rel="noreferrer">
          {String(value)}
        </Typography.Link>
      );
    case 'password':
      return <>••••••</>;
    case 'textarea':
      return compact ? (
        <Typography.Text ellipsis={{ tooltip: String(value) }} style={{ maxWidth: 240 }}>
          {String(value)}
        </Typography.Text>
      ) : (
        <Typography.Paragraph style={{ whiteSpace: 'pre-wrap', marginBottom: 0 }}>
          {String(value)}
        </Typography.Paragraph>
      );
    default:
      return <>{typeof value === 'object' ? JSON.stringify(value) : String(value)}</>;
  }
}
