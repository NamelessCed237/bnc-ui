import {
  type AnyField,
  type CrudFilter,
  type Id,
  normalizeOptions,
  recordLabel,
  type RelationTarget,
  useFieldAccess,
  useFieldOptions,
  useFieldText,
  useList,
  useMany,
  useRelationTarget,
  useT,
} from '@bncui/core';
import { useDeferredValue, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Chip, HelperText, IconButton, Switch, Text, TextInput } from 'react-native-paper';
import { OptionPicker } from './OptionPicker';

type Row = Record<string, unknown>;

export interface FieldInputProps {
  resource: string;
  field: string;
  config: AnyField;
  label: string;
  value: unknown;
  onChange: (value: unknown) => void;
  disabled?: boolean;
  error?: string;
  help?: string;
  placeholder?: string;
}

const KEYBOARD: Record<string, 'email-address' | 'url' | 'decimal-pad' | 'default'> = {
  email: 'email-address',
  url: 'url',
  number: 'decimal-pad',
  money: 'decimal-pad',
};

/** Saisie d'un champ selon son type, avec React Native Paper. */
export function FieldInput(props: FieldInputProps) {
  const { config, value, onChange, disabled, error, help, label } = props;
  if (config.native?.input) {
    return (
      <View>
        <Text variant="labelLarge">{label}</Text>
        {config.native.input({ value, onChange, disabled, id: props.field })}
        <Helper error={error} help={help} />
      </View>
    );
  }
  switch (config.type) {
    case 'boolean':
      return (
        <View>
          <View style={styles.switchRow}>
            <Text variant="bodyLarge" style={styles.switchLabel}>
              {label}
            </Text>
            <Switch
              value={!!value}
              disabled={disabled}
              onValueChange={onChange}
              accessibilityLabel={label}
            />
          </View>
          <Helper error={error} help={help} />
        </View>
      );
    case 'select':
    case 'multiselect':
      return <SelectInput {...props} />;
    case 'relation':
      return <RelationInput {...props} />;
    case 'tags':
      return config.options ? <SelectInput {...props} /> : <TagsInput {...props} />;
    case 'number':
    case 'money':
      return <NumberInput {...props} />;
    case 'date':
    case 'datetime':
      return <DateInput {...props} />;
    case 'image':
    case 'upload':
      return <FilesInput {...props} />;
    default:
      return <TextField {...props} />;
  }
}

function Helper({ error, help }: { error?: string; help?: string }) {
  if (!error && !help) return null;
  return (
    <HelperText type={error ? 'error' : 'info'} visible>
      {error ?? help}
    </HelperText>
  );
}

function TextField({
  config,
  label,
  value,
  onChange,
  disabled,
  error,
  help,
  placeholder,
}: FieldInputProps) {
  const multiline = config.type === 'textarea';
  return (
    <View>
      <TextInput
        mode="outlined"
        label={label}
        placeholder={placeholder}
        value={value === undefined || value === null ? '' : String(value)}
        onChangeText={(text) => onChange(text)}
        disabled={disabled}
        error={!!error}
        multiline={multiline}
        numberOfLines={multiline ? 4 : undefined}
        secureTextEntry={config.type === 'password'}
        keyboardType={KEYBOARD[config.type] ?? 'default'}
        autoCapitalize={
          config.type === 'email' || config.type === 'url' || config.type === 'password'
            ? 'none'
            : 'sentences'
        }
        autoCorrect={config.type !== 'email' && config.type !== 'url'}
        {...(config.inputProps as object)}
      />
      <Helper error={error} help={help} />
    </View>
  );
}

