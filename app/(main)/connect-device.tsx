// app/connect-device.tsx
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useApp } from '../../lib/appContext';

const COLORS = {
  background: '#FFFFFF',
  primary: '#00E6F6',
  secondary: '#006E7F',
  textMain: '#0F172A',
  textMuted: '#6B7280',
  border: '#E5E7EB',
};

export default function ConnectDeviceScreen() {
  const router = useRouter();
  const { t } = useApp();
  const params = useLocalSearchParams<{ deviceId?: string }>();
  const [deviceId, setDeviceId] = useState('');

  useEffect(() => {
    if (params.deviceId && typeof params.deviceId === 'string') {
      setDeviceId(params.deviceId);
    }
  }, [params.deviceId]);

  const handleScanPress = () => {
    router.push('/(main)/scan-qr');
  };

  const handleConnect = () => {
    if (!deviceId) {
      Alert.alert(t('connectAlertTitle'), t('connectAlertEmpty'));
      return;
    }
    Alert.alert(t('connectSuccessTitle'), `${t('connectSuccessMsg')}\nID: ${deviceId}`);
    router.back();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>{t('connectDeviceTitle')}</Text>
        <Text style={styles.subtitle}>{t('connectDeviceSubtitle')}</Text>

        <TouchableOpacity style={styles.scanCard} onPress={handleScanPress} activeOpacity={0.85}>
          <View style={styles.scanIconCircle}>
            <Ionicons name="qr-code-outline" size={32} color={COLORS.secondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.scanTitle}>{t('scanQr')}</Text>
            <Text style={styles.scanDesc}>{t('scanQrDesc')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
        </TouchableOpacity>

        <View style={styles.inputCard}>
          <Text style={styles.label}>{t('deviceIdLabel')}</Text>
          <TextInput
            value={deviceId}
            onChangeText={setDeviceId}
            placeholder="contoh: 14028829100"
            style={styles.input}
            autoCapitalize="none"
          />
          <TouchableOpacity style={styles.connectButton} onPress={handleConnect} activeOpacity={0.85}>
            <Text style={styles.connectButtonText}>{t('connectButton')}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 14 }}>
          <Text style={{ textAlign: 'center', color: COLORS.textMuted, fontWeight: '800' }}>{t('back')}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1, padding: 20 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textMain },
  subtitle: { marginTop: 6, color: COLORS.textMuted, fontSize: 13, lineHeight: 18 },

  scanCard: {
    marginTop: 18,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  scanIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#E6FAFD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textMain },
  scanDesc: { marginTop: 2, fontSize: 12, color: COLORS.textMuted },

  inputCard: {
    marginTop: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  label: { fontSize: 12, color: COLORS.textMuted, marginBottom: 6, fontWeight: '700' },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#F9FAFB',
    fontSize: 14,
  },
  connectButton: {
    marginTop: 12,
    backgroundColor: COLORS.secondary,
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: 'center',
  },
  connectButtonText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
});
