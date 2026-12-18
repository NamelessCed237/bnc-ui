import { ActivityIndicator, StyleSheet, View } from 'react-native';

/** Écran d'attente (stockage, langue, session), avant que le thème soit disponible. */
export function Splash() {
  return (
    <View style={styles.root}>
      <ActivityIndicator size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
