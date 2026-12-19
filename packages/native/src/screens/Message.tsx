import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

/** Message centré (vide, erreur, accès refusé), avec des boutons éventuels. */
export function Message({ text, children }: { text: string; children?: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.message}>
      <Text
        variant="bodyLarge"
        style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}
      >
        {text}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
});
