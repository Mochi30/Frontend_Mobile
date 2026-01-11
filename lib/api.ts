// app_two/lib/api.ts
import axios from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

function resolveBaseURL() {
  // 1) Prefer explicit env (works great for testing on physical devices)
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl && envUrl.trim().length > 0) return envUrl.replace(/\/$/, '') + '/api';

  // 2) Expo dev server host (LAN) -> use same host for backend at :4000
  const hostUri =
    // SDK 49+ usually:
    (Constants.expoConfig as any)?.hostUri ||
    // Older fallback:
    (Constants as any)?.manifest2?.extra?.expoClient?.hostUri ||
    (Constants as any)?.manifest?.hostUri;

  if (typeof hostUri === 'string' && hostUri.length > 0) {
    const host = hostUri.split(':')[0];
    if (host) return `http://${host}:4000/api`;
  }

  // 3) Emulator fallbacks
  if (Platform.OS === 'android') return 'http://10.0.2.2:4000/api';

  // 4) iOS simulator / web fallback
  return 'http://localhost:4000/api';
}

export const api = axios.create({
  baseURL: resolveBaseURL(),
  timeout: 10000,
});

export function setAuthToken(token: string | null) {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
}
