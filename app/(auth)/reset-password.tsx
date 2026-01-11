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
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../../lib/api';
import { useApp } from '../../lib/appContext';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { t } = useApp();
  const params = useLocalSearchParams<{ email?: string }>();

  const [email, setEmail] = useState(params.email ?? '');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email || !token || !password) {
      Alert.alert(t('resetTitle'), 'Email, token, dan password wajib diisi.');
      return;
    }
    if (password.length < 6) {
      Alert.alert(t('resetTitle'), t('passwordMin6'));
      return;
    }
    if (password !== password2) {
      Alert.alert(t('resetTitle'), t('passwordMismatch'));
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/reset-password', { email, token, password });
      Alert.alert('OK', 'Password berhasil diubah. Silakan login.', [
        { text: 'OK', onPress: () => router.replace('/(auth)/login') },
      ]);
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Gagal reset password.';
      Alert.alert(t('resetTitle'), msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('resetTitle')}</Text>
      <Text style={styles.subtitle}>{t('resetSubtitle')}</Text>

      <View style={{ height: 18 }} />

      <Text style={styles.label}>{t('email')}</Text>
      <TextInput style={styles.input} value={email} onChangeText={setEmail} autoCapitalize="none" />

      <View style={{ height: 12 }} />

      <Text style={styles.label}>{t('resetCode')}</Text>
      <TextInput style={styles.input} value={token} onChangeText={setToken} placeholder="123456" />

      <View style={{ height: 12 }} />

      <Text style={styles.label}>{t('newPassword')}</Text>
      <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry />

      <View style={{ height: 12 }} />

      <Text style={styles.label}>{t('confirmNewPassword')}</Text>
      <TextInput style={styles.input} value={password2} onChangeText={setPassword2} secureTextEntry />

      <TouchableOpacity style={styles.button} onPress={submit} disabled={loading}>
        {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.buttonText}>{t('resetButton')}</Text>}
      </TouchableOpacity>

      <TouchableOpacity style={styles.footerLink} onPress={() => router.replace('/(auth)/login')}>
        <Text style={styles.footerText}>← {t('loginTitle')}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF', padding: 24, justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: '800', color: '#006E7F' },
  subtitle: { marginTop: 6, fontSize: 14, color: '#6B7280' },
  label: { fontSize: 13, color: '#555', marginBottom: 6 },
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
