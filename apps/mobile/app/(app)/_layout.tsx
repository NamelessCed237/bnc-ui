import { useT } from '@bncui/native';
import { BncDrawerLayout } from '@bncui/native/drawer';
import { Drawer } from 'expo-router/drawer';

// Écrans connectés : tiroir construit depuis les resources, redirection vers /login sinon.
export default function AppLayout() {
  const t = useT();
  return (
    <BncDrawerLayout>
      <Drawer.Screen name="components" options={{ title: t('app.resourceDemo.title') }} />
    </BncDrawerLayout>
  );
}
