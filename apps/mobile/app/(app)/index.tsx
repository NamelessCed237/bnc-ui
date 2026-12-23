import { HomeScreen, useT } from '@bncui/native';
import { useRouter } from 'expo-router';
import { Button } from 'react-native-paper';

export default function Home() {
  const t = useT();
  const router = useRouter();
  return (
    <HomeScreen>
      <Button mode="outlined" icon="view-grid" onPress={() => router.push('/components' as never)}>
        {t('app.resourceDemo.title')}
      </Button>
    </HomeScreen>
  );
}
