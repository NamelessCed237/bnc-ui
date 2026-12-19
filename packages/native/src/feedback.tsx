import { useT } from '@bncui/core';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Button, Dialog, Portal, Snackbar, Text } from 'react-native-paper';

interface ConfirmOptions {
  title?: string;
  /** Bouton de confirmation en rouge (suppression). */
  danger?: boolean;
  confirmLabel?: string;
}

export interface Feedback {
  /** Message bref en bas de l'écran. */
  notify: (message: string) => void;
  /** Demande de confirmation ; résout à true si l'utilisateur confirme. */
  confirm: (message: string, options?: ConfirmOptions) => Promise<boolean>;
}

const FeedbackContext = createContext<Feedback | null>(null);

/** Messages (Snackbar) et confirmations (Dialog) des écrans générés. Fourni par BncNativeApp. */
export function FeedbackProvider({ children }: { children: ReactNode }) {
  const t = useT();
  const [message, setMessage] = useState<string | null>(null);
  const [question, setQuestion] = useState<(ConfirmOptions & { message: string }) | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);

  const answer = useCallback((value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setQuestion(null);
  }, []);

  const value = useMemo<Feedback>(
    () => ({
      notify: setMessage,
      confirm: (text, options) =>
        new Promise<boolean>((resolve) => {
          resolver.current?.(false);
          resolver.current = resolve;
          setQuestion({ ...options, message: text });
        }),
    }),
    [],
  );

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <Portal>
        <Dialog visible={!!question} onDismiss={() => answer(false)}>
          <Dialog.Title>{question?.title ?? t('crud.confirm.deleteTitle')}</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">{question?.message}</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => answer(false)}>{t('common.cancel')}</Button>
            <Button
              mode="contained"
              buttonColor={question?.danger ? '#dc2626' : undefined}
              textColor={question?.danger ? '#ffffff' : undefined}
              onPress={() => answer(true)}
            >
              {question?.confirmLabel ?? t('common.confirm')}
            </Button>
          </Dialog.Actions>
        </Dialog>
        <Snackbar visible={!!message} onDismiss={() => setMessage(null)} duration={3000}>
          {message ?? ''}
        </Snackbar>
      </Portal>
    </FeedbackContext.Provider>
  );
}

export function useFeedback(): Feedback {
  const context = useContext(FeedbackContext);
  if (!context) throw new Error('useFeedback doit être utilisé dans <BncNativeApp>.');
  return context;
}
