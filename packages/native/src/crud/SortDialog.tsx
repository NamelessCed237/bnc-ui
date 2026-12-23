import { type ResourceListState, useT } from '@bncui/core';
import { ScrollView } from 'react-native';
import { Button, Dialog, Portal, RadioButton } from 'react-native-paper';

/** Tri d'une liste, parmi les champs `sortable`. */
export function SortDialog({
  list,
  visible,
  onDismiss,
}: {
  list: ResourceListState;
  visible: boolean;
  onDismiss: () => void;
}) {
  const t = useT();
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss}>
        <Dialog.Title>{t('crud.table.sortBy')}</Dialog.Title>
        <Dialog.ScrollArea style={{ paddingHorizontal: 8, maxHeight: 420 }}>
          <ScrollView>
            <RadioButton.Group
              value={list.sort ? `${list.sort.field}:${list.sort.order}` : ''}
              onValueChange={(value) => {
                const [field, order] = value.split(':');
                list.setSort(
                  field ? { field, order: order === 'desc' ? 'desc' : 'asc' } : undefined,
                );
                onDismiss();
              }}
            >
              {list.sortOptions.flatMap((option) =>
                (['asc', 'desc'] as const).map((order) => (
                  <RadioButton.Item
                    key={`${option.field}:${order}`}
                    value={`${option.field}:${order}`}
                    label={t(order === 'asc' ? 'crud.table.sortAsc' : 'crud.table.sortDesc', {
                      field: option.label,
                    })}
                  />
                )),
              )}
            </RadioButton.Group>
          </ScrollView>
        </Dialog.ScrollArea>
        <Dialog.Actions>
          <Button
            onPress={() => {
              list.setSort(undefined);
              onDismiss();
            }}
          >
            {t('common.reset')}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
