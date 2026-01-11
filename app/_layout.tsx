import React from 'react';
import { AppProvider } from '../lib/appContext';
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <AppProvider>
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(main)" />
    </Stack>
    </AppProvider>
  );
}
