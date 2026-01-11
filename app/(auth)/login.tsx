import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../lib/api';
import { useApp } from '../../lib/appContext';

export default function LoginScreen() {
  const router = useRouter();
  const { t, language, setLanguage, setSession, refreshUser } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert(t('loginTitle'), t('requiredEmailPassword'));
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      const { token, user } = res.data;

      await setSession(token, user);
      await refreshUser(); // fetch language/phone, etc.

      router.replace('/(main)');
    } catch (err: any) {
      if (!err?.response) {
        Alert.alert(t('loginTitle'), t('networkError'));
        return;
      }
      const status = err?.response?.status;
      const msg =
        err?.response?.data?.message ||
        (status === 404
          ? t('loginNotRegistered')
          : status === 401
          ? t('loginInvalid')
          : t('loginFailed'));
      Alert.alert(t('loginTitle'), msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.langRow}>
        <TouchableOpacity
          style={[styles.langPill, language === 'id' && styles.langPillActive]}
          onPress={() => setLanguage('id')}
          activeOpacity={0.85}
        >
          <Text style={[styles.langText, language === 'id' && styles.langTextActive]}>ID</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.langPill, language === 'en' && styles.langPillActive]}
          onPress={() => setLanguage('en')}
          activeOpacity={0.85}
        >
          <Text style={[styles.langText, language === 'en' && styles.langTextActive]}>EN</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>{t('loginTitle')}</Text>
      <Text style={styles.subtitle}>{t('loginSubtitle')}</Text>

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

      <View style={{ height: 12 }} />

      <Text style={styles.label}>{t('password')}</Text>
      <TextInput
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholder="••••••••"
      />

      <TouchableOpacity
        style={styles.linkRow}
        onPress={() => router.push('/(auth)/forgot-password')}
      >
        <Text style={styles.linkText}>{t('forgotPassword')}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#0F172A" />
        ) : (
          <Text style={styles.buttonText}>{t('loginButton')}</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.googleButton}
        onPress={() => router.push('/(auth)/google-login')}
      >
        <Ionicons name="logo-google" size={18} color="#0F172A" />
        <Text style={styles.googleText}>{t('loginWithGoogle')}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.footerLink} onPress={() => router.push('/(auth)/register')}>
        <Text style={styles.footerText}>
          {t('noAccount')} <Text style={styles.footerTextBold}>{t('registerLink')}</Text>
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF', padding: 24, justifyContent: 'center' },
  langRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginBottom: 10 },
  langPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: '#E5E7EB' },
  langPillActive: { backgroundColor: '#006E7F', borderColor: '#006E7F' },
  langText: { fontWeight: '800', color: '#6B7280', fontSize: 12 },
  langTextActive: { color: '#FFFFFF' },

  title: { fontSize: 28, fontWeight: '800', color: '#006E7F' },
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
  linkRow: { alignSelf: 'flex-end', marginTop: 10 },
  linkText: { color: '#006E7F', fontWeight: '700' },
  button: {
    marginTop: 18,
    backgroundColor: '#00E6F6',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: { color: '#0F172A', fontSize: 16, fontWeight: '800' },

  googleButton: {
    marginTop: 14,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#FFF',
  },
  googleText: { color: '#0F172A', fontSize: 15, fontWeight: '700' },

  footerLink: { marginTop: 16, alignItems: 'center' },
  footerText: { color: '#6B7280' },
  footerTextBold: { color: '#006E7F', fontWeight: '800' },
});
