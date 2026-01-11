// app/notifications.tsx
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../lib/api';
import { useApp } from '../../lib/appContext';

const COLORS = {
  background: '#FFFFFF',
  secondary: '#006E7F',
  textMain: '#0F172A',
  textMuted: '#6B7280',
  border: '#E5E7EB',
  surface: '#F9FAFB',
};

type Notif = {
  id: number;
  title: string;
  message: string;
  is_read: number;
  created_at: string;
};

export default function NotificationsScreen() {
  const router = useRouter();
  const { t } = useApp();

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Notif[]>([]);

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.get('/notifications');
      setItems(res.data?.notifications ?? []);
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Gagal memuat notifikasi.';
      Alert.alert(t('notifications'), msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id: number) => {
    try {
      await api.post(`/notifications/${id}/read`);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
    } catch {}
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="chevron-back" size={22} color={COLORS.secondary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('notifications')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator />
            <Text style={styles.muted}>{t('loading')}</Text>
          </View>
        ) : items.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.muted}>{t('noNotifications')}</Text>
          </View>
        ) : (
          items.map((n) => (
            <TouchableOpacity
              key={n.id}
              style={[styles.card, n.is_read ? styles.cardRead : styles.cardUnread]}
              activeOpacity={0.85}
              onPress={() => markRead(n.id)}
            >
              <View style={styles.row}>
                <Text style={styles.cardTitle}>{n.title}</Text>
                {!n.is_read ? <Text style={styles.badge}>NEW</Text> : null}
              </View>
              <Text style={styles.message}>{n.message}</Text>
              <Text style={styles.meta}>{String(n.created_at).replace('T', ' ').slice(0, 19)}</Text>
              {!n.is_read ? (
                <Text style={styles.action}>{t('markRead')}</Text>
              ) : null}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 6, paddingBottom: 10 },
  headerBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontWeight: '900', color: COLORS.textMain, fontSize: 16 },
  container: { padding: 16, paddingBottom: 28 },
  center: { paddingVertical: 30, alignItems: 'center' },
  muted: { marginTop: 10, color: COLORS.textMuted },

  card: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderRadius: 16, padding: 14, marginBottom: 12 },
  cardUnread: { borderColor: COLORS.secondary },
  cardRead: { opacity: 0.85 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontWeight: '900', color: COLORS.textMain, flex: 1, paddingRight: 10 },
  message: { marginTop: 6, color: COLORS.textMuted, fontSize: 13, lineHeight: 18 },
  meta: { marginTop: 8, color: COLORS.textMuted, fontSize: 11 },
  action: { marginTop: 8, color: COLORS.secondary, fontWeight: '900', fontSize: 12 },
  badge: { color: '#FFFFFF', backgroundColor: COLORS.secondary, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, fontSize: 10, fontWeight: '900' },
});
