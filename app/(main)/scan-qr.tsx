import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../lib/appContext';

const COLORS = {
  background: '#000',
  overlay: 'rgba(0,0,0,0.55)',
  primary: '#00E6F6',
  text: '#FFF',
};

export default function ScanQrScreen() {
  const router = useRouter();
  const { t } = useApp();

  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    if (!permission) requestPermission();
  }, [permission, requestPermission]);

  const onBarcodeScanned = ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);

    const cleaned = (data || '').toString().trim();

    router.replace({
      pathname: '/(main)/connect-device',
      params: { deviceId: cleaned },
    });
  };

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.text}>{t('cameraDenied')}</Text>
        <TouchableOpacity style={styles.btn} onPress={requestPermission}>
          <Text style={styles.btnText}>{t('requestAgain')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, { marginTop: 10 }]} onPress={() => router.back()}>
          <Text style={styles.btnText}>{t('back')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={scanned ? undefined : onBarcodeScanned}
      />

      <SafeAreaView style={styles.topBar}>
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color="#FFF" />
          <Text style={styles.topText}>{t('back')}</Text>
        </TouchableOpacity>
      </SafeAreaView>

      <View style={styles.overlayTop} />
      <View style={styles.overlayMiddle}>
        <View style={styles.overlaySide} />
        <View style={styles.frame}>
          <View style={styles.frameCornerTL} />
          <View style={styles.frameCornerTR} />
          <View style={styles.frameCornerBL} />
          <View style={styles.frameCornerBR} />
        </View>
        <View style={styles.overlaySide} />
      </View>
      <View style={styles.overlayBottom}>
        <Text style={styles.hint}>{t('qrHint')}</Text>
        {scanned ? (
          <TouchableOpacity style={styles.btn} onPress={() => setScanned(false)}>
            <Text style={styles.btnText}>{t('scanAgain')}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF', padding: 24 },
  text: { color: '#0F172A', fontWeight: '700' },
  btn: { marginTop: 14, backgroundColor: '#006E7F', paddingVertical: 12, paddingHorizontal: 18, borderRadius: 14 },
  btnText: { color: '#FFF', fontWeight: '800' },

  container: { flex: 1, backgroundColor: COLORS.background },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 5, paddingHorizontal: 14, paddingTop: 10 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8 },
  topText: { color: '#FFF', fontWeight: '800' },

  overlayTop: { flex: 1, backgroundColor: COLORS.overlay },
  overlayMiddle: { flexDirection: 'row' },
  overlaySide: { flex: 1, backgroundColor: COLORS.overlay },
  overlayBottom: { flex: 1, backgroundColor: COLORS.overlay, alignItems: 'center', paddingTop: 16 },
  hint: { color: COLORS.text, fontWeight: '700' },

  frame: { width: 260, height: 260, borderRadius: 18, overflow: 'hidden', position: 'relative' },
  frameCornerTL: { position: 'absolute', top: 0, left: 0, width: 34, height: 34, borderTopWidth: 4, borderLeftWidth: 4, borderColor: COLORS.primary, borderTopLeftRadius: 18 },
  frameCornerTR: { position: 'absolute', top: 0, right: 0, width: 34, height: 34, borderTopWidth: 4, borderRightWidth: 4, borderColor: COLORS.primary, borderTopRightRadius: 18 },
  frameCornerBL: { position: 'absolute', bottom: 0, left: 0, width: 34, height: 34, borderBottomWidth: 4, borderLeftWidth: 4, borderColor: COLORS.primary, borderBottomLeftRadius: 18 },
  frameCornerBR: { position: 'absolute', bottom: 0, right: 0, width: 34, height: 34, borderBottomWidth: 4, borderRightWidth: 4, borderColor: COLORS.primary, borderBottomRightRadius: 18 },
});
