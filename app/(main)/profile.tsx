// app/profile.tsx
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../lib/api';
import { useApp, Language } from '../../lib/appContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const COLORS = {
  background: '#FFFFFF',
  primary: '#00E6F6',
  secondary: '#006E7F',
  textMain: '#0F172A',
  textMuted: '#6B7280',
  border: '#E5E7EB',
  surface: '#F9FAFB',
};

export default function ProfileScreen() {
  const router = useRouter();
  const { t, language, setLanguage, logout, refreshUser, user } = useApp();

  const [roomId, setRoomId] = useState<string>('');

  const [dailyLimit, setDailyLimit] = useState<number>(10);

  const [housingInfo, setHousingInfo] = useState<{ kosName?: string; meterId?: string; roomCode?: string }>({});


  const [limitModalVisible, setLimitModalVisible] = useState(false);
  const [tempLimit, setTempLimit] = useState(String(dailyLimit));

  const load = async () => {
    try {
      await refreshUser();
      const dash = await api.get('/dashboard', { params: roomId ? { roomId } : undefined });
      const limit = Number(dash.data?.realtime?.limitKwh ?? 10);
      if (isFinite(limit) && limit > 0) setDailyLimit(limit);

      setHousingInfo({
        kosName: dash.data?.kosName ?? undefined,
        meterId: dash.data?.meterId ?? undefined,
        roomCode: dash.data?.roomId ?? undefined,
      });
    } catch (e) {
      // ignore
    }
  };

  // resolve roomId dari session user (atau storage)
  useEffect(() => {
    const code = user?.rooms?.[0]?.room_code ?? user?.rooms?.[0]?.roomId;
    if (code != null && String(code).trim()) {
      setRoomId(String(code).trim());
      return;
    }
    (async () => {
      const raw = await AsyncStorage.getItem('user');
      if (!raw) return;
      try {
        const u = JSON.parse(raw);
        const c = u?.rooms?.[0]?.room_code ?? u?.rooms?.[0]?.roomId;
        if (c != null && String(c).trim()) setRoomId(String(c).trim());
      } catch {}
    })();
  }, [user]);

  useEffect(() => {
    load();
  }, [roomId]);

  const openLimitModal = () => {
    setTempLimit(String(dailyLimit));
    setLimitModalVisible(true);
  };

  const saveLimit = async () => {
    const parsed = Number(tempLimit.trim().replace(',', '.'));
    if (!isFinite(parsed) || parsed <= 0) {
      setLimitModalVisible(false);
      return;
    }
    try {
      await api.put('/settings/daily-limit', { roomId, dailyLimitKwh: parsed });
      setDailyLimit(parsed);
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Gagal menyimpan batas harian.';
      Alert.alert(t('dailyLimit'), msg);
    } finally {
      setLimitModalVisible(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const goEditProfile = () => {
    router.push({
      pathname: '/(main)/profile-form',
      params: {
        name: user?.name ?? '',
        email: user?.email ?? '',
        phone: user?.phone ?? '',
      },
    });
  };

  const switchLanguage = async (lang: Language) => {
    await setLanguage(lang);
    // also refresh so backend language stays in sync
    await refreshUser();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{t('profileTitle')}</Text>
        <Text style={styles.subtitle}>{t('profileSubtitle')}</Text>

        {/* Profile card */}
        <View style={styles.profileCard}>
          <View style={styles.profileRow}>
            <View style={styles.avatarCircle}>
              <Ionicons name="person" size={26} color={COLORS.secondary} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.nameText}>{user?.name ?? '—'}</Text>
              <Text style={styles.emailText}>{user?.email ?? '—'}</Text>
            </View>
            <TouchableOpacity style={styles.editBtn} onPress={goEditProfile} activeOpacity={0.85}>
              <Text style={styles.editBtnText}>{t('editProfile')}</Text>
            </TouchableOpacity>
          </View>
        </View>


        {/* Info Hunian */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('housingInfo').toUpperCase()}</Text>

          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>{t('kosName')}</Text>
              <Text style={styles.infoValue}>{housingInfo.kosName ?? '—'}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>{t('roomLabel')}</Text>
              <Text style={styles.infoValue}>{housingInfo.roomCode ?? roomId}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>{t('meterId')}</Text>
              <Text style={styles.infoValue}>{housingInfo.meterId ?? '—'}</Text>
            </View>
          </View>
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('settings').toUpperCase()}</Text>

          <TouchableOpacity style={styles.settingRow} onPress={openLimitModal} activeOpacity={0.85}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingTitle}>{t('dailyLimit')}</Text>
              <Text style={styles.settingSub}>{t('dailyLimit')}: {dailyLimit} kWh</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
          </TouchableOpacity>

          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingTitle}>{t('language')}</Text>
              <Text style={styles.settingSub}>{language === 'id' ? 'Indonesia' : 'English'}</Text>
            </View>

            <View style={styles.langPills}>
              <TouchableOpacity
                style={[styles.langPill, language === 'id' && styles.langPillActive]}
                onPress={() => switchLanguage('id')}
                activeOpacity={0.85}
              >
                <Text style={[styles.langText, language === 'id' && styles.langTextActive]}>ID</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.langPill, language === 'en' && styles.langPillActive]}
                onPress={() => switchLanguage('en')}
                activeOpacity={0.85}
              >
                <Text style={[styles.langText, language === 'en' && styles.langTextActive]}>EN</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity style={styles.logoutRow} onPress={handleLogout} activeOpacity={0.85}>
            <Ionicons name="log-out-outline" size={18} color="#EF4444" />
            <Text style={styles.logoutText}>{t('logout')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Modal daily limit */}
      <Modal transparent visible={limitModalVisible} animationType="fade" onRequestClose={() => setLimitModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('dailyLimit')}</Text>
            <Text style={styles.modalDesc}>kWh / hari</Text>
            <TextInput
              value={tempLimit}
              onChangeText={setTempLimit}
              keyboardType="numeric"
              style={styles.modalInput}
              placeholder="10"
              placeholderTextColor={COLORS.textMuted}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalBtnSecondary} onPress={() => setLimitModalVisible(false)} activeOpacity={0.85}>
                <Text style={styles.modalBtnSecondaryText}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalBtnPrimary} onPress={saveLimit} activeOpacity={0.85}>
                <Text style={styles.modalBtnPrimaryText}>{t('save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 20, paddingBottom: 28 },
  title: { fontSize: 22, fontWeight: '900', color: COLORS.textMain },
  subtitle: { marginTop: 6, color: COLORS.textMuted, fontSize: 13 },

  profileCard: {
    marginTop: 16,
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  profileRow: { flexDirection: 'row', alignItems: 'center' },
  avatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#E6FFFA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  nameText: { fontWeight: '900', color: COLORS.textMain, fontSize: 16 },
  emailText: { marginTop: 2, color: COLORS.textMuted, fontSize: 12 },
  editBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.secondary,
    borderRadius: 12,
  },
  editBtnText: { color: '#FFFFFF', fontWeight: '900', fontSize: 12 },

  section: { marginTop: 18 },
  sectionTitle: { color: COLORS.textMuted, fontSize: 12, fontWeight: '900', letterSpacing: 0.8, marginBottom: 8 },

  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  infoLabel: { color: COLORS.textMuted, fontSize: 12 },
  infoValue: { color: COLORS.textMain, fontWeight: '800', fontSize: 12, maxWidth: '62%', textAlign: 'right' },

  settingRow: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingTitle: { fontWeight: '900', color: COLORS.textMain },
  settingSub: { marginTop: 4, color: COLORS.textMuted, fontSize: 12 },

  langPills: { flexDirection: 'row', gap: 8 },
  langPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: COLORS.border },
  langPillActive: { backgroundColor: COLORS.secondary, borderColor: COLORS.secondary },
  langText: { fontWeight: '900', color: COLORS.textMain, fontSize: 12 },
  langTextActive: { color: '#FFFFFF' },

  logoutRow: {
    backgroundColor: '#FFF1F2',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoutText: { color: '#EF4444', fontWeight: '900' },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(2, 6, 23, 0.45)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { width: '100%', backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: COLORS.border },
  modalTitle: { fontWeight: '900', color: COLORS.textMain, fontSize: 16 },
  modalDesc: { marginTop: 6, color: COLORS.textMuted, fontSize: 12 },
  modalInput: { marginTop: 12, borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontWeight: '900', color: COLORS.textMain },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  modalBtnPrimary: { flex: 1, backgroundColor: COLORS.secondary, borderRadius: 14, paddingVertical: 12, alignItems: 'center' },
  modalBtnPrimaryText: { color: '#FFFFFF', fontWeight: '900' },
  modalBtnSecondary: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 14, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  modalBtnSecondaryText: { color: COLORS.textMain, fontWeight: '900' },
});
