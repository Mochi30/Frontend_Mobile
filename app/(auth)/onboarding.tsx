import React, { useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    key: 's1',
    title: 'Pantau listrik kos',
    desc: 'Lihat konsumsi listrik harian, batas pemakaian, dan estimasi biaya secara realtime.',
    icon: 'speedometer-outline' as const,
  },
  {
    key: 's2',
    title: 'Beli token lebih cepat',
    desc: 'Pembelian token tercatat rapi dan kode token bisa langsung disalin.',
    icon: 'flash-outline' as const,
  },
  {
    key: 's3',
    title: 'Koneksikan alat dengan QR',
    desc: 'Scan QR di alat IoT untuk menghubungkan meteran ke aplikasi.',
    icon: 'qr-code-outline' as const,
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const listRef = useRef<FlatList>(null);

  const lastIndex = SLIDES.length - 1;

  const dots = useMemo(() => SLIDES.map((_, i) => i), []);

  const goNext = async () => {
    if (page >= lastIndex) {
      await AsyncStorage.setItem('onboarding_done', '1');
      router.replace('/(auth)/login');
      return;
    }
    listRef.current?.scrollToIndex({ index: page + 1, animated: true });
  };

  const skip = async () => {
    await AsyncStorage.setItem('onboarding_done', '1');
    router.replace('/(auth)/login');
  };

  return (
    <View style={styles.container}>
      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(it) => it.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => {
          const newPage = Math.round(e.nativeEvent.contentOffset.x / width);
          setPage(newPage);
        }}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View style={styles.iconCircle}>
              <Ionicons name={item.icon} size={42} color="#006E7F" />
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.desc}>{item.desc}</Text>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.dots}>
          {dots.map((i) => (
            <View key={i} style={[styles.dot, i === page ? styles.dotActive : null]} />
          ))}
        </View>

        <View style={styles.buttonsRow}>
          <TouchableOpacity style={styles.skipButton} onPress={skip} activeOpacity={0.85}>
            <Text style={styles.skipButtonText}>Lewati</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={goNext} activeOpacity={0.85}>
            <Text style={styles.buttonText}>{page >= lastIndex ? 'Mulai' : 'Lanjutkan'}</Text>
            <Ionicons name="arrow-forward-outline" size={18} color="#FFF" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  slide: { flex: 1, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center' },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#E6FAFD',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  title: { fontSize: 26, fontWeight: '800', color: '#0F172A', textAlign: 'center' },
  desc: { marginTop: 10, fontSize: 14, color: '#6B7280', textAlign: 'center', lineHeight: 20 },
  footer: { paddingHorizontal: 24, paddingBottom: 28, paddingTop: 10 },
  dots: { flexDirection: 'row', justifyContent: 'center', marginBottom: 14 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#E5E7EB', marginHorizontal: 5 },
  dotActive: { backgroundColor: '#00E6F6', width: 22 },
  buttonsRow: { flexDirection: 'row', gap: 12 },
  skipButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#006E7F',
  },
  skipButtonText: { color: '#006E7F', fontSize: 16, fontWeight: '700' },
  button: {
    flex: 1,
    backgroundColor: '#006E7F',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  buttonText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
});
