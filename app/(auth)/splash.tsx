import React, { useEffect } from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { setAuthToken } from '../../lib/api';

/**
 * Brand splash shown on app open.
 * Holds for at least 3 seconds, then routes to main / login / onboarding.
 */
export default function SplashScreen() {
  const router = useRouter();

  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const run = async () => {
      const startedAt = Date.now();
      let nextRoute: string = '/(auth)/onboarding';

      try {
        const token = await AsyncStorage.getItem('auth_token');
        if (token) {
          setAuthToken(token);
          nextRoute = '/(main)';
        } else {
          const done = await AsyncStorage.getItem('onboarding_done');
          if (done === '1') nextRoute = '/(auth)/login';
        }
      } catch {
        // keep default: onboarding
      }

      const elapsed = Date.now() - startedAt;
      const waitMs = Math.max(0, 3000 - elapsed);

      t = setTimeout(() => {
        if (!cancelled) router.replace(nextRoute);
      }, waitMs);
    };

    run();

    return () => {
      cancelled = true;
      if (t) clearTimeout(t);
    };
  }, [router]);

  return (
    <View style={styles.container}>
      <Image
        source={require('../../assets/images/hetrik.png')}
        style={styles.logo}
        resizeMode="contain"
      />
      <ActivityIndicator style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 260,
    height: 90,
  },
  loader: {
    marginTop: 18,
  },
});
