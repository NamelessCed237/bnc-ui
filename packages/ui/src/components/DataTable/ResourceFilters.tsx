import { Button, Col, Flex, Row, Typography } from 'antd';
import { useState, type ReactNode } from 'react';
import { useOptionalResourceRegistry } from '../../core/resources/RegistryContext';
import { pickFields, useFieldText, type AnyField } from '../../fields/helpers';
import { resolveRelationTarget } from '../../fields/relations';
import { useT } from '../../i18n/I18nProvider';
import { cleanFilterValues, FilterControl, filterKind } from './filters';
import type { FilterValues } from './state';

export interface ResourceFiltersProps {
  /** Resource filtrée : ses champs donnent les filtres. */
  resource: string;
  /** Définitions des champs, pour une resource absente du registre. */
  definitions?: Record<string, AnyField>;
  /** Champs filtrés, dans l'ordre. Défaut : les champs marqués `filterable`. */
  fields?: string[];
  value: FilterValues;
  /** Valeurs appliquées. Pour un `useList`, les convertir avec `toCrudFilters(values, definitions)`. */
  onChange: (value: FilterValues) => void;
  /** Une colonne par filtre (panneau étroit, tiroir mobile) au lieu d'une grille. */
  vertical?: boolean;
  /** Contenu ajouté à gauche des boutons. */
  extra?: ReactNode;
}

/**
 * Barre de filtres d'une resource. Chaque filtre dépend du type du champ :
 * liste à choix pour select et boolean, plage pour number et money, période pour date,
 * enregistrements liés pour relation, texte sinon.
 */
export function ResourceFilters({
  resource,
  definitions,
  fields,
  value,
  onChange,
  vertical,
  extra,
}: ResourceFiltersProps) {
  const t = useT();
  const text = useFieldText(resource);
  const registry = useOptionalResourceRegistry();
  const all = (definitions ?? registry?.get(resource)?.fields ?? {}) as Record<string, AnyField>;
  const entries = pickFields(all, fields).flatMap(({ key, config }) => {
    const kind = filterKind(config, fields !== undefined);
    return kind ? [{ key, config, kind }] : [];
  });
  // Brouillon : rien n'est envoyé au serveur avant « Filtrer ».
  const [draft, setDraft] = useState<FilterValues>(value);
  const apply = () => onChange(cleanFilterValues(draft));
  const reset = () => {
    setDraft({});
    onChange({});
  };

  if (!entries.length) return null;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        apply();
      }}
    >
      <Row gutter={[12, 12]} align="bottom">
        {entries.map(({ key, config, kind }) => (
          <Col
            key={key}
            xs={24}
            sm={vertical ? 24 : 12}
            lg={vertical ? 24 : 8}
            xl={vertical ? 24 : 6}
          >
            <Flex vertical gap={4}>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {text.label(key, config)}
              </Typography.Text>
              <FilterControl
                block
                kind={kind}
                resource={resource}
                name={key}
                config={config}
                relation={
                  kind === 'relation' ? resolveRelationTarget(registry, resource, config) : null
                }
                value={draft[key] ?? []}
                onChange={(next) => setDraft({ ...draft, [key]: next as FilterValues[string] })}
                onSubmit={apply}
              />
            </Flex>
          </Col>
        ))}
      </Row>
      <Flex justify="space-between" align="center" gap={8} wrap style={{ marginTop: 12 }}>
        <div>{extra}</div>
        <Flex gap={8}>
          <Button onClick={reset}>{t('common.reset')}</Button>
          <Button type="primary" htmlType="submit">
            {t('crud.table.applyFilter')}
          </Button>
        </Flex>
      </Flex>
    </form>
  );
}
