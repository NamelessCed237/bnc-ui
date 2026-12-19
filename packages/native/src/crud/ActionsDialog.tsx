import type { RecordAction } from '@bncui/core';
import { Dialog, List, Portal, useTheme } from 'react-native-paper';
import { iconName } from '../icons';

/** Liste des actions d'un enregistrement (appui long sur une ligne). */
export function ActionsDialog({
  title,
  actions,
  onRun,
  onDismiss,
}: {
  title: string;
  actions: RecordAction[] | null;
  onRun: (action: RecordAction) => void;
  onDismiss: () => void;
}) {
  const theme = useTheme();
  return (
    <Portal>
      <Dialog visible={!!actions} onDismiss={onDismiss}>
        <Dialog.Title numberOfLines={1}>{title}</Dialog.Title>
        <Dialog.Content style={{ paddingHorizontal: 0 }}>
          {actions?.map((action) => (
            <List.Item
              key={action.key}
              title={action.label}
              titleStyle={action.danger ? { color: theme.colors.error } : undefined}
              left={(props) => (
                <List.Icon
                  {...props}
                  icon={iconName(action.icon, 'play-circle-outline')}
                  color={action.danger ? theme.colors.error : props.color}
                />
              )}
              onPress={() => {
                onDismiss();
                onRun(action);
              }}
            />
          ))}
        </Dialog.Content>
      </Dialog>
    </Portal>
  );
}
