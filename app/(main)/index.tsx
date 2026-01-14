// app/index.tsx
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { connect, MqttClient } from 'mqtt';
import { onValue, ref } from 'firebase/database';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../lib/api';
import { useApp } from '../../lib/appContext';
import { FIREBASE_IOT_PATH, getFirebaseDb } from '../../lib/firebase';

type Range = 'daily' | 'weekly' | 'monthly';

const COLORS = {
  background: '#FFFFFF',
  primary: '#00E6F6',
  secondary: '#006E7F',
  textMain: '#0F172A',
  textMuted: '#6B7280',
  border: '#E5E7EB',
  cardBg: '#FFFFFF',
};

const screenWidth = Dimensions.get('window').width - 32; // padding 16 kiri+kanan

const toNumber = (value: unknown, fallback: number) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
};

// ====== TIPE DATA ======
interface RealtimeData {
  watt: number;
  volt: number;
  ampere: number;
  todayKwh: number;
  limitKwh: number;
  estCostPerHour: number;
}

interface DashboardResponse {
  roomId: string;
  userName: string;
  kosName: string;
  tokenKwh: number;
  tokenEstimateDays: number;
  realtime: {
    watt: number;
    volt: number;
    ampere: number;
    todayKwh: number;
    limitKwh: number;
    estCostPerHour: number;
  };
}

interface UsageResponse {
  points: number[]; // misalnya [0.1, 0.3, ...]
}

// ====== KONFIG ======
const KOS_ID = '1';

// MQTT broker (GANTI sesuai broker-mu)
const MQTT_URL = process.env.EXPO_PUBLIC_MQTT_URL || ''; // contoh
const MQTT_USERNAME = 'mqttUser';
const MQTT_PASSWORD = 'mqttPass';
// topic MQTT dibentuk dari roomId (lihat useEffect)

const DashboardScreen = () => {
  const router = useRouter();
  const { t, user } = useApp();
  const [roomId, setRoomId] = useState<string>('');
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [range, setRange] = useState<Range>('daily');
  const [tokenCode, setTokenCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);

  const [propertyName, setPropertyName] = useState('Kos Mawar Indah');
  const [userName, setUserName] = useState('Budi Santoso');
  const [tokenKwh, setTokenKwh] = useState(0);
  const [estimateDays, setEstimateDays] = useState(0);

  const [realtime, setRealtime] = useState<RealtimeData>({
    watt: 0,
    volt: 0,
    ampere: 0,
    todayKwh: 0,
    limitKwh: 10,
    estCostPerHour: 0,
  });

  const [chartData, setChartData] = useState<number[]>([]);
  const [mqttConnected, setMqttConnected] = useState(false);

  // roomId diambil dari session user (hasil login/registrasi)
  useEffect(() => {
    const code = user?.rooms?.[0]?.room_code ?? user?.rooms?.[0]?.roomId;
    if (code != null && String(code).trim()) {
      setRoomId(String(code).trim());
    }
  }, [user]);

  // ===== REST: load dashboard awal =====
  const loadDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.get<DashboardResponse>('/dashboard', {
        params: roomId ? { roomId } : undefined,
      });
      const data = res.data;

      setPropertyName(data.kosName || 'Kos Anda');
      setUserName(data.userName || 'Penghuni');
      setTokenKwh(data.tokenKwh ?? 0);
      setEstimateDays(data.tokenEstimateDays ?? 0);
      setRealtime({
        watt: data.realtime.watt,
        volt: data.realtime.volt,
        ampere: data.realtime.ampere,
        todayKwh: data.realtime.todayKwh,
        limitKwh: data.realtime.limitKwh,
        estCostPerHour: data.realtime.estCostPerHour,
      });

      // badge notifikasi (bell)
      setUnreadCount(Number((data as any)?.unreadNotifications || 0));
    } catch (e) {
      console.warn('Gagal load dashboard:', e);
    } finally {
      setLoading(false);
    }
  };

  // ===== REST: load usage untuk chart =====
  const loadUsage = async (r: Range) => {
    try {
      setChartLoading(true);
      const res = await api.get<UsageResponse>('/usage', {
        params: roomId ? { roomId, range: r } : { range: r },
      });
      setChartData(res.data.points || []);
    } catch (e) {
      console.warn('Gagal load usage:', e);
      setChartData([]);
    } finally {
      setChartLoading(false);
    }
  };

  
  // ===== Firebase RTDB: realtime telemetry =====
  useEffect(() => {
    const db = getFirebaseDb();
    if (!db) return;
    const iotRef = ref(db, FIREBASE_IOT_PATH);
    const unsubscribe = onValue(iotRef, (snapshot) => {
      const data = snapshot.val();
      if (!data) return;
      setRealtime((prev) => ({
        watt: toNumber(data.power, prev.watt),
        volt: toNumber(data.voltage, prev.volt),
        ampere: toNumber(data.current, prev.ampere),
        todayKwh: toNumber(data.energy_kwh, prev.todayKwh),
        limitKwh: prev.limitKwh,
        estCostPerHour: prev.estCostPerHour,
      }));
    });
    return () => unsubscribe();
  }, []);

  // ===== MQTT: realtime telemetry =====
  useEffect(() => {
    if (!MQTT_URL) return;
    let client: MqttClient | null = null;

    const topic = `kos/${KOS_ID}/room/${roomId}/telemetry`;

    try {
      client = connect(MQTT_URL, {
        username: MQTT_USERNAME,
        password: MQTT_PASSWORD,
        clean: true,
        reconnectPeriod: 3000,
      });

      client.on('connect', () => {
        setMqttConnected(true);
        client?.subscribe(topic, (err) => {
          if (err) console.warn('Gagal subscribe MQTT:', err);
        });
      });

      client.on('close', () => setMqttConnected(false));

      client.on('message', (_topic, payload) => {
        try {
          const msg = JSON.parse(payload.toString());
          // msg: { voltage, current, power, todayKwh, tokenKwh, tokenEstimateDays }
          setRealtime((prev) => ({
            watt: msg.power ?? prev.watt,
            volt: msg.voltage ?? prev.volt,
            ampere: msg.current ?? prev.ampere,
            todayKwh: msg.todayKwh ?? prev.todayKwh,
            limitKwh: prev.limitKwh,
            estCostPerHour: prev.estCostPerHour,
          }));
          if (typeof msg.tokenKwh === 'number') setTokenKwh(msg.tokenKwh);
          if (typeof msg.tokenEstimateDays === 'number')
            setEstimateDays(msg.tokenEstimateDays);
        } catch (err) {
          console.warn('Payload MQTT invalid:', err);
        }
      });
    } catch (e) {
      console.warn('Gagal connect MQTT:', e);
    }

    return () => {
      client?.end(true);
    };
  }, [roomId]);

