// app/token-shop.tsx
import { useRouter } from 'expo-router';
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../../lib/appContext';

const COLORS = {
  background: '#FFFFFF',
  primary: '#00E6F6',
  secondary: '#006E7F',
  textMain: '#0F172A',
  textMuted: '#6B7280',
  border: '#E5E7EB',
};

const VOUCHERS = [
  { id: 'v1', price: 200000, kwh: 120 },
  { id: 'v2', price: 500000, kwh: 337.5 },
  { id: 'v3', price: 750000, kwh: 500 },
];

export default function TokenShopScreen() {
  const router = useRouter();
  const { t } = useApp();

  const handleSelectVoucher = (price: number, kwh: number) => {
    router.push({
      pathname: '/(main)/payment-method',
      params: { price: String(price), kwh: String(kwh) },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{t('tokenShopTitle')}</Text>
        <Text style={styles.subtitle}>{t('tokenShopSubtitle')}</Text>

        {VOUCHERS.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.card}
            onPress={() => handleSelectVoucher(item.price, item.kwh)}
            activeOpacity={0.85}
          >
            <View>
              <Text style={styles.price}>
                Rp {item.price.toLocaleString('id-ID')}
              </Text>
              <Text style={styles.kwh}>{item.kwh} kWh</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{t('buy')}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 16, backgroundColor: COLORS.background },
  title: {
    color: COLORS.textMain,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginBottom: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 1,
  },
  price: {
    color: COLORS.secondary,
    fontSize: 18,
    fontWeight: '800',
  },
  kwh: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: COLORS.primary,
  },
  badgeText: {
    color: '#0F172A',
    fontWeight: '800',
    fontSize: 13,
  },
});
