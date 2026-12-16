import { PlusOutlined, UploadOutlined } from '@ant-design/icons';
import {
  Button,
  DatePicker,
  Input,
  InputNumber,
  Select,
  Switch,
  Upload,
  type UploadFile,
} from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useDataProviders } from '../data/DataContext';
import { useT } from '../i18n/I18nProvider';
import { useFieldOptions, useFieldText, useFormatters, type AnyField } from './helpers';
import { RelationSelect, useRelationTarget } from './relations';

export interface FieldInputProps {
  /** Resource du champ (clés i18n, relations). */
  resource?: string;
  name: string;
  config: AnyField;
  value?: unknown;
  onChange?: (value: unknown) => void;
  id?: string;
  disabled?: boolean;
}

function SelectInput({
  resource,
  name,
  config,
  value,
  onChange,
  id,
  disabled,
  placeholder,
}: FieldInputProps & { placeholder?: string }) {
  const { options, loading } = useFieldOptions(config);
  const text = useFieldText(resource);
  const mode =
    config.type === 'multiselect' ? 'multiple' : config.type === 'tags' ? 'tags' : undefined;
  return (
    <Select
      id={id}
      mode={mode}
      allowClear
      loading={loading}
      disabled={disabled}
      placeholder={placeholder}
      value={value as never}
      onChange={(next: unknown) => onChange?.(next ?? undefined)}
      options={options.map((option) => ({
        value: option.value as string | number,
        label: text.option(name, option),
      }))}
      showSearch={options.length > 8 ? { optionFilterProp: 'label' } : undefined}
      style={{ width: '100%' }}
    />
  );
}

function RelationInput({
  resource,
  config,
  value,
  onChange,
  id,
  disabled,
  placeholder,
}: FieldInputProps & { placeholder?: string }) {
  const target = useRelationTarget(resource, config);
  if (!target) return <Input id={id} disabled />;
  return (
    <RelationSelect
      target={target}
      id={id}
      multiple={config.multiple}
      disabled={disabled}
      placeholder={placeholder}
      value={value as never}
      onChange={onChange}
    />
  );
}

async function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('read error'));
    reader.readAsDataURL(file);
  });
}

const fileName = (url: string) =>
  url.startsWith('data:')
    ? 'fichier'
    : decodeURIComponent(url.split(/[?#]/)[0]?.split('/').pop() ?? url);

/** Envoi de fichiers : la valeur est l'URL (ou la liste d'URL si `multiple`). */
function UploadInput({ resource, config, value, onChange, id, disabled }: FieldInputProps) {
  const t = useT();
  const provider = useDataProviders().default;
  const image = config.type === 'image';
  const urls = (Array.isArray(value) ? value : value ? [value] : []) as string[];
  const [pending, setPending] = useState<UploadFile[]>([]);

  const fileList: UploadFile[] = [
    ...urls.map((url, index) => ({
      uid: `done-${index}-${url.slice(-24)}`,
      name: fileName(url),
      status: 'done' as const,
      url,
    })),
    ...pending,
  ];
  const emit = (next: string[]) => onChange?.(config.multiple ? next : next[0]);

  return (
    <Upload
      id={id}
      disabled={disabled}
      listType={image ? 'picture-card' : 'text'}
      accept={image ? 'image/*' : (config.inputProps?.accept as string | undefined)}
      multiple={config.multiple}
      maxCount={config.multiple ? undefined : 1}
      fileList={fileList}
      customRequest={async ({ file, onSuccess, onError }) => {
        const upload = file as File & { uid: string };
        setPending((items) => [
          ...items,
          { uid: upload.uid, name: upload.name, status: 'uploading' },
        ]);
        try {
          const url = provider?.upload
            ? (await provider.upload({ file: upload, resource })).url
            : await readAsDataUrl(upload);
          setPending((items) => items.filter((item) => item.uid !== upload.uid));
          emit(config.multiple ? [...urls, url] : [url]);
          onSuccess?.({ url });
        } catch (error) {
          setPending((items) =>
            items.map((item) =>
              item.uid === upload.uid ? { ...item, status: 'error' as const } : item,
            ),
          );
          onError?.(error as Error);
        }
      }}
      onRemove={(file) => {
        if (file.url) emit(urls.filter((url) => url !== file.url));
        else setPending((items) => items.filter((item) => item.uid !== file.uid));
        return true;
      }}
    >
      {config.multiple || urls.length === 0 ? (
        image ? (
          <button
            type="button"
            style={{ border: 0, background: 'none', cursor: 'pointer', color: 'inherit' }}
          >
            <PlusOutlined />
            <div style={{ marginTop: 8 }}>{t('crud.form.upload')}</div>
          </button>
        ) : (
          <Button icon={<UploadOutlined />}>{t('crud.form.upload')}</Button>
        )
      ) : null}
    </Upload>
  );
}

/** Saisie d'un champ selon son type. S'utilise dans un `Form.Item` (qui fournit value et onChange). */
export function FieldInput(props: FieldInputProps) {
  const { resource, config, value, onChange, id, disabled } = props;
  const text = useFieldText(resource);
  const format = useFormatters();
  const placeholder = text.optional(config.placeholder);
  const extra = config.inputProps ?? {};
  const change = (next: unknown) => onChange?.(next);

  if (config.input) return <>{config.input({ value, onChange: change, id, disabled })}</>;

  switch (config.type) {
    case 'textarea':
      return (
        <Input.TextArea
          id={id}
          disabled={disabled}
          placeholder={placeholder}
          autoSize={{ minRows: 3, maxRows: 10 }}
          value={value as string | undefined}
          onChange={(event) => change(event.target.value)}
          {...extra}
        />
      );
    case 'password':
      return (
        <Input.Password
          id={id}
          disabled={disabled}
          autoComplete="new-password"
          value={value as string | undefined}
          onChange={(event) => change(event.target.value)}
          {...extra}
        />
      );
    case 'number':
    case 'money':
      return (
        <InputNumber
          id={id}
          disabled={disabled}
          placeholder={placeholder}
          style={{ width: '100%' }}
          value={value as number | undefined}
          onChange={(next) => change(next ?? undefined)}
          {...(config.type === 'money'
            ? { precision: 2, min: 0, suffix: format.currencySymbol(config.currency) }
            : {})}
          {...extra}
        />
      );
    case 'boolean':
      return (
        <Switch id={id} disabled={disabled} checked={Boolean(value)} onChange={change} {...extra} />
      );
    case 'date':
    case 'datetime': {
      const withTime = config.type === 'datetime';
      return (
        <DatePicker
          id={id}
          disabled={disabled}
          showTime={withTime ? { format: 'HH:mm' } : undefined}
          style={{ width: '100%' }}
          value={value ? dayjs(value as string) : null}
          onChange={(date) =>
            change(date ? (withTime ? date.toISOString() : date.format('YYYY-MM-DD')) : undefined)
          }
          {...extra}
        />
      );
    }
    case 'select':
    case 'multiselect':
    case 'tags':
      return <SelectInput {...props} placeholder={placeholder} />;
    case 'relation':
      return <RelationInput {...props} placeholder={placeholder} />;
    case 'upload':
    case 'image':
      return <UploadInput {...props} />;
    case 'email':
    case 'url':
    case 'text':
    case 'custom':
      return (
        <Input
          id={id}
          type={config.type === 'email' ? 'email' : config.type === 'url' ? 'url' : 'text'}
          disabled={disabled}
          placeholder={placeholder ?? (config.type === 'url' ? 'https://' : undefined)}
          value={value as string | undefined}
          onChange={(event) => change(event.target.value)}
          {...extra}
        />
      );
  }
}
