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
import { useApp } from '../../lib/appContext';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { t } = useApp();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email) {
      Alert.alert(t('forgotTitle'), t('requiredEmail'));
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      const { resetToken } = res.data;

      Alert.alert(
        'Reset Token (Testing)',
        `Token reset: ${resetToken}\n\nCatatan: production seharusnya dikirim via email.`,
        [
          {
            text: 'OK',
            onPress: () =>
              router.replace({
                pathname: '/(auth)/reset-password',
                params: { email },
              }),
          },
        ]
      );
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Gagal meminta reset. Coba lagi.';
      Alert.alert(t('forgotTitle'), msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('forgotTitle')}</Text>
      <Text style={styles.subtitle}>{t('forgotSubtitle')}</Text>

      <View style={{ height: 18 }} />

      <Text style={styles.label}>{t('email')}</Text>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="email@example.com"
      />

      <TouchableOpacity style={styles.button} onPress={submit} disabled={loading}>
        {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.buttonText}>{t('sendReset')}</Text>}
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
