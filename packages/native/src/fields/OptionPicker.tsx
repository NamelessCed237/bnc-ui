import { useT } from '@bncui/core';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Button,
  Checkbox,
  Dialog,
  HelperText,
  List,
  Portal,
  RadioButton,
  Searchbar,
  TextInput,
} from 'react-native-paper';

export interface PickerOption {
  value: string | number | boolean;
  label: string;
}

export interface OptionPickerProps {
  label: string;
  options: PickerOption[];
  value: unknown;
  onChange: (value: unknown) => void;
  multiple?: boolean;
  disabled?: boolean;
  error?: string;
  help?: string;
  loading?: boolean;
  /** Recherche côté serveur (relations) : appelée à chaque saisie. */
  onSearch?: (text: string) => void;
  /** Libellé affiché pour la valeur choisie, si elle n'est pas dans `options` (relation). */
  display?: string;
  /** Bouton pour vider le choix. Défaut : true. */
  allowClear?: boolean;
}

/** Choix dans une liste (une ou plusieurs valeurs), ouvert dans une boîte de dialogue. */
export function OptionPicker({
  label,
  options,
  value,
  onChange,
  multiple,
  disabled,
  error,
  help,
  loading,
  onSearch,
  display,
  allowClear = true,
}: OptionPickerProps) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = (
    Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]
  ).map(String);
  const shown =
    display ??
    options
      .filter((option) => selected.includes(String(option.value)))
      .map((option) => option.label)
      .join(', ');
  const visible =
    onSearch || !query
      ? options
      : options.filter((option) => option.label.toLowerCase().includes(query.toLowerCase()));

  const toggle = (option: PickerOption) => {
    if (!multiple) {
      onChange(option.value);
      setOpen(false);
      return;
    }
    const current = Array.isArray(value) ? value : [];
    onChange(
      selected.includes(String(option.value))
        ? current.filter((item) => String(item) !== String(option.value))
        : [...current, option.value],
    );
  };

  return (
    <View>
      <Pressable
        disabled={disabled}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <View pointerEvents="none">
          <TextInput
            mode="outlined"
            label={label}
            value={shown}
            editable={false}
            disabled={disabled}
            error={!!error}
            // Un simple texte : une icône (bouton) dans ce bouton serait invalide sur le web.
            right={<TextInput.Affix text="▾" />}
          />
        </View>
      </Pressable>
      {error || help ? (
        <HelperText type={error ? 'error' : 'info'} visible>
          {error ?? help}
        </HelperText>
      ) : null}
      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)} style={styles.dialog}>
          <Dialog.Title>{label}</Dialog.Title>
          {options.length > 8 || onSearch ? (
            <Searchbar
              style={styles.search}
              placeholder={t('crud.table.searchPlaceholder')}
              value={query}
              onChangeText={(text) => {
                setQuery(text);
                onSearch?.(text);
              }}
            />
          ) : null}
          <Dialog.ScrollArea style={styles.area}>
            {loading ? (
              <ActivityIndicator style={styles.loading} />
            ) : (
              <FlatList
                data={visible}
                keyExtractor={(option) => String(option.value)}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => {
                  const checked = selected.includes(String(item.value));
                  return (
                    <List.Item
                      title={item.label}
                      onPress={() => toggle(item)}
                      left={() =>
                        multiple ? (
                          <Checkbox
                            status={checked ? 'checked' : 'unchecked'}
                            onPress={() => toggle(item)}
                          />
                        ) : (
                          <RadioButton
                            value={String(item.value)}
                            status={checked ? 'checked' : 'unchecked'}
                            onPress={() => toggle(item)}
                          />
                        )
                      }
                    />
                  );
                }}
              />
            )}
          </Dialog.ScrollArea>
          <Dialog.Actions>
            {allowClear && selected.length ? (
              <Button
                onPress={() => {
                  onChange(multiple ? [] : undefined);
                  if (!multiple) setOpen(false);
                }}
              >
                {t('common.clear')}
              </Button>
            ) : null}
            <Button onPress={() => setOpen(false)}>{t('common.close')}</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  dialog: { maxHeight: '85%' },
  search: { marginHorizontal: 16, marginBottom: 8 },
  area: { paddingHorizontal: 0, maxHeight: 420 },
  loading: { margin: 24 },
});
