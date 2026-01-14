// app/payment-success.tsx
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Alert, ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../lib/api';
import { useApp } from '../../lib/appContext';

const COLORS = {
  background: '#FFFFFF',
  primary: '#00E6F6',
  secondary: '#006E7F',
  textMain: '#0F172A',
  textMuted: '#6B7280',
  border: '#E5E7EB',
  surface: '#F9FAFB',
};

export default function PaymentSuccessScreen() {
  const router = useRouter();
  const { t } = useApp();

  const { method, amount, kwh, token, ref, adminFee, total, roomId, status } = useLocalSearchParams<{
    method?: string;
    amount?: string;
    kwh?: string;
    token?: string;
    ref?: string;
    adminFee?: string;
    total?: string;
    roomId?: string;
    status?: string;
  }>();

  const [redeeming, setRedeeming] = useState(false);
  const [checking, setChecking] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(
    String(status || (token ? 'SUCCESS' : 'PENDING'))
  );
  const [currentToken, setCurrentToken] = useState(String(token || ''));
  const redirectRef = useRef(false);

  const normalizeStatus = (value: unknown) => String(value || '').trim().toUpperCase();
  const statusUpper = normalizeStatus(currentStatus);
  const isSuccess = statusUpper === 'SUCCESS' || statusUpper === 'REDEEMED';
  const isPending = statusUpper === 'PENDING';
  const isFailed = !isSuccess && !isPending;

  const handleCopy = async () => {
    if (!currentToken) return;
    await Clipboard.setStringAsync(currentToken);
    Alert.alert(t('paymentSuccessTitle'), t('copySuccess'));
  };

  const handleRedeemNow = async () => {
    if (!currentToken || !isSuccess) return;
    setRedeeming(true);
    try {
      const payload: any = { token: currentToken };
      if (roomId && String(roomId).trim()) payload.roomId = String(roomId).trim();
      await api.post('/token/redeem', payload);
      Alert.alert('OK', t('redeemSuccess'), [
        { text: 'OK', onPress: () => router.replace('/(main)') },
      ]);
    } catch (err: any) {
      const msg = err?.response?.data?.message || t('tokenRedeemFail');
      Alert.alert('Token', msg);
    } finally {
      setRedeeming(false);
    }
  };

  const handleCheckStatus = async () => {
    const referenceId = String(ref || '').trim();
    if (!referenceId) return;
    setChecking(true);
    try {
      const res = await api.get('/payments/status', { params: { referenceId } });
      const nextStatus = String(res.data?.status || currentStatus);
      const nextToken = String(res.data?.token || '');
      setCurrentStatus(nextStatus);
      if (nextToken) setCurrentToken(nextToken);
    } catch (err: any) {
      const msg = err?.response?.data?.message || t('paymentFailed');
      Alert.alert(t('paymentTitle'), msg);
    } finally {
      setChecking(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      const referenceId = String(ref || '').trim();
      if (!referenceId || isSuccess) return () => {};

      let active = true;
      const stopAt = Date.now() + 60000;

      const check = async () => {
        if (!active) return;
        try {
          const res = await api.get('/payments/status', { params: { referenceId } });
          const nextStatus = normalizeStatus(res.data?.status || currentStatus);
          const nextToken = String(res.data?.token || '');
          setCurrentStatus(nextStatus);
          if (nextToken) setCurrentToken(nextToken);
        } catch {}

        if (Date.now() > stopAt) active = false;
      };

      check();
      const interval = setInterval(check, 3000);
      return () => {
        active = false;
        clearInterval(interval);
      };
    }, [ref, isSuccess, currentStatus])
  );

  useEffect(() => {
    if (!isSuccess || redirectRef.current) return;
    redirectRef.current = true;
    const timer = setTimeout(() => {
      router.replace({
        pathname: '/(main)/history',
        params: {
          ...(roomId && String(roomId).trim() ? { roomId: String(roomId).trim() } : {}),
          ...(ref && String(ref).trim() ? { openRef: String(ref).trim() } : {}),
        },
      });
    }, 600);
    return () => clearTimeout(timer);
  }, [isSuccess, ref, roomId, router]);

  const handleBack = () => {
    router.replace('/(main)/token-shop');
  };

  const handleViewHistory = () => {
    router.replace({
      pathname: '/(main)/history',
      params: {
        ...(roomId && String(roomId).trim() ? { roomId: String(roomId).trim() } : {}),
        ...(ref && String(ref).trim() ? { openRef: String(ref).trim() } : {}),
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Ionicons
            name={isSuccess ? 'checkmark-circle' : isPending ? 'time-outline' : 'alert-circle'}
            size={44}
            color={isFailed ? '#F97316' : COLORS.secondary}
          />
          <Text style={styles.title}>
            {isSuccess ? t('paymentSuccessTitle') : isPending ? t('paymentPendingTitle') : t('paymentFailedTitle')}
          </Text>
          <Text style={styles.subtitle}>
            {isSuccess ? t('paymentSuccessSubtitle') : isPending ? t('paymentPendingSubtitle') : t('paymentFailedSubtitle')}
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>{t('methodLabel')}</Text>
            <Text style={styles.value}>{method || '-'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{t('status')}</Text>
            <Text style={styles.value}>{currentStatus || '-'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{t('amountLabel')}</Text>
            <Text style={styles.value}>Rp {Number(amount || 0).toLocaleString('id-ID')}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{t('kwhLabel')}</Text>
            <Text style={styles.value}>{kwh || '-'} kWh</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{t('adminLabel')}</Text>
            <Text style={styles.value}>Rp {Number(adminFee || 0).toLocaleString('id-ID')}</Text>
          </View>
          <View style={[styles.row, { marginTop: 4 }]}>
            <Text style={[styles.label, { fontWeight: '800' }]}>{t('totalLabel')}</Text>
            <Text style={[styles.value, { fontWeight: '900' }]}>Rp {Number(total || 0).toLocaleString('id-ID')}</Text>
          </View>

          <View style={styles.tokenBox}>
            <Text style={styles.tokenLabel}>{t('tokenLabel')}</Text>
            <Text style={styles.tokenText}>{currentToken || '-'}</Text>
            {ref ? <Text style={styles.refText}>{t('ref')}: {ref}</Text> : null}

            <TouchableOpacity style={styles.copyBtn} onPress={handleCopy} disabled={!currentToken} activeOpacity={0.85}>
              <Ionicons name="copy-outline" size={18} color="#0F172A" />
              <Text style={styles.copyText}>{t('copyToken')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.redeemBtn, (!currentToken || !isSuccess || redeeming) && { opacity: 0.6 }]}
              onPress={handleRedeemNow}
              disabled={!currentToken || !isSuccess || redeeming}
              activeOpacity={0.85}
            >
              {redeeming ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="flash-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.redeemText}>{t('redeemNow')}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {!isSuccess && ref ? (
          <TouchableOpacity
            style={[styles.statusButton, checking && { opacity: 0.6 }]}
            onPress={handleCheckStatus}
            disabled={checking}
            activeOpacity={0.85}
          >
            {checking ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.statusButtonText}>{t('checkStatus')}</Text>}
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity style={styles.primaryButton} onPress={handleViewHistory} activeOpacity={0.85}>
          <Ionicons name="time-outline" size={18} color="#FFFFFF" />
          <Text style={styles.primaryButtonText}>{t('viewHistory')}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryButton} onPress={handleBack} activeOpacity={0.85}>
          <Ionicons name="arrow-back-outline" size={18} color="#0F172A" />
          <Text style={styles.secondaryButtonText}>{t('goBack')}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1, padding: 20 },
  header: { alignItems: 'center', marginTop: 10 },
  title: { fontSize: 22, fontWeight: '900', color: COLORS.textMain, marginTop: 8 },
  subtitle: { marginTop: 6, color: COLORS.textMuted },

  card: {
    marginTop: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 16,
    backgroundColor: '#FFF',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  label: { color: COLORS.textMuted, fontSize: 12 },
  value: { color: COLORS.textMain, fontSize: 13, fontWeight: '700' },

  tokenBox: {
    marginTop: 12,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tokenLabel: { color: COLORS.textMuted, fontSize: 12, fontWeight: '800' },
  tokenText: { marginTop: 6, fontSize: 16, fontWeight: '900', color: COLORS.textMain, letterSpacing: 1 },
  refText: { marginTop: 6, color: '#9CA3AF', fontSize: 11 },

  copyBtn: {
    marginTop: 12,
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  copyText: { color: '#0F172A', fontWeight: '900' },

  redeemBtn: {
    marginTop: 10,
    backgroundColor: COLORS.secondary,
    borderRadius: 999,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  redeemText: { color: '#FFFFFF', fontWeight: '900' },

  statusButton: {
    marginTop: 12,
    backgroundColor: COLORS.secondary,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  statusButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },

  primaryButton: {
    marginTop: 16,
    backgroundColor: '#0F172A',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },

  secondaryButton: {
    marginTop: 10,
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryButtonText: { color: '#0F172A', fontSize: 15, fontWeight: '900' },
});
