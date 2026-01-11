// app_two/lib/appContext.tsx
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, setAuthToken } from './api';

export type Language = 'id' | 'en';

const STRINGS: Record<Language, Record<string, string>> = {
  id: {
    // Tabs
    tabHome: 'Beranda',
    tabToken: 'Token',
    tabScan: 'Scan',
    tabHistory: 'Riwayat',
    tabProfile: 'Profil',

    // Common
    loading: 'Memuat...',
    save: 'Simpan',
    cancel: 'Batal',
    close: 'Tutup',
    networkError: 'Tidak bisa terhubung ke server. Pastikan backend berjalan dan HP/PC satu jaringan.',

    // Dashboard
    dashboardTitle: 'Dashboard',
    hello: 'Halo',
    loadingDashboard: 'Memuat dashboard...',
    connectIotTitle: 'Koneksikan ke Alat IoT',
    connectIotSubtitle: 'Scan QR atau masukkan ID alat untuk mulai monitoring.',

    connectDeviceTitle: 'Koneksikan ke Alat IoT',
    connectDeviceSubtitle: 'Scan QR di alat listrik atau masukkan ID alat secara manual.',
    scanQr: 'Scan QR',
    scanQrDesc: 'Gunakan kamera untuk membaca QR.',
    deviceIdLabel: 'ID Alat',
    connectButton: 'Koneksikan',
    connectAlertTitle: 'Konek Alat',
    connectAlertEmpty: 'Silakan isi ID alat / hasil scan QR.',
    connectSuccessTitle: 'Berhasil',
    connectSuccessMsg: 'Alat terhubung (simulasi).',
    cameraDenied: 'Izin kamera ditolak.',
    requestAgain: 'Minta Izin Lagi',
    back: 'Kembali',
    qrHint: 'Arahkan kamera ke QR pada alat.',
    scanAgain: 'Scan Lagi',
    tokenTop: 'Token Tersisa',
    tokenDays: 'Estimasi',
    days: 'hari',
    fillToken: 'Isi Token Listrik',
    tokenPlaceholder: 'Masukkan 20 digit kode token',
    fillNow: 'Isi Sekarang ➜',
    usageChart: 'Grafik Pemakaian',
    rangeDaily: 'Harian',
    rangeWeekly: 'Mingguan',
    rangeMonthly: 'Bulanan',
    notificationBell: 'Notifikasi',

    roomLabel: 'Kamar',
    online: 'Online',
    offline: 'Offline',
    remainingTokenLabel: 'Sisa Token',
    estRunOut: 'Estimasi Habis',
    realtimeLoadTitle: 'Beban Listrik Real-time',
    voltage: 'Tegangan',
    current: 'Arus',
    today: 'Hari ini',
    estCost: 'Estimasi biaya',
    perHour: '/ jam',

    // Notifications
    notifications: 'Notifikasi',
    markRead: 'Tandai dibaca',
    noNotifications: 'Belum ada notifikasi.',

    // History / Invoice
    historyTitle: 'Riwayat Transaksi',
    historySubtitle: 'Daftar pembelian token terakhir.',
    buyToken: 'Beli Token',
    status: 'Status',
    ref: 'Ref',
    tokenLabel: 'Token',
    invoiceTitle: 'Invoice Pembelian Token',
    referenceLabel: 'Reference',
    dateLabel: 'Tanggal',
    methodLabel: 'Metode',
    amountLabel: 'Nominal',
    kwhLabel: 'kWh',
    adminLabel: 'Admin',
    totalLabel: 'Total',
    copyToken: 'Salin Token',
    useToken: 'Gunakan Token',
    tokenUsed: 'Token sudah digunakan',
    redeemConfirm: 'Gunakan token ini untuk menambah kWh?',
    tokenRedeemSuccess: 'Token berhasil digunakan.',
    tokenRedeemFail: 'Gagal menggunakan token.',

    // Profile
    profileTitle: 'Profil',
    housingInfo: 'Info Hunian',
    kosName: 'Nama Kos',
    meterId: 'ID Meter',
    profileSubtitle: 'Kelola data pribadi dan preferensi pemakaian listrik.',
    editProfile: 'Edit Profil',
    settings: 'Pengaturan',
    dailyLimit: 'Batas Indikator Harian',
    language: 'Bahasa Aplikasi',
    logout: 'Keluar',

    // Profile Form
    editProfileTitle: 'Edit Profil',
    fullName: 'Nama Lengkap',
    email: 'Email',
    phone: 'No. HP (opsional)',
    passwordNew: 'Password Baru (opsional)',
    profileSaved: 'Profil berhasil disimpan.',
    profileSaveFailed: 'Gagal menyimpan profil.',

    // Token Shop
    tokenShopTitle: 'Token Listrik',
    tokenShopSubtitle: 'Pilih nominal token yang ingin kamu beli.',
    buy: 'Beli',

    // Payment
    paymentTitle: 'Pembayaran Token',
    pay: 'Bayar Sekarang',
    methodNotSelectedTitle: 'Metode belum dipilih',
    methodNotSelectedMsg: 'Silakan pilih metode pembayaran.',
    paymentFailed: 'Pembayaran gagal. Coba lagi.',
    paymentPendingTitle: 'Menunggu Pembayaran',
    paymentPendingSubtitle: 'Selesaikan pembayaran di Midtrans lalu cek status.',
    paymentFailedTitle: 'Pembayaran Gagal',
    paymentFailedSubtitle: 'Transaksi tidak berhasil. Silakan coba lagi.',
    paymentSuccessTitle: 'Pembayaran Berhasil',
    paymentSuccessSubtitle: 'Token listrik siap digunakan.',
    viewHistory: 'Lihat Riwayat',
    goBack: 'Kembali',
    copySuccess: 'Kode token sudah disalin.',
    redeemNow: 'Gunakan token sekarang',
    redeemSuccess: 'Token berhasil digunakan. kWh bertambah.',
    checkStatus: 'Cek Status',

    // Auth - Login/Register
    loginTitle: 'Masuk',
    loginSubtitle: 'Selamat datang kembali 👋',
    password: 'Password',
    forgotPassword: 'Lupa password?',
    loginWithGoogle: 'Masuk dengan Google',
    loginButton: 'Masuk',
    loginFailed: 'Login gagal. Coba lagi.',
    loginNotRegistered: 'Login gagal. Silahkan daftar terlebih dahulu.',
    loginInvalid: 'Email atau password salah.',
    noAccount: 'Belum punya akun?',
    registerLink: 'Daftar',
    registerFailed: 'Gagal daftar. Coba lagi.',
    registerAlready: 'Akun sudah pernah didaftarkan.',

    registerTitle: 'Buat Akun',
    registerSubtitle: 'Lengkapi data untuk mulai memakai aplikasi.',
    name: 'Nama',
    roomNumber: 'Nomor Kamar',
    roomNumberPlaceholder: 'Contoh: 203',
    confirmPassword: 'Konfirmasi Password',
    haveAccount: 'Sudah punya akun?',
    goLogin: 'Masuk',

    // Auth - Forgot/Reset
    forgotTitle: 'Lupa Password',
    forgotSubtitle: 'Masukkan email untuk mendapatkan kode reset.',
    sendReset: 'Kirim Kode',
    resetTitle: 'Reset Password',
    resetSubtitle: 'Masukkan kode dan password baru.',
    resetCode: 'Kode Reset',
    newPassword: 'Password Baru',
    confirmNewPassword: 'Konfirmasi Password Baru',
    resetButton: 'Reset',

    // Generic alerts
    requiredEmailPassword: 'Email dan password wajib diisi.',
    requiredNameEmailPassword: 'Nama, email, dan password wajib diisi.',
    requiredRegisterFields: 'Nama, nomor kamar, email, dan password wajib diisi.',
    passwordMin6: 'Password minimal 6 karakter.',
    passwordMismatch: 'Konfirmasi password tidak sama.',
    requiredEmail: 'Email wajib diisi.',
  },

  en: {
    // Tabs
    tabHome: 'Home',
    tabToken: 'Token',
    tabScan: 'Scan',
    tabHistory: 'History',
    tabProfile: 'Profile',

    // Common
    loading: 'Loading...',
    save: 'Save',
    cancel: 'Cancel',
    close: 'Close',
    networkError: 'Cannot reach server. Make sure backend is running and your phone/PC are on the same network.',

    // Dashboard
    dashboardTitle: 'Dashboard',
    hello: 'Hi',
    loadingDashboard: 'Loading dashboard...',
    connectIotTitle: 'Connect to IoT Device',
    connectIotSubtitle: 'Scan QR or enter device ID to start monitoring.',

    connectDeviceTitle: 'Connect to IoT Device',
    connectDeviceSubtitle: 'Scan the QR on the device or enter the device ID manually.',
    scanQr: 'Scan QR',
    scanQrDesc: 'Use camera to scan the QR code.',
    deviceIdLabel: 'Device ID',
    connectButton: 'Connect',
    connectAlertTitle: 'Connect Device',
    connectAlertEmpty: 'Please enter a device ID / scanned QR result.',
    connectSuccessTitle: 'Success',
    connectSuccessMsg: 'Device connected (simulation).',
    cameraDenied: 'Camera permission denied.',
    requestAgain: 'Request Permission',
    back: 'Back',
    qrHint: 'Point the camera at the device QR code.',
    scanAgain: 'Scan Again',
    tokenTop: 'Remaining Token',
    tokenDays: 'Estimate',
    days: 'days',
    fillToken: 'Redeem Electricity Token',
    tokenPlaceholder: 'Enter 20-digit token code',
    fillNow: 'Redeem ➜',
    usageChart: 'Usage Chart',
    rangeDaily: 'Daily',
    rangeWeekly: 'Weekly',
    rangeMonthly: 'Monthly',
    notificationBell: 'Notifications',

    roomLabel: 'Room',
    online: 'Online',
    offline: 'Offline',
    remainingTokenLabel: 'Remaining Token',
    estRunOut: 'Run-out Estimate',
    realtimeLoadTitle: 'Real-time Load',
    voltage: 'Voltage',
    current: 'Current',
    today: 'Today',
    estCost: 'Estimated cost',
    perHour: '/ hour',

    // Notifications
    notifications: 'Notifications',
    markRead: 'Mark as read',
    noNotifications: 'No notifications yet.',

    // History / Invoice
    historyTitle: 'Transaction History',
    historySubtitle: 'Your recent token purchases.',
    buyToken: 'Buy Token',
    status: 'Status',
    ref: 'Ref',
    tokenLabel: 'Token',
    invoiceTitle: 'Token Purchase Invoice',
    referenceLabel: 'Reference',
    dateLabel: 'Date',
    methodLabel: 'Method',
    amountLabel: 'Amount',
    kwhLabel: 'kWh',
    adminLabel: 'Admin Fee',
    totalLabel: 'Total',
    copyToken: 'Copy Token',
    useToken: 'Use Token',
    tokenUsed: 'Token already used',
    redeemConfirm: 'Use this token to add kWh?',
    tokenRedeemSuccess: 'Token redeemed successfully.',
    tokenRedeemFail: 'Failed to redeem token.',

    // Profile
    profileTitle: 'Profile',
    profileSubtitle: 'Manage your personal data and electricity preferences.',
    housingInfo: 'Housing Info',
    kosName: 'Kos Name',
    meterId: 'Meter ID',
    editProfile: 'Edit Profile',
    settings: 'Settings',
    dailyLimit: 'Daily Indicator Limit',
    language: 'App Language',
    logout: 'Logout',

    // Profile Form
    editProfileTitle: 'Edit Profile',
    fullName: 'Full Name',
    email: 'Email',
    phone: 'Phone (optional)',
    passwordNew: 'New Password (optional)',
    profileSaved: 'Profile saved.',
    profileSaveFailed: 'Failed to save profile.',

    // Token Shop
    tokenShopTitle: 'Electricity Token',
    tokenShopSubtitle: 'Choose a token amount to buy.',
    buy: 'Buy',

    // Payment
    paymentTitle: 'Token Payment',
    pay: 'Pay Now',
    methodNotSelectedTitle: 'Method not selected',
    methodNotSelectedMsg: 'Please choose a payment method.',
    paymentFailed: 'Payment failed. Please try again.',
    paymentPendingTitle: 'Waiting for Payment',
    paymentPendingSubtitle: 'Complete the Midtrans payment, then check the status.',
    paymentFailedTitle: 'Payment Failed',
    paymentFailedSubtitle: 'The transaction did not succeed. Please try again.',
    paymentSuccessTitle: 'Payment Successful',
    paymentSuccessSubtitle: 'Your token is ready to use.',
    viewHistory: 'View History',
    goBack: 'Back',
    copySuccess: 'Token code copied.',
    redeemNow: 'Use token now',
    redeemSuccess: 'Token redeemed. kWh increased.',
    checkStatus: 'Check Status',

    // Auth - Login/Register
    loginTitle: 'Sign in',
    loginSubtitle: 'Welcome back 👋',
    password: 'Password',
    forgotPassword: 'Forgot password?',
    loginWithGoogle: 'Continue with Google',
    loginButton: 'Sign in',
    loginFailed: 'Login failed. Please try again.',
    loginNotRegistered: 'Login failed. Please register first.',
    loginInvalid: 'Incorrect email or password.',
    noAccount: "Don't have an account?",
    registerLink: 'Register',
    registerFailed: 'Registration failed. Please try again.',
    registerAlready: 'Account already registered.',

    registerTitle: 'Create Account',
    registerSubtitle: 'Fill in your details to get started.',
    name: 'Name',
    roomNumber: 'Room Number',
    roomNumberPlaceholder: 'Example: 203',
    confirmPassword: 'Confirm Password',
    haveAccount: 'Already have an account?',
    goLogin: 'Sign in',

    // Auth - Forgot/Reset
    forgotTitle: 'Forgot Password',
    forgotSubtitle: 'Enter your email to receive a reset code.',
    sendReset: 'Send Code',
    resetTitle: 'Reset Password',
    resetSubtitle: 'Enter the code and your new password.',
    resetCode: 'Reset Code',
    newPassword: 'New Password',
    confirmNewPassword: 'Confirm New Password',
    resetButton: 'Reset',

    // Generic alerts
    requiredEmailPassword: 'Email and password are required.',
    requiredNameEmailPassword: 'Name, email, and password are required.',
    requiredRegisterFields: 'Name, room number, email, and password are required.',
    passwordMin6: 'Password must be at least 6 characters.',
    passwordMismatch: 'Passwords do not match.',
    requiredEmail: 'Email is required.',
  },
};

