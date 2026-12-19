import { LoginScreen, useT } from '@bncui/native';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from 'demo-shared';
import { StyleSheet, View } from 'react-native';
import { Card, Text } from 'react-native-paper';

/** Connexion, avec les comptes de démo sous le formulaire. */
export default function Login() {
  return <LoginScreen footer={<DemoAccounts />} />;
}

function DemoAccounts() {
  const t = useT();
  return (
    <Card mode="outlined" style={styles.card}>
      <Card.Title title={t('app.login.demoAccounts')} />
      <Card.Content style={styles.content}>
        {DEMO_ACCOUNTS.map((account) => (
          <View key={account.email} style={styles.row}>
            <Text variant="bodyMedium" selectable>
              {account.email}
            </Text>
            <Text variant="bodySmall">{account.role}</Text>
          </View>
        ))}
        <Text variant="bodySmall" selectable>
          {t('app.login.password')} {DEMO_PASSWORD}
        </Text>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 440, alignSelf: 'center' },
  content: { gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
});
