/**
 * Capacitor configuration for Yaqeen / يقين Android app.
 * Uses the existing Vite production output directory (`dist`).
 *
 * After running `npm install @capacitor/core @capacitor/cli @capacitor/android`
 * locally on your machine, you may optionally add:
 *   import type { CapacitorConfig } from '@capacitor/cli';
 * and type `const config: CapacitorConfig = { ... }`.
 */
const config = {
  appId: 'studio.yaqeen.app',
  appName: 'يقين / Yaqeen',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
    cleartext: false,
    allowNavigation: [
      'yaqeen-service-2691.ai.studio',
      '*.archive.org',
      'archive.org',
      '*.mp3quran.net',
      'everyayah.com',
      'cdn.aladhan.com',
    ],
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#184534',
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_yaqeen',
      iconColor: '#184534',
      sound: 'default',
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#184534',
      overlaysWebView: false,
    },
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: '#184534',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
  },
};

export default config;
