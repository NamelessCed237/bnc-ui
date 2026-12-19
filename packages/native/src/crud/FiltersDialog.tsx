import { type AnyField, type FilterValues, type ResourceListState, useT } from '@bncui/core';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Dialog, Portal, RadioButton, Text } from 'react-native-paper';
import { FieldInput } from '../fields/FieldInput';

type Entry = ResourceListState['filterEntries'][number];

/** Filtres d'une liste, déduits des champs `filterable` (choix, intervalle, dates, relation, texte). */
export function FiltersDialog({
  resource,
  list,
  visible,
  onDismiss,
}: {
  resource: string;
  list: ResourceListState;
  visible: boolean;
  onDismiss: () => void;
}) {
  const t = useT();
  const [draft, setDraft] = useState<FilterValues>(list.filters);
  const [opened, setOpened] = useState(visible);
  // Le brouillon repart des filtres appliqués à chaque ouverture.
  if (visible !== opened) {
    setOpened(visible);
    if (visible) setDraft(list.filters);
  }

  const set = (key: string, values: unknown[]) => {
    const next = { ...draft };
    if (values.every((value) => value === undefined || value === null || value === ''))
      delete next[key];
    else next[key] = values as FilterValues[string];
    setDraft(next);
  };

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss} style={styles.dialog}>
        <Dialog.Title>{t('crud.table.filters')}</Dialog.Title>
        <Dialog.ScrollArea style={styles.area}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {list.filterEntries.map((entry) => (
              <FilterInput
                key={entry.key}
                resource={resource}
                entry={entry}
                values={draft[entry.key] ?? []}
                onChange={(values) => set(entry.key, values)}
              />
            ))}
          </ScrollView>
        </Dialog.ScrollArea>
        <Dialog.Actions>
          <Button
            onPress={() => {
              list.setFilters({});
              onDismiss();
            }}
          >
            {t('common.reset')}
          </Button>
          <Button
            mode="contained"
            onPress={() => {
              list.setFilters(draft);
              onDismiss();
            }}
          >
            {t('crud.table.applyFilter')}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

function FilterInput({
  resource,
  entry,
  values,
  onChange,
}: {
  resource: string;
  entry: Entry;
  values: unknown[];
  onChange: (values: unknown[]) => void;
}) {
  const t = useT();
  const common = { resource, field: entry.key, label: entry.label };
  switch (entry.kind) {
    case 'range':
    case 'date-range': {
      const type = entry.kind === 'range' ? entry.config.type : 'date';
      const config = { ...entry.config, type, required: false } as AnyField;
      return (
        <View style={styles.group}>
          <Text variant="labelLarge">{entry.label}</Text>
          <View style={styles.row}>
            <View style={styles.half}>
              <FieldInput
                {...common}
                config={config}
                label={t('crud.table.min')}
                value={values[0]}
                onChange={(value) => onChange([value, values[1]])}
              />
            </View>
            <View style={styles.half}>
              <FieldInput
                {...common}
                config={config}
                label={t('crud.table.max')}
                value={values[1]}
                onChange={(value) => onChange([values[0], value])}
              />
            </View>
          </View>
        </View>
      );
    }
    case 'select': {
      if (entry.config.type === 'boolean') {
        const current = values[0] === undefined ? '' : String(values[0]);
        return (
          <View style={styles.group}>
            <Text variant="labelLarge">{entry.label}</Text>
            <RadioButton.Group
              value={current}
              onValueChange={(value) => onChange(value === '' ? [] : [value === 'true'])}
            >
              <View style={styles.row}>
                <RadioButton.Item style={styles.radio} label={t('common.yes')} value="true" />
                <RadioButton.Item style={styles.radio} label={t('common.no')} value="false" />
              </View>
            </RadioButton.Group>
          </View>
        );
      }
      return (
        <FieldInput
          {...common}
          config={{ ...entry.config, type: 'multiselect', required: false } as AnyField}
          value={values}
          onChange={(value) => onChange((value as unknown[] | undefined) ?? [])}
        />
      );
    }
    case 'relation':
      return (
        <FieldInput
          {...common}
          config={{ ...entry.config, multiple: true, required: false } as AnyField}
          value={values}
          onChange={(value) => onChange((value as unknown[] | undefined) ?? [])}
        />
      );
    default:
      return (
        <FieldInput
          {...common}
          config={{ type: 'text' } as AnyField}
          value={values[0]}
          onChange={(value) => onChange(value === '' || value === undefined ? [] : [value])}
        />
      );
  }
}

const styles = StyleSheet.create({
  dialog: { maxHeight: '90%' },
  area: { paddingHorizontal: 0, maxHeight: 520 },
  content: { padding: 16, gap: 12 },
  group: { gap: 6 },
  row: { flexDirection: 'row', gap: 8 },
  half: { flex: 1 },
  radio: { paddingHorizontal: 0 },
});
