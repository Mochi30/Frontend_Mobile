// app/payment-method.tsx
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../../lib/api';
import { useApp } from '../../lib/appContext';

const COLORS = {
  background: '#FFFFFF',
  primary: '#00E6F6',
  secondary: '#006E7F',
  textMain: '#0F172A',
  textMuted: '#6B7280',
  border: '#E5E7EB',
};

type MethodId =
  | 'gopay'
  | 'ovo'
  | 'dana'
  | 'bca_va'
  | 'mandiri_va'
  | 'card';

const METHODS: { id: MethodId; label: string }[] = [
  { id: 'gopay', label: 'GoPay' },
  { id: 'ovo', label: 'OVO' },
  { id: 'dana', label: 'DANA' },
  { id: 'bca_va', label: 'BCA Virtual Acc' },
  { id: 'mandiri_va', label: 'Mandiri VA' },
  { id: 'card', label: 'Kartu Debit/Kredit' },
];

export default function PaymentMethodScreen() {
  const router = useRouter();
  const { t } = useApp();
  const params = useLocalSearchParams<{ price?: string; kwh?: string }>();

  const amount = Number(params.price || 0);
  const kwh = Number(params.kwh || 0);

  const [selected, setSelected] = useState<MethodId>('gopay');
  const [processing, setProcessing] = useState(false);

  const pollPaymentStatus = async (referenceId: string) => {
    let status = 'PENDING';
    let token = '';

    for (let i = 0; i < 6; i += 1) {
      try {
        const statusRes = await api.get('/payments/status', { params: { referenceId } });
        status = String(statusRes.data?.status || status);
        token = String(statusRes.data?.token || '');
        if (status && status.toUpperCase() !== 'PENDING') break;
      } catch {}

      await new Promise((resolve) => setTimeout(resolve, 2000));
    }

    return { status, token };
  };

  const handlePay = async () => {
    if (!selected) {
      Alert.alert(t('methodNotSelectedTitle'), t('methodNotSelectedMsg'));
      return;
    }
    if (processing) return;

    try {
      setProcessing(true);
      // Ambil roomId default dari user tersimpan
      const userRaw = await AsyncStorage.getItem('user');
      let roomId = '';
      if (userRaw) {
        try {
          const user = JSON.parse(userRaw);
          roomId = user?.rooms?.[0]?.room_code?.toString() || roomId;
        } catch {}
      }

      const methodLabel = METHODS.find((m) => m.id === selected)?.label ?? '';

      const payload: any = { amount, kwh, method: methodLabel };
      if (roomId) payload.roomId = roomId;
      const res = await api.post('/payments/purchase', payload);

      const { referenceId, paymentUrl, adminFee, totalAmount } = res.data;

      if (!paymentUrl) {
        throw new Error(t('paymentFailed'));
      }

      console.log('Midtrans paymentUrl:', paymentUrl);
      await WebBrowser.openBrowserAsync(String(paymentUrl));

      const { status, token } = await pollPaymentStatus(String(referenceId || ''));

      router.replace({
        pathname: '/(main)/payment-success',
        params: {
          method: methodLabel,
          amount: String(amount),
          kwh: String(kwh),
          token,
          ref: String(referenceId || ''),
          adminFee: String(adminFee || 0),
          total: String(totalAmount || 0),
          roomId,
          status,
        },
      });
    } catch (err: any) {
      const msg = err?.response?.data?.message || t('paymentFailed');
      Alert.alert(t('paymentTitle'), msg);
    } finally {
      setProcessing(false);
    }
  };

  const handleCancel = () => {
    router.back();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={handleCancel} style={styles.backButton}>
            <Ionicons name="chevron-back" size={22} color={COLORS.secondary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('paymentTitle')}</Text>
          <View style={{ width: 32 }} />
        </View>

        {/* Total tagihan */}
        <View style={styles.summaryCard}>
          <View>
            <Text style={styles.summaryLabel}>{t('totalLabel')}</Text>
            <Text style={styles.summaryAmount}>
              Rp {amount.toLocaleString('id-ID')}
            </Text>
          </View>
          <View style={styles.summaryRight}>
            <Text style={styles.summaryLabelRight}>{t('kwhLabel')}</Text>
            <Text style={styles.summaryKwh}>{kwh.toFixed(1)} kWh</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>{t('methodLabel')}</Text>

        {METHODS.map((m) => {
          const active = m.id === selected;
          return (
            <TouchableOpacity
              key={m.id}
              style={[styles.methodCard, active && styles.methodCardActive]}
              onPress={() => setSelected(m.id)}
              activeOpacity={0.85}
            >
              <View style={styles.methodLeft}>
                <View style={[styles.methodIconBox, active && styles.methodIconBoxActive]}>
                  <Ionicons
                    name="wallet-outline"
                    size={18}
                    color={active ? COLORS.secondary : COLORS.textMuted}
                  />
                </View>
                <Text style={[styles.methodLabel, active && styles.methodLabelActive]}>
                  {m.label}
                </Text>
              </View>

              <View style={[styles.radioOuter, active && styles.radioOuterActive]}>
                {active && <View style={styles.radioInner} />}
              </View>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          style={[styles.payButton, processing && { opacity: 0.6 }]}
          onPress={handlePay}
          activeOpacity={0.85}
          disabled={processing}
        >
          {processing ? (
            <ActivityIndicator color="#0F172A" />
          ) : (
            <Text style={styles.payButtonText}>{t('pay')} ➜</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={handleCancel} style={{ marginTop: 10 }}>
          <Text style={styles.cancelText}>{t('cancel')}</Text>
        </TouchableOpacity>

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 16, backgroundColor: COLORS.background },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  backButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    color: COLORS.textMain,
    fontSize: 16,
    fontWeight: '700',
  },

  summaryCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 18,
  },
  summaryLabel: { color: COLORS.textMuted, fontSize: 11 },
  summaryAmount: { color: COLORS.textMain, fontSize: 20, fontWeight: '900', marginTop: 2 },
  summaryRight: { alignItems: 'flex-end', justifyContent: 'center' },
  summaryLabelRight: { color: COLORS.textMuted, fontSize: 11 },
  summaryKwh: { color: COLORS.secondary, fontSize: 14, fontWeight: '800', marginTop: 2 },

  sectionTitle: { color: COLORS.textMuted, fontSize: 12, fontWeight: '700', marginBottom: 8 },

  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FFFFFF',
    marginBottom: 10,
  },
  methodCardActive: { borderColor: COLORS.secondary, backgroundColor: '#F0FDFF' },

  methodLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  methodIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  methodIconBoxActive: { borderColor: COLORS.secondary, backgroundColor: '#E6FFFB' },

  methodLabel: { color: COLORS.textMain, fontWeight: '700' },
  methodLabelActive: { color: COLORS.secondary, fontWeight: '900' },

  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioOuterActive: { borderColor: COLORS.secondary },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.secondary },

  payButton: {
    marginTop: 14,
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  payButtonText: { color: '#0F172A', fontSize: 15, fontWeight: '900' },
  cancelText: { color: COLORS.textMuted, textAlign: 'center', fontWeight: '800' },
});
