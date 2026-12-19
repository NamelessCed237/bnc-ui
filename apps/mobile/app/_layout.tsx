import { BncNativeApp } from '@bncui/native';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { config } from '../src/config';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <BncNativeApp config={config}>
        <StatusBar style="auto" />
        <Slot />
      </BncNativeApp>
    </GestureHandlerRootView>
  );
}