function NumberInput({
  config,
  label,
  value,
  onChange,
  disabled,
  error,
  help,
  placeholder,
}: FieldInputProps) {
  // Le texte saisi est gardé tel quel (« 12, » en cours de frappe) ; la valeur est un nombre.
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (typeof value === 'number' ? String(value) : '');
  return (
    <View>
      <TextInput
        mode="outlined"
        label={label}
        placeholder={placeholder}
        value={shown}
        keyboardType="decimal-pad"
        disabled={disabled}
        error={!!error}
        right={
          config.type === 'money' && config.currency ? (
            <TextInput.Affix text={config.currency} />
          ) : undefined
        }
        onChangeText={(text) => {
          setDraft(text);
          const normalized = text.replace(',', '.').trim();
          const parsed = Number(normalized);
          onChange(normalized === '' ? undefined : Number.isNaN(parsed) ? text : parsed);
        }}
        onBlur={() => setDraft(null)}
      />
      <Helper error={error} help={help} />
    </View>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Date « AAAA-MM-JJ » (date) ou « AAAA-MM-JJ HH:mm » (datetime, envoyée en ISO). */
function DateInput({ config, label, value, onChange, disabled, error, help }: FieldInputProps) {
  const withTime = config.type === 'datetime';
  const format = (raw: unknown) => {
    if (typeof raw !== 'string' || !raw) return '';
    if (!withTime) return raw.slice(0, 10);
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return raw;
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };
  const [draft, setDraft] = useState<string | null>(null);
  const pattern = withTime ? /^\d{4}-\d{2}-\d{2}( \d{2}:\d{2})?$/ : /^\d{4}-\d{2}-\d{2}$/;
  return (
    <View>
      <TextInput
        mode="outlined"
        label={label}
        placeholder={withTime ? 'AAAA-MM-JJ HH:mm' : 'AAAA-MM-JJ'}
        value={draft ?? format(value)}
        keyboardType="numbers-and-punctuation"
        disabled={disabled}
        error={!!error}
        right={<TextInput.Icon icon="calendar" />}
        onChangeText={(text) => {
          setDraft(text);
          if (text.trim() === '') onChange(undefined);
          else if (pattern.test(text.trim())) {
            const clean = text.trim();
            onChange(withTime ? new Date(clean.replace(' ', 'T')).toISOString() : clean);
          } else onChange(text);
        }}
        onBlur={() => setDraft(null)}
      />
      <Helper error={error} help={help} />
    </View>
  );
}

function SelectInput({
  resource,
  field,
  config,
  label,
  value,
  onChange,
  disabled,
  error,
  help,
}: FieldInputProps) {
  const text = useFieldText(resource);
  const { options, loading } = useFieldOptions(config);
  const multiple = config.type === 'multiselect' || config.type === 'tags' || !!config.multiple;
  return (
    <OptionPicker
      label={label}
      options={(options.length ? options : normalizeOptions([])).map((option) => ({
        value: option.value,
        label: text.option(field, option),
      }))}
      value={value}
      onChange={onChange}
      multiple={multiple}
      disabled={disabled}
      error={error}
      help={help}
      loading={loading}
    />
  );
}

function RelationInput(props: FieldInputProps) {
  const target = useRelationTarget(props.resource, props.config);
  if (!target) return <TextField {...props} />;
  return <RelationPicker {...props} target={target} />;
}

/** Choix d'enregistrements liés, avec recherche côté serveur. */
function RelationPicker({
  target,
  config,
  label,
  value,
  onChange,
  disabled,
  error,
  help,
}: FieldInputProps & { target: RelationTarget }) {
  const access = useFieldAccess();
  const [query, setQuery] = useState('');
  const search = useDeferredValue(query);
  const fields = (target.resource?.fields ?? {}) as Record<string, AnyField>;
  const searchFields = Object.entries(fields)
    .filter(([, field]) => field.searchable && access.canView(field))
    .map(([key]) => key);
  const filters = (config.inputProps?.filters as CrudFilter[] | undefined) ?? [];
  const list = useList<Row>({
    resource: target.name,
    pagination: { current: 1, pageSize: 25 },
    filters,
    search: search || undefined,
    meta: searchFields.length ? { searchFields } : undefined,
  });
  const ids = (
    Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]
  ) as Id[];
  const chosen = useMany<Row>({ resource: target.name, ids, enabled: ids.length > 0 });
  const labelOf = (record: Row) => recordLabel(target.resource, record, target.labelField);
  const options = (list.data?.data ?? []).map((record) => ({
    value: record[target.idField] as string | number,
    label: labelOf(record),
  }));
  const display = ids
    .map((id) => {
      const record = chosen.data?.find((item) => String(item[target.idField]) === String(id));
      return record ? labelOf(record) : `#${String(id)}`;
    })
    .join(', ');
  return (
    <OptionPicker
      label={label}
      options={options}
      value={value}
      onChange={onChange}
      multiple={!!config.multiple}
      disabled={disabled}
      error={error}
      help={help}
      loading={list.isLoading}
      onSearch={setQuery}
      display={display}
    />
  );
}

/** Tags libres : saisie puis « Entrée ». */
function TagsInput({ label, value, onChange, disabled, error, help }: FieldInputProps) {
  const t = useT();
  const [draft, setDraft] = useState('');
  const tags = Array.isArray(value) ? (value as string[]) : [];
  const add = () => {
    const tag = draft.trim();
    if (tag && !tags.includes(tag)) onChange([...tags, tag]);
    setDraft('');
  };
  return (
    <View>
      <TextInput
        mode="outlined"
        label={label}
        value={draft}
        disabled={disabled}
        error={!!error}
        onChangeText={setDraft}
        onSubmitEditing={add}
        submitBehavior="submit"
        right={<TextInput.Icon icon="plus" onPress={add} accessibilityLabel={t('common.add')} />}
      />
      <View style={styles.chips}>
        {tags.map((tag) => (
          <Chip
            key={tag}
            compact
            disabled={disabled}
            onClose={() => onChange(tags.filter((item) => item !== tag))}
          >
            {tag}
          </Chip>
        ))}
      </View>
      <Helper error={error} help={help} />
    </View>
  );
}

/** Images et fichiers : aperçu, retrait, ajout par adresse (https://… ou data:). */
function FilesInput({ config, label, value, onChange, disabled, error, help }: FieldInputProps) {
  const t = useT();
  const [draft, setDraft] = useState('');
  const multiple = !!config.multiple;
  const items = (
    Array.isArray(value)
      ? value
      : value === undefined || value === null || value === ''
        ? []
        : [value]
  ) as unknown[];
  const uriOf = (item: unknown) =>
    typeof item === 'string' ? item : ((item as { url?: string } | null)?.url ?? '');
  const nameOf = (item: unknown, index: number) =>
    (item as { name?: string } | null)?.name ??
    (uriOf(item).startsWith('data:')
      ? `#${index + 1}`
      : uriOf(item).split('/').pop() || `#${index + 1}`);
  const update = (next: unknown[]) => onChange(multiple ? next : next[0]);
  const add = () => {
    const uri = draft.trim();
    if (uri) update(multiple ? [...items, uri] : [uri]);
    setDraft('');
  };
  return (
    <View>
      <Text variant="bodySmall">{label}</Text>
      <View style={styles.files}>
        {items.map((item, index) => (
          <View key={`${index}:${uriOf(item).slice(-24)}`} style={styles.file}>
            {config.type === 'image' && uriOf(item) ? (
              <Image
                source={{ uri: uriOf(item) }}
                style={styles.preview}
                accessibilityLabel={nameOf(item, index)}
              />
            ) : (
              <Chip compact icon="paperclip">
                {nameOf(item, index)}
              </Chip>
            )}
            {disabled ? null : (
              <IconButton
                icon="close"
                size={14}
                mode="contained"
                style={styles.remove}
                accessibilityLabel={t('common.delete')}
                onPress={() => update(items.filter((_, position) => position !== index))}
              />
            )}
          </View>
        ))}
      </View>
      {disabled || (!multiple && items.length) ? null : (
        <TextInput
          mode="outlined"
          dense
          label={t('crud.form.upload')}
          placeholder="https://…"
          value={draft}
          autoCapitalize="none"
          keyboardType="url"
          error={!!error}
          onChangeText={setDraft}
          onSubmitEditing={add}
          submitBehavior="submit"
          right={<TextInput.Icon icon="plus" onPress={add} accessibilityLabel={t('common.add')} />}
        />
      )}
      <Helper error={error} help={help} />
    </View>
  );
}

const styles = StyleSheet.create({
  files: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 6 },
  file: { position: 'relative' },
  preview: { width: 72, height: 72, borderRadius: 8 },
  remove: { position: 'absolute', top: -10, right: -10, margin: 0 },
  switchRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  switchLabel: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
});
