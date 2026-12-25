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
    backgroundColor: '#14533C',
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_yaqeen',
      iconColor: '#14533C',
      sound: 'default',
    },
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: '#14533C',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
  },
};

export default config;
