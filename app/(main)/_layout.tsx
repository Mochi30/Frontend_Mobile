// app/_layout.tsx
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { useApp } from '../../lib/appContext';
import { Platform, TouchableOpacity, View } from 'react-native';
import '../../polyfills';

const PRIMARY = '#00E6F6';
const SECONDARY = '#006E7F';

export default function MainLayout() {
  const { t } = useApp();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: SECONDARY,
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 11,
          marginBottom: Platform.OS === 'ios' ? 0 : 4,
        },
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E5E7EB',
          height: 64,
        },
      }}
    >
      {/* Kamar (Dashboard) */}
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabHome'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home-outline" color={color} size={size} />
          ),
        }}
      />

      {/* Token */}
      <Tabs.Screen
        name="token-shop"
        options={{
          title: t('tabToken'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="card-outline" color={color} size={size} />
          ),
        }}
      />

      {/* Tombol tengah: Scan / Konek Alat */}
      <Tabs.Screen
        name="connect-device"
        options={{
          title: '',
          tabBarLabel: () => null,
          tabBarIcon: () => null,
          tabBarButton: (props) => (
            <TouchableOpacity
              {...props}
              activeOpacity={0.85}
              style={[
                props.style,
                {
                  top: -20,
                  justifyContent: 'center',
                  alignItems: 'center',
                },
              ]}
            >
              <View
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: 30,
                  backgroundColor: PRIMARY,
                  justifyContent: 'center',
                  alignItems: 'center',
                  shadowColor: PRIMARY,
                  shadowOpacity: 0.5,
                  shadowRadius: 10,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: 6,
                }}
              >
                <Ionicons name="scan-outline" size={26} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
          ),
        }}
      />

      {/* Riwayat */}
      <Tabs.Screen
        name="history"
        options={{
          title: t('tabHistory'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="time-outline" color={color} size={size} />
          ),
        }}
      />

      {/* Anak Kos (Profil) */}
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabProfile'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" color={color} size={size} />
          ),
        }}
      />
      
      <Tabs.Screen
  name="profile-form"
  options={{
    href: null,                 // tidak muncul di tab bar
    tabBarStyle: { display: 'none' }, // sembunyikan tab bar saat layar ini aktif
  }}
/>

      {/* Screen pemilihan metode pembayaran (tidak muncul di tab) */}
      <Tabs.Screen
        name="payment-method"
        options={{
          href: null,               // tidak punya tab sendiri
          tabBarStyle: { display: 'none' }, // sembunyikan tab bar saat screen ini aktif
        }}
      />


{/* Screen scan QR (tidak muncul di tab) */}
<Tabs.Screen
  name="scan-qr"
  options={{
    href: null,
    tabBarStyle: { display: 'none' },
  }}
/>


      {/* Screen notifications (tidak muncul di tab) */}
      <Tabs.Screen
        name="notifications"
        options={{
          href: null,
          tabBarStyle: { display: 'none' },
        }}
      />

      {/* Screen sukses pembayaran (tidak muncul di tab) */}
      <Tabs.Screen
        name="payment-success"
        options={{
          href: null,
          tabBarStyle: { display: 'none' },
        }}
      />
    </Tabs>
  );
}