type AppContextValue = {
  language: Language;
  t: (key: string) => string;
  setLanguage: (lang: Language) => Promise<void>;

  authToken: string | null;
  user: any | null;

  setSession: (token: string, user: any) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('id');
  const [authToken, setAuthTokenState] = useState<string | null>(null);
  const [user, setUser] = useState<any | null>(null);

  const t = (key: string) => STRINGS[language]?.[key] ?? key;

  const setSession = async (token: string, nextUser: any) => {
    setAuthToken(token);
    setAuthTokenState(token);

    setUser(nextUser ?? null);

    await AsyncStorage.setItem('auth_token', token);
    await AsyncStorage.setItem('user', JSON.stringify(nextUser ?? null));

    const lang = (nextUser?.language ?? null) as Language | null;
    if (lang && (lang === 'id' || lang === 'en')) {
      setLanguageState(lang);
      await AsyncStorage.setItem('language', lang);
    }
  };

  const refreshUser = async () => {
    try {
      const res = await api.get('/profile');
      const next = res.data?.user ?? null;
      if (next) {
        // Keep rooms from previous session if API does not return them.
        setUser((prev: any) => {
          const prevRooms = prev?.rooms ?? null;
          const nextRooms = next?.rooms ?? prevRooms;
          return { ...(prev ?? {}), ...(next ?? {}), rooms: nextRooms };
        });
        // Persist merged user to storage
        const merged = (() => {
          try {
            const prev = user;
            const prevRooms = prev?.rooms ?? null;
            const nextRooms = next?.rooms ?? prevRooms;
            return { ...(prev ?? {}), ...(next ?? {}), rooms: nextRooms };
          } catch {
            return next;
          }
        })();
        await AsyncStorage.setItem('user', JSON.stringify(merged));

        const lang = (next.language ?? null) as Language | null;
        if (lang && (lang === 'id' || lang === 'en')) {
          setLanguageState(lang);
          await AsyncStorage.setItem('language', lang);
        }
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    (async () => {
      const token = await AsyncStorage.getItem('auth_token');
      const userRaw = await AsyncStorage.getItem('user');
      const langRaw = await AsyncStorage.getItem('language');

      if (langRaw === 'id' || langRaw === 'en') {
        setLanguageState(langRaw);
      }

      if (token) {
        setAuthToken(token);
        setAuthTokenState(token);
        try {
          if (userRaw) setUser(JSON.parse(userRaw));
        } catch {}
        await refreshUser();
      }
    })();
  }, []);

  const setLanguage = async (lang: Language) => {
    setLanguageState(lang);
    await AsyncStorage.setItem('language', lang);

    // optimistic update user object
    setUser((prev: any) => (prev ? { ...prev, language: lang } : prev));

    // best-effort sync to backend (api already has Authorization if session exists)
    try {
      await api.put('/settings/language', { language: lang });
    } catch {
      // ignore
    }
  };

  const logout = async () => {
    await AsyncStorage.multiRemove(['auth_token', 'user']);
    setAuthToken(null);
    setAuthTokenState(null);
    setUser(null);
  };

  const value = useMemo(
    () => ({ language, t, setLanguage, authToken, user, setSession, refreshUser, logout }),
    [language, authToken, user]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
