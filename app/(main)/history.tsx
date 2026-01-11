// app/history.tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams } from 'expo-router';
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

type Tx = {
  id: number;
  reference_id: string;
  method: string;
  amount: number;
  admin_fee: number;
  total_amount: number;
  kwh: number;
  status: string;
  token?: string | null;
  created_at: string;
  redeemed_at?: string | null;
};

export default function HistoryScreen() {
  const { t, user } = useApp();
  const params = useLocalSearchParams<{ roomId?: string; openRef?: string }>();

  const [roomId, setRoomId] = useState<string>('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<Tx[]>([]);
  const [selected, setSelected] = useState<Tx | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);

  const modalVisible = !!selected;

  const resolveRoomId = async () => {
    // Priority: query param -> context user -> AsyncStorage -> fallback
    if (params?.roomId && String(params.roomId).trim()) {
      return String(params.roomId).trim();
    }

    const fromCtx = user?.rooms?.[0]?.room_code ?? user?.rooms?.[0]?.roomId;
    if (fromCtx != null && String(fromCtx).trim()) return String(fromCtx).trim();

    const raw = await AsyncStorage.getItem('user');
    if (raw) {
      try {
        const u = JSON.parse(raw);
        const code = u?.rooms?.[0]?.room_code ?? u?.rooms?.[0]?.roomId;
        if (code != null && String(code).trim()) return String(code).trim();
      } catch {}
    }

    return '';
  };

  const load = async (rid?: string) => {
    try {
      setLoading(true);
      setError(null);
      const finalRid = (rid || roomId || '').toString();
      const res = await api.get('/transactions', { params: finalRid ? { roomId: finalRid, limit: 50 } : { limit: 50 } });
      const next = res.data?.transactions ?? [];
      setItems(next);
      return next;
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Gagal memuat riwayat.');
      return [];
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      const rid = await resolveRoomId();
      setRoomId(rid);
      await load(rid);
    })();
  }, []);

  // Auto-open invoice setelah selesai beli token (via param openRef)
  useEffect(() => {
    const openRef = params?.openRef ? String(params.openRef) : '';
    if (!openRef || loading) return;
    if (selected) return;
    const tx = items.find((x) => x.reference_id === openRef);
    if (tx) setSelected(tx);
  }, [params?.openRef, loading, items]);

  const isRedeemed = useMemo(() => {
    if (!selected) return false;
    return String(selected.status).toUpperCase() === 'REDEEMED' || !!selected.redeemed_at;
  }, [selected]);


  const copyToken = async () => {
    if (!selected?.token) return;
    await Clipboard.setStringAsync(selected.token);
    Alert.alert(t('invoiceTitle'), t('copyToken'));
  };

  const redeemToken = async () => {
    if (!selected?.token) return;
    Alert.alert(t('invoiceTitle'), t('redeemConfirm'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('useToken'),
        style: 'default',
        onPress: async () => {
          try {
            await api.post('/token/redeem', { roomId, token: selected.token });
            await load(roomId);
            // refresh selected state from updated list
            setSelected(null);
            Alert.alert('Token', t('tokenRedeemSuccess'));
          } catch (err: any) {
            const msg = err?.response?.data?.message || t('tokenRedeemFail');
            Alert.alert('Token', msg);
          }
        },
      },
    ]);
  };

  const checkStatus = async () => {
    if (!selected) return;
    setCheckingStatus(true);
    try {
      await api.get('/payments/status', { params: { referenceId: selected.reference_id } });
      const next = await load(roomId);
      const updated = next.find((x: Tx) => x.reference_id === selected.reference_id);
      if (updated) setSelected(updated);
    } catch (err: any) {
      const msg = err?.response?.data?.message || t('paymentFailed');
      Alert.alert(t('paymentTitle'), msg);
    } finally {
      setCheckingStatus(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{t('historyTitle')}</Text>
        <Text style={styles.subtitle}>{t('historySubtitle')}</Text>

        <View style={{ height: 14 }} />

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator />
            <Text style={styles.muted}>{t('loading')}</Text>
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Text style={styles.error}>{error}</Text>
          </View>
        ) : items.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.muted}>—</Text>
          </View>
        ) : (
          items.map((tx) => (
            <TouchableOpacity
              key={tx.reference_id}
              style={styles.card}
              activeOpacity={0.85}
              onPress={() => setSelected(tx)}
            >
              <View style={styles.row}>
                <Text style={styles.cardTitle}>{t('buyToken')}</Text>
                <Text style={styles.amount}>Rp {Number(tx.total_amount).toLocaleString('id-ID')}</Text>
              </View>
              <Text style={styles.meta}>{tx.method} • {tx.kwh} kWh</Text>
              <Text style={styles.meta}>{t('status')}: {tx.status}</Text>
              <Text style={styles.idText}>{t('ref')}: {tx.reference_id}</Text>
              {tx.token ? <Text style={styles.tokenText}>{t('tokenLabel')}: {tx.token}</Text> : null}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setSelected(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('invoiceTitle')}</Text>
              <TouchableOpacity onPress={() => setSelected(null)}>
                <Text style={styles.modalClose}>{t('close')}</Text>
              </TouchableOpacity>
            </View>

            {selected ? (
              <View>
                <View style={styles.invoiceRow}>
                  <Text style={styles.invoiceLabel}>{t('referenceLabel')}</Text>
                  <Text style={styles.invoiceValue}>{selected.reference_id}</Text>
                </View>

                <View style={styles.invoiceRow}>
                  <Text style={styles.invoiceLabel}>{t('dateLabel')}</Text>
                  <Text style={styles.invoiceValue}>{String(selected.created_at).replace('T', ' ').slice(0, 19)}</Text>
                </View>

                <View style={styles.invoiceRow}>
                  <Text style={styles.invoiceLabel}>{t('methodLabel')}</Text>
                  <Text style={styles.invoiceValue}>{selected.method}</Text>
                </View>

                <View style={styles.hr} />

                <View style={styles.invoiceRow}>
                  <Text style={styles.invoiceLabel}>{t('amountLabel')}</Text>
                  <Text style={styles.invoiceValue}>Rp {Number(selected.amount || 0).toLocaleString('id-ID')}</Text>
                </View>

                <View style={styles.invoiceRow}>
                  <Text style={styles.invoiceLabel}>{t('kwhLabel')}</Text>
                  <Text style={styles.invoiceValue}>{selected.kwh} kWh</Text>
                </View>

                <View style={styles.invoiceRow}>
                  <Text style={styles.invoiceLabel}>{t('adminLabel')}</Text>
                  <Text style={styles.invoiceValue}>Rp {Number(selected.admin_fee || 0).toLocaleString('id-ID')}</Text>
                </View>

                <View style={styles.invoiceRow}>
                  <Text style={[styles.invoiceLabel, { fontWeight: '900' }]}>{t('totalLabel')}</Text>
                  <Text style={[styles.invoiceValue, { fontWeight: '900' }]}>Rp {Number(selected.total_amount || 0).toLocaleString('id-ID')}</Text>
                </View>

                {selected.token ? (
                  <>
                    <View style={styles.hr} />
                    <Text style={styles.tokenBig}>{selected.token}</Text>

                    <View style={styles.modalActions}>
                      <TouchableOpacity style={styles.secondaryBtn} onPress={copyToken} activeOpacity={0.85}>
                        <Text style={styles.secondaryBtnText}>{t('copyToken')}</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.primaryBtn, isRedeemed && { opacity: 0.5 }]}
                        onPress={redeemToken}
                        activeOpacity={0.85}
                        disabled={isRedeemed}
                      >
                        <Text style={styles.primaryBtnText}>
                          {isRedeemed ? t('tokenUsed') : t('useToken')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </>
                ) : (
                  <View style={{ marginTop: 12 }}>
                    <TouchableOpacity
                      style={[styles.primaryBtn, checkingStatus && { opacity: 0.6 }]}
                      onPress={checkStatus}
                      activeOpacity={0.85}
                      disabled={checkingStatus}
                    >
                      <Text style={styles.primaryBtnText}>
                        {checkingStatus ? t('loading') : t('checkStatus')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 20, paddingBottom: 30 },
  title: { fontSize: 22, fontWeight: '900', color: COLORS.textMain },
  subtitle: { marginTop: 6, color: COLORS.textMuted, fontSize: 13 },
  center: { paddingVertical: 30, alignItems: 'center' },
  muted: { marginTop: 10, color: COLORS.textMuted },
  error: { color: '#EF4444', fontWeight: '700' },

  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontWeight: '900', color: COLORS.textMain },
  amount: { fontWeight: '900', color: COLORS.secondary },
  meta: { marginTop: 6, color: COLORS.textMuted, fontSize: 12 },
  idText: { marginTop: 6, color: COLORS.textMuted, fontSize: 12 },
  tokenText: { marginTop: 6, color: COLORS.textMain, fontWeight: '700', fontSize: 12 },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 16, fontWeight: '900', color: COLORS.textMain },
  modalClose: { color: COLORS.secondary, fontWeight: '900' },

  invoiceRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  invoiceLabel: { color: COLORS.textMuted, fontSize: 12 },
  invoiceValue: { color: COLORS.textMain, fontWeight: '700', fontSize: 12, maxWidth: '62%', textAlign: 'right' },

  hr: { height: 1, backgroundColor: COLORS.border, marginVertical: 12 },
  tokenBig: { textAlign: 'center', fontSize: 18, fontWeight: '900', color: COLORS.textMain, letterSpacing: 1, marginBottom: 12 },

  modalActions: { flexDirection: 'row', gap: 10 },
  primaryBtn: {
    flex: 1,
    backgroundColor: COLORS.secondary,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '900' },
  secondaryBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  secondaryBtnText: { color: COLORS.textMain, fontWeight: '900' },
});
