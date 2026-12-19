import { type AnyResource, type RecordAction, useRecordActions, useT } from '@bncui/core';
import { useRouter } from 'expo-router';
import { useFeedback } from '../feedback';
import { nativePath } from '../paths';

type Row = Record<string, unknown>;

/**
 * Actions d'un enregistrement pour le mobile : navigation Expo Router, confirmation
 * dans une boîte de dialogue, message après une suppression ou en cas d'erreur.
 */
export function useNativeActions(
  resource: AnyResource,
  options: { exclude?: string[]; onDeleted?: () => void } = {},
) {
  const t = useT();
  const router = useRouter();
  const feedback = useFeedback();
  const actionsOf = useRecordActions(resource, {
    navigate: (to) => router.push(to as never),
    pathTo: (name, action, id) => nativePath(name, action, id),
    exclude: options.exclude,
    onDeleted: options.onDeleted,
  });

  const run = async (action: RecordAction) => {
    if (action.confirm) {
      const ok = await feedback.confirm(action.confirm, {
        danger: action.danger,
        title: action.key === 'delete' ? t('crud.confirm.deleteTitle') : action.label,
        confirmLabel: action.key === 'delete' ? t('common.delete') : undefined,
      });
      if (!ok) return;
    }
    try {
      await action.run();
      if (action.key === 'delete') feedback.notify(t('crud.notifications.deleted'));
    } catch (error) {
      feedback.notify(error instanceof Error ? error.message : t('states.errorTitle'));
    }
  };

  return { actionsOf: (record: Row) => actionsOf(record), run };
}