// reload data setiap layar dashboard dibuka (agar perubahan daily limit / token langsung update)
useFocusEffect(
  React.useCallback(() => {
    loadDashboard();
    loadUsage(range);
    return () => {};
  }, [range, roomId])
);

  // reload chart handled by useFocusEffect + dependency range

const handleRedeemToken = async () => {
  const clean = (tokenCode || '').replace(/\s+/g, '');
  if (clean.length !== 20) {
    Alert.alert(t('fillToken'), t('tokenPlaceholder'));
    return;
  }
  try {
    const payload: any = { token: clean };
    if (roomId) payload.roomId = roomId;
    await api.post('/token/redeem', payload);
    Alert.alert('OK', t('redeemSuccess'));
    setTokenCode('');
    await loadDashboard();
  } catch (err: any) {
    const msg = err?.response?.data?.message || t('tokenRedeemFail');
    Alert.alert(t('fillToken'), msg);
  }
};

  const getChartLabels = () => {
    const length = chartData.length || 7;
    if (range === 'daily') {
      return ['00', '04', '08', '12', '16', '20', '24'].slice(0, length);
    }
    if (range === 'weekly') {
      return ['M1', 'M2', 'M3', 'M4'].slice(0, length);
    }
    return ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun'].slice(0, length);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View
          style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
        >
          <ActivityIndicator size="large" color={COLORS.secondary} />
          <Text style={{ marginTop: 8, color: COLORS.textMuted }}>
            {t('loadingDashboard')}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.propertyName}>{propertyName}</Text>
              <Text style={styles.greeting}>
                {t('hello')}, {userName} -{' '}
                <Text style={styles.roomName}>{t('roomLabel')} {roomId}</Text>
              </Text>
            </View>
            <View style={styles.headerRight}>
              <TouchableOpacity style={styles.bellButton} onPress={() => router.push('/(main)/notifications')}>
                <Ionicons
                  name="notifications-outline"
                  size={20}
                  color={COLORS.secondary}
                />
                {unreadCount > 0 ? (
                  <View style={styles.bellBadge}>
                    <Text style={styles.bellBadgeText}>
                      {unreadCount > 99 ? '99+' : String(unreadCount)}
                    </Text>
                  </View>
                ) : null}
              </TouchableOpacity>
              <View style={styles.statusPill}>
                <Ionicons
                  name={mqttConnected ? 'wifi-outline' : 'wifi'}
                  size={16}
                  color={COLORS.primary}
                  style={{ marginRight: 4 }}
                />
                <Text style={styles.statusText}>
                  {mqttConnected ? t('online') : t('offline')}
                </Text>
              </View>
            </View>
          </View>

          {/* Ringkasan token */}
          <View style={styles.summaryRow}>
            <View style={styles.summaryCard}>
              <View style={styles.summaryIcon}>
                <Ionicons
                  name="flash-outline"
                  size={18}
                  color={COLORS.secondary}
                />
              </View>
              <Text style={styles.summaryLabel}>{t('tokenTop')}</Text>
              <View style={styles.summaryValueRow}>
                <Text style={styles.summaryValue}>{tokenKwh.toFixed(1)}</Text>
                <Text style={styles.summaryUnit}>kWh</Text>
              </View>
            </View>

            <View style={styles.summaryCard}>
              <View style={[styles.summaryIcon, { backgroundColor: '#FFF7E5' }]}>
                <Ionicons name="time-outline" size={18} color="#F59E0B" />
              </View>
              <Text style={styles.summaryLabel}>{t('tokenDays')}</Text>
              <View style={styles.summaryValueRow}>
                <Text style={styles.summaryValue}>
                  {estimateDays.toFixed(0)}
                </Text>
                <Text style={styles.summaryUnit}>{t('days')}</Text>
              </View>
            </View>
          </View>

          {/* Beban listrik realtime */}
          <LinearGradient
            colors={['#006E7F', '#004352']}
            style={styles.realtimeCard}
          >
            <View style={styles.realtimeHeaderRow}>
              <View style={styles.realtimeHeaderLeft}>
                <View style={styles.realtimeIconCircle}>
                  <Ionicons
                    name="flash-outline"
                    size={18}
                    color={COLORS.primary}
                  />
                </View>
                <Text style={styles.realtimeTitle}>
                  {t('realtimeLoadTitle')}
                </Text>
              </View>
            </View>

            <Text style={styles.realtimeWatt}>
              {realtime.watt.toFixed(0)}
            </Text>
            <Text style={styles.realtimeWattUnit}>Watt</Text>

            <View style={styles.realtimeRow}>
              <Text style={styles.realtimeText}>
                {t('voltage')}{' '}
                <Text style={styles.realtimeStrong}>
                  {realtime.volt.toFixed(0)} V
                </Text>
              </Text>
              <Text style={styles.realtimeText}>
                {t('current')}{' '}
                <Text style={styles.realtimeStrong}>
                  {realtime.ampere.toFixed(2)} A
                </Text>
              </Text>
            </View>

            <View style={styles.realtimeDivider} />

            <View style={styles.realtimeBottomRow}>
              <Text style={styles.realtimeText}>
                {t('estCost')}{' '}
                <Text style={styles.realtimeStrong}>
                  Rp {realtime.estCostPerHour.toLocaleString('id-ID')} {t('perHour')}
                </Text>
              </Text>
              <Text style={styles.realtimeToday}>
                {t('today')}{' '}
                <Text style={styles.realtimeTodayStrong}>
                  {realtime.todayKwh.toFixed(2)} / {realtime.limitKwh} kWh
                </Text>
              </Text>
            </View>
          </LinearGradient>

          {/* Isi token listrik */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardHeaderLeft}>
                <View style={styles.cardHeaderIcon}>
                  <Ionicons name="flash" size={16} color="#F97316" />
                </View>
                <Text style={styles.cardTitle}>{t('fillToken')}</Text>
              </View>
            </View>
            <TextInput
              style={styles.tokenInput}
              placeholder={t('tokenPlaceholder')}
              placeholderTextColor="#9CA3AF"
              value={tokenCode}
              onChangeText={setTokenCode}
            />
            <TouchableOpacity style={styles.tokenButton} onPress={handleRedeemToken}>
              <Text style={styles.tokenButtonText}>{t('fillNow')}</Text>
            </TouchableOpacity>
          </View>

          {/* Grafik pemakaian */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>{t('usageChart')}</Text>
              <View style={styles.rangeTabs}>
                {(['daily', 'weekly', 'monthly'] as Range[]).map((key) => (
                  <TouchableOpacity
                    key={key}
                    style={[
                      styles.rangeTab,
                      range === key && styles.rangeTabActive,
                    ]}
                    onPress={() => setRange(key)}
                  >
                    <Text
                      style={[
                        styles.rangeTabText,
                        range === key && styles.rangeTabTextActive,
                      ]}
                    >
                      {key === 'daily'
                        ? t('rangeDaily')
                        : key === 'weekly'
                        ? t('rangeWeekly')
                        : t('rangeMonthly')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {chartLoading ? (
              <View
                style={{ paddingVertical: 40, alignItems: 'center' }}
              >
                <ActivityIndicator color={COLORS.secondary} />
              </View>
            ) : (
              <LineChart
                data={{
                  labels: getChartLabels(),
                  datasets: [
                    {
                      data: chartData.length ? chartData : [0, 0, 0, 0],
                      color: () => COLORS.secondary,
                      strokeWidth: 2,
                    },
                  ],
                }}
                width={screenWidth}
                height={180}
                withInnerLines
                withOuterLines={false}
                withShadow
                bezier
                chartConfig={{
                  backgroundColor: '#FFFFFF',
                  backgroundGradientFrom: '#FFFFFF',
                  backgroundGradientTo: '#FFFFFF',
                  decimalPlaces: 1,
                  color: (opacity = 1) =>
                    `rgba(0, 110, 127, ${opacity})`,
                  labelColor: (opacity = 1) =>
                    `rgba(107, 114, 128, ${opacity})`,
                  propsForDots: {
                    r: '4',
                    strokeWidth: '2',
                    stroke: COLORS.primary,
                  },
                  propsForBackgroundLines: {
                    stroke: '#E5E7EB',
                    strokeDasharray: '4 4',
                  },
                }}
                style={styles.chartKit}
              />
            )}
          </View>

          {/* {t('connectIotTitle')} */}
          <Link href="/connect-device" asChild>
            <TouchableOpacity style={styles.connectCard}>
              <View style={styles.connectLeft}>
                <View style={styles.connectIconCircle}>
                  <Ionicons
                    name="qr-code-outline"
                    size={22}
                    color={COLORS.primary}
                  />
                </View>
                <View style={{ marginLeft: 10 }}>
                  <Text style={styles.connectTitle}>
                    {t('connectIotTitle')}
                  </Text>
                  <Text style={styles.connectSubtitle}>
                    {t('connectIotSubtitle')}
                  </Text>
                </View>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color="#E5E7EB"
              />
            </TouchableOpacity>
          </Link>

          <View style={{ height: 24 }} />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

// ===== STYLE (sama seperti versi sebelumnya + sedikit tambahan) =====
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    padding: 16,
    backgroundColor: COLORS.background,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  propertyName: {
    color: COLORS.textMain,
    fontSize: 18,
    fontWeight: '700',
  },
  greeting: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  roomName: {
    color: COLORS.secondary,
    fontWeight: '600',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bellButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    backgroundColor: '#FFFFFF',
  },
  bellBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  bellBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#ECFEFF',
  },
  statusText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '600',
  },
  summaryRow: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: COLORS.cardBg,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 1,
  },
  summaryIcon: {
    width: 28,
    height: 28,
    borderRadius: 999,
    backgroundColor: '#E0FBFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  summaryValueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 2,
  },
  summaryValue: {
    color: COLORS.textMain,
    fontSize: 22,
    fontWeight: '700',
  },
  summaryUnit: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginLeft: 4,
    marginBottom: 2,
  },
  card: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardHeaderIcon: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: '#FFF7ED',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  cardTitle: {
    color: COLORS.textMain,
    fontSize: 15,
    fontWeight: '600',
  },
  tokenInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.textMain,
    marginBottom: 10,
  },
  tokenButton: {
    backgroundColor: COLORS.secondary,
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: 'center',
  },
  tokenButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  rangeTabs: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 999,
    padding: 3,
  },
  rangeTab: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  rangeTabActive: {
    backgroundColor: '#FFFFFF',
  },
  rangeTabText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  rangeTabTextActive: {
    color: COLORS.secondary,
    fontWeight: '600',
  },
  chartKit: {
    marginTop: 6,
    borderRadius: 16,
  },
  realtimeCard: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
  },
  realtimeHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  realtimeHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  realtimeIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 999,
    backgroundColor: '#035566',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  realtimeTitle: {
    color: '#E0F2FE',
    fontSize: 14,
    fontWeight: '600',
  },
  realtimeWatt: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '700',
    marginTop: 6,
  },
  realtimeWattUnit: {
    color: '#BAE6FD',
    fontSize: 13,
  },
  realtimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  realtimeText: {
    color: '#E0F2FE',
    fontSize: 12,
  },
  realtimeStrong: {
    fontWeight: '600',
  },
  realtimeDivider: {
    height: 1,
    backgroundColor: '#0F172A55',
    marginVertical: 10,
  },
  realtimeBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  realtimeToday: {
    color: '#FCA5A5',
    fontSize: 12,
  },
  realtimeTodayStrong: {
    fontWeight: '700',
  },
  connectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.secondary,
    borderRadius: 16,
    padding: 14,
    marginTop: 4,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 6,
    elevation: 4,
  },
  connectLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  connectIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,230,246,0.14)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  connectTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  connectSubtitle: {
    color: '#9CA3AF',
    fontSize: 11,
    marginTop: 2,
    maxWidth: 230,
  },
});

export default DashboardScreen;



