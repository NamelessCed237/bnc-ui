import { Card, Checkbox, Descriptions, Flex, Skeleton, Typography } from 'antd';
import type { MouseEvent, ReactNode } from 'react';
import type { ColumnConfig, Id } from '../../core/resources/types';
import { useResolveText } from '../../core/text';
import { FieldValue } from '../../fields/FieldValue';
import { useFieldText, type AnyField } from '../../fields/helpers';

type Row = Record<string, unknown>;

export interface CardListProps {
  resource: string;
  rows: Row[];
  idField: string;
  definitions: Record<string, AnyField>;
  columns: Array<ColumnConfig<Row>>;
  /** Titre de la carte (libellé de l'enregistrement). */
  title: (record: Row) => string;
  actions: (record: Row) => ReactNode;
  selected?: Id[];
  onSelect?: (record: Row, checked: boolean) => void;
  onCardClick?: (record: Row, event: MouseEvent) => void;
  loading?: boolean;
  empty: ReactNode;
}

/** Enregistrements en cartes : la présentation du tableau sur petit écran. */
export function CardList({
  resource,
  rows,
  idField,
  definitions,
  columns,
  title,
  actions,
  selected,
  onSelect,
  onCardClick,
  loading,
  empty,
}: CardListProps) {
  const text = useFieldText(resource);
  const resolve = useResolveText();

  if (loading && !rows.length) {
    return (
      <Flex vertical gap={8}>
        {[0, 1, 2].map((key) => (
          <Card key={key} size="small">
            <Skeleton active paragraph={{ rows: 2 }} />
          </Card>
        ))}
      </Flex>
    );
  }
  if (!rows.length) return <>{empty}</>;

  return (
    <Flex vertical gap={8} role="list" style={{ opacity: loading ? 0.6 : 1 }}>
      {rows.map((record) => {
        const id = record[idField] as Id;
        const heading = title(record);
        // Le champ qui sert déjà de titre n'est pas répété dans la carte.
        const shown = columns.filter((column) => String(record[column.field] ?? '') !== heading);
        return (
          <Card
            key={String(id)}
            role="listitem"
            size="small"
            hoverable={Boolean(onCardClick)}
            onClick={onCardClick ? (event) => onCardClick(record, event) : undefined}
            title={
              <Flex align="center" gap={8} style={{ minWidth: 0 }}>
                {onSelect ? (
                  <Checkbox
                    aria-label={heading}
                    checked={selected?.some((item) => String(item) === String(id))}
                    onChange={(event) => onSelect(record, event.target.checked)}
                  />
                ) : null}
                <Typography.Text strong ellipsis>
                  {heading}
                </Typography.Text>
              </Flex>
            }
            extra={actions(record)}
          >
            <Descriptions
              size="small"
              column={1}
              colon={false}
              items={shown.map(({ field, title: columnTitle, render }) => {
                const config = definitions[field] ?? { type: 'text' };
                return {
                  key: field,
                  label:
                    columnTitle !== undefined ? resolve(columnTitle) : text.label(field, config),
                  children: render ? (
                    render(record[field], record)
                  ) : (
                    <FieldValue
                      compact
                      resource={resource}
                      name={field}
                      config={config}
                      value={record[field]}
                      record={record}
                    />
                  ),
                };
              })}
            />
          </Card>
        );
      })}
    </Flex>
  );
}
