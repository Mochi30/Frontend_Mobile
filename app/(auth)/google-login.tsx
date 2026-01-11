import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../../lib/api';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../lib/appContext';

/**
 * Catatan:
 * Ini adalah "Google Login (mode testing)" yang tidak pakai OAuth asli.
 * Untuk production, ganti ke expo-auth-session + Google OAuth.
 */
export default function GoogleLoginScreen() {
  const router = useRouter();
  const { t, setSession, refreshUser } = useApp();

  const [name, setName] = useState('Budi');
  const [email, setEmail] = useState('budi@example.com');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email) {
      Alert.alert('Google', t('requiredEmail'));
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/google-dev', { name, email });
      const { token, user } = res.data;

      await setSession(token, user);
      await refreshUser();

      router.replace('/(main)');
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Gagal login dengan Google (dev).';
      Alert.alert('Google', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Ionicons name="logo-google" size={22} color="#0F172A" />
        <Text style={styles.title}>Google (Dev)</Text>
      </View>
      <Text style={styles.subtitle}>
        {t('loginWithGoogle')}
      </Text>

      <View style={{ height: 18 }} />

      <Text style={styles.label}>{t('name')}</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} />

      <View style={{ height: 12 }} />

      <Text style={styles.label}>{t('email')}</Text>
      <TextInput style={styles.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />

      <TouchableOpacity style={styles.button} onPress={submit} disabled={loading}>
        {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.buttonText}>OK</Text>}
      </TouchableOpacity>

      <TouchableOpacity style={styles.footerLink} onPress={() => router.replace('/(auth)/login')}>
        <Text style={styles.footerText}>← {t('loginTitle')}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF', padding: 24, justifyContent: 'center' },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  subtitle: { marginTop: 8, fontSize: 14, color: '#6B7280' },
  label: { fontSize: 13, color: '#555', marginBottom: 6, marginTop: 8 },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#F9FAFB',
  },
  button: {
    marginTop: 18,
    backgroundColor: '#006E7F',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  footerLink: { marginTop: 14, alignItems: 'center' },
  footerText: { color: '#006E7F', fontWeight: '800' },
});
