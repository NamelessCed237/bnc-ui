import { Button, ConfigProvider, DatePicker, Flex, Input, InputNumber, Select } from 'antd';
import type { FilterDropdownProps } from 'antd/es/table/interface';
import dayjs from 'dayjs';
import { type AnyField, type FilterKind, useFieldOptions, useFieldText, useT } from '@bncui/core';
import { RelationSelect, type RelationTarget } from '../../fields/relations';

function Footer({ onReset, onApply }: { onReset: () => void; onApply: () => void }) {
  const t = useT();
  return (
    <Flex justify="space-between" gap={8} style={{ marginTop: 8 }}>
      <Button size="small" type="link" onClick={onReset}>
        {t('common.reset')}
      </Button>
      <Button size="small" type="primary" onClick={onApply}>
        {t('crud.table.applyFilter')}
      </Button>
    </Flex>
  );
}

function AsyncOptions({
  resource,
  name,
  config,
  value,
  onChange,
  width,
}: {
  resource?: string;
  name: string;
  config: AnyField;
  value: Array<string | number | boolean>;
  onChange: (value: Array<string | number | boolean>) => void;
  width: number | string;
}) {
  const { options, loading } = useFieldOptions(config);
  const text = useFieldText(resource);
  return (
    <Select
      mode="multiple"
      allowClear
      loading={loading}
      value={value as Array<string | number>}
      onChange={onChange}
      options={options.map((option) => ({
        value: option.value as string | number,
        label: text.option(name, option),
      }))}
      style={{ width }}
    />
  );
}

export interface FilterControlProps {
  kind: FilterKind;
  resource?: string;
  name: string;
  config: AnyField;
  relation: RelationTarget | null;
  value: Array<string | number | boolean>;
  onChange: (value: Array<string | number | boolean>) => void;
  /** Entrée dans un filtre texte. */
  onSubmit?: () => void;
  /** Largeur pleine (barre de filtres) plutôt que fixe (menu de colonne). */
  block?: boolean;
}

/** Saisie d'un filtre, selon son type : liste, plage de nombres, de dates, relation ou texte. */
export function FilterControl({
  kind,
  resource,
  name,
  config,
  relation,
  value,
  onChange,
  onSubmit,
  block,
}: FilterControlProps) {
  const t = useT();
  const width = (fixed: number) => (block ? '100%' : fixed);
  switch (kind) {
    case 'range':
      return (
        <Flex gap={8} align="center" style={{ width: block ? '100%' : undefined }}>
          <InputNumber
            aria-label={t('crud.table.min')}
            placeholder={t('crud.table.min')}
            value={(value[0] as number | undefined) ?? null}
            onChange={(min) => onChange([min ?? '', value[1] ?? ''])}
            style={{ width: block ? undefined : 110, flex: block ? 1 : undefined }}
          />
          –
          <InputNumber
            aria-label={t('crud.table.max')}
            placeholder={t('crud.table.max')}
            value={(value[1] as number | undefined) ?? null}
            onChange={(max) => onChange([value[0] ?? '', max ?? ''])}
            style={{ width: block ? undefined : 110, flex: block ? 1 : undefined }}
          />
        </Flex>
      );
    case 'date-range':
      return (
        <DatePicker.RangePicker
          style={{ width: block ? '100%' : undefined }}
          value={[
            value[0] ? dayjs(String(value[0])) : null,
            value[1] ? dayjs(String(value[1])) : null,
          ]}
          onChange={(range) =>
            onChange(
              range
                ? [range[0]?.format('YYYY-MM-DD') ?? '', range[1]?.format('YYYY-MM-DD') ?? '']
                : [],
            )
          }
        />
      );
    case 'relation':
      return relation ? (
        <div style={{ width: width(240) }}>
          <RelationSelect
            target={relation}
            multiple
            value={value as Array<string | number>}
            onChange={(next) =>
              onChange((Array.isArray(next) ? next : next === undefined ? [] : [next]) as string[])
            }
          />
        </div>
      ) : null;
    case 'select':
      return config.type === 'boolean' ? (
        <Select
          mode="multiple"
          allowClear
          value={value as boolean[]}
          onChange={(next) => onChange(next)}
          options={[
            { value: true, label: t('common.yes') },
            { value: false, label: t('common.no') },
          ]}
          style={{ width: width(220) }}
        />
      ) : (
        <AsyncOptions
          resource={resource}
          name={name}
          config={config}
          value={value}
          onChange={onChange}
          width={width(220)}
        />
      );
    case 'text':
      return (
        <Input
          autoFocus={!block}
          allowClear={block}
          placeholder={t('common.search')}
          value={value[0] as string | undefined}
          onChange={(event) => onChange(event.target.value ? [event.target.value] : [])}
          onPressEnter={onSubmit}
          style={{ width: width(220) }}
        />
      );
  }
}

/** Contenu du menu de filtre d'une colonne (hors listes à cocher). */
export function FilterDropdown({
  kind,
  resource,
  name,
  config,
  relation,
  dropdown,
}: {
  kind: FilterKind;
  resource?: string;
  name: string;
  config: AnyField;
  relation: RelationTarget | null;
  dropdown: FilterDropdownProps;
}) {
  const { selectedKeys, setSelectedKeys, confirm, clearFilters } = dropdown;
  const apply = () => confirm({ closeDropdown: true });
  const reset = () => {
    clearFilters?.({ confirm: true, closeDropdown: true });
  };
  return (
    <div style={{ padding: 8 }} onKeyDown={(event) => event.stopPropagation()}>
      {/* Listes et calendriers ouverts dans le menu : rendus hors de lui, un clic dessus
          serait vu comme un clic extérieur et fermerait le menu de filtre. */}
      <ConfigProvider getPopupContainer={(node) => node?.parentElement ?? document.body}>
        <FilterControl
          kind={kind}
          resource={resource}
          name={name}
          config={config}
          relation={relation}
          value={selectedKeys as Array<string | number>}
          onChange={(next) => setSelectedKeys(next as Array<string | number>)}
          onSubmit={apply}
        />
      </ConfigProvider>
      <Footer onReset={reset} onApply={apply} />
    </div>
  );
}
