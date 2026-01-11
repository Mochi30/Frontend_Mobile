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

export default function RegisterScreen() {
  const router = useRouter();
  const { t, setSession, refreshUser } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!name || !email || !password || !roomCode) {
      Alert.alert(t('registerLink'), t('requiredRegisterFields'));
      return;
    }
    if (password.length < 6) {
      Alert.alert(t('registerLink'), t('passwordMin6'));
      return;
    }
    if (password !== password2) {
      Alert.alert(t('registerLink'), t('passwordMismatch'));
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/register', { name, email, password, roomCode });
      const { token, user } = res.data;

      await setSession(token, user);
      await refreshUser();

      router.replace('/(main)');
    } catch (err: any) {
      if (!err?.response) {
        Alert.alert(t('registerLink'), t('networkError'));
        return;
      }
      const status = err?.response?.status;
      const msg =
        err?.response?.data?.message ||
        (status === 409 ? t('registerAlready') : t('registerFailed'));
      Alert.alert(t('registerLink'), msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('registerTitle')}</Text>
      <Text style={styles.subtitle}>{t('registerSubtitle')}</Text>

      <View style={{ height: 18 }} />

      <Text style={styles.label}>{t('name')}</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder={t('fullName')} />

      <View style={{ height: 12 }} />

      <Text style={styles.label}>{t('roomNumber')}</Text>
      <TextInput
        style={styles.input}
        value={roomCode}
        onChangeText={setRoomCode}
        placeholder={t('roomNumberPlaceholder')}
        keyboardType="default"
        autoCapitalize="none"
      />

      <View style={{ height: 12 }} />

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
      <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry placeholder={t('passwordMin6')} />

      <View style={{ height: 12 }} />

      <Text style={styles.label}>{t('confirmPassword')}</Text>
      <TextInput style={styles.input} value={password2} onChangeText={setPassword2} secureTextEntry placeholder={t('confirmPassword')} />

      <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
        {loading ? <ActivityIndicator color="#0F172A" /> : <Text style={styles.buttonText}>{t('registerLink')}</Text>}
      </TouchableOpacity>

      <TouchableOpacity style={styles.footerLink} onPress={() => router.replace('/(auth)/login')}>
        <Text style={styles.footerText}>
          {t('haveAccount')} <Text style={styles.footerBold}>{t('goLogin')}</Text>
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF', padding: 24, justifyContent: 'center' },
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
  button: {
    marginTop: 18,
    backgroundColor: '#00E6F6',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: { color: '#0F172A', fontSize: 16, fontWeight: '800' },
  footerLink: { marginTop: 14, alignItems: 'center' },
  footerText: { color: '#6B7280' },
  footerBold: { color: '#006E7F', fontWeight: '800' },
});
