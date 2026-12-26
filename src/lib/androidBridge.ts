/**
 * Native Capacitor bridge for Yaqeen / يقين (`studio.yaqeen.app`).
 * Handles platform detection, Android/iOS notification permissions, channels,
 * Safe Diff/Replace local prayer scheduling, hardware Back button, StatusBar,
 * and native Push token registration with full safe fallbacks on Web/PWA.
 */

import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import {
  LocalNotifications,
  type LocalNotificationSchema,
} from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';
import { StatusBar, Style } from '@capacitor/status-bar';
import type {
  CalculationMethodId,
  CityInfo,
  NotificationSettings,
  PrayerKey,
} from '../types';
import {
  PRAYER_LABELS,
  calculatePrayerTimes,
  getCityLocalParts,
  resolveCityTimezone,
} from '../utils/prayerTimes';

export const ANDROID_CHANNELS = {
  /** Regular reminders (pre-prayer alert, Azkar, Wird, Salawat) */
  REMINDERS: 'yaqeen_reminders_v1',
  /** Spoken audio & Adhan alerts — silent system chime so OS sound never overlaps Adhan/TTS */
  SILENT_SPEECH: 'yaqeen_silent_speech_v1',
  /** Background media playback foreground service channel */
  MEDIA_PLAYBACK: 'yaqeen_media_playback_v1',
} as const;

export const PRAYER_ALARM_ID_MIN = 700000;
export const PRAYER_ALARM_ID_MAX = 700999;
const TEST_NOTIF_ID_ADHAN = 709001;
const TEST_NOTIF_ID_PRE_PRAYER = 709002;

/**
 * Safe upper bound across both Android (500 alarms) and iOS (64 pending local notifications).
 * Keeping Yaqeen prayer alerts <= 48 leaves ample headroom for other system/app alerts.
 */
const MAX_SCHEDULED_PRAYER_ALERTS = 48;

const PRAYER_KEYS: Array<Exclude<PrayerKey, 'sunrise'>> = [
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
];

const LS_SCHEDULE_META_KEY = 'yaqeen_native_schedule_meta_v1';
const LS_NATIVE_PUSH_TOKEN_KEY = 'yaqeen_native_push_token_v1';
const LS_NATIVE_PUSH_STATUS_KEY = 'yaqeen_native_push_status_v1';

export type NativePermissionState = 'granted' | 'denied' | 'prompt' | 'unsupported';
export type ExactAlarmState = 'granted' | 'denied' | 'unknown';

export interface NativeScheduleMeta {
  lastScheduledAt: number;
  count: number;
  exactAlarmStatus: ExactAlarmState;
  fallbackUsed: boolean;
  cityId: string;
  cityName: string;
  methodId: CalculationMethodId;
  dateKey: string;
  lastError?: string;
}

export interface NativeNotificationDiagnostics {
  isNative: boolean;
  isAndroid: boolean;
  isIos: boolean;
  platform: string;
  localPermission: NativePermissionState;
  pushPermission: NativePermissionState;
  exactAlarmStatus: ExactAlarmState;
  remindersChannelReady: boolean;
  adhanChannelReady: boolean;
  channelsCount: number;
  pendingCount: number;
  pendingPrayerCount: number;
  pendingPreview: Array<{ id: number; title?: string; at?: string }>;
  lastScheduledAt: number | null;
  lastScheduledCount: number;
  lastScheduleError: string | null;
  fallbackUsed: boolean;
  pushTokenPresent: boolean;
  pushTokenPreview: string | null;
  pushStatus: string | null;
}

export interface AndroidSpeechTapPayload {
  nid?: string;
  prayer?: string;
  label?: string;
  text?: string;
  voiceId?: NotificationSettings['adhanVoiceId'];
  isFajr?: boolean;
  playAdhan?: boolean;
  phase?: 'adhan' | 'dua';
}

/* -------------------------------------------------------------------------- */
/*  Platform Detection                                                        */
/* -------------------------------------------------------------------------- */

export function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(Capacitor.isNativePlatform());
  } catch {
    return false;
  }
}

export function isAndroidNative(): boolean {
  if (!isCapacitorNative()) return false;
  try {
    return Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export function isIosNative(): boolean {
  if (!isCapacitorNative()) return false;
  try {
    return Capacitor.getPlatform() === 'ios';
  } catch {
    return false;
  }
}

/** Backwards-compatible alias kept for existing callers */
export function isCapacitorNativeAndroid(): boolean {
  return isAndroidNative();
}

function readLocalJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeLocalJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function normalizePerm(raw: string | undefined): NativePermissionState {
  if (raw === 'granted') return 'granted';
  if (raw === 'denied') return 'denied';
  if (raw === 'prompt' || raw === 'prompt-with-rationale') return 'prompt';
  return 'prompt';
}

function isPluginAvailable(name: string): boolean {
  if (!isCapacitorNative()) return false;
  try {
    return Capacitor.isPluginAvailable(name);
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/*  Document classes & StatusBar / NavigationBar styling                      */
/* -------------------------------------------------------------------------- */

export function applyNativePlatformClasses(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const native = isCapacitorNative();
  root.classList.toggle('is-capacitor-native', native);
  root.classList.toggle('is-capacitor-android', isAndroidNative());
  root.classList.toggle('is-capacitor-ios', isIosNative());
}

export async function configureNativeStatusBar(isDark: boolean): Promise<void> {
  applyNativePlatformClasses();
  const barColor = isDark ? '#0B110F' : '#184534';

  // Keep HTML theme-color synced for Android WebView / PWA chrome
  try {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', barColor);
  } catch {
    // ignore
  }

  if (!isCapacitorNative() || !isPluginAvailable('StatusBar')) return;

  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
  } catch {
    // ignore on platforms that don't support setOverlaysWebView
  }
  try {
    await StatusBar.setStyle({ style: Style.Dark });
  } catch {
    // ignore
  }
  if (isAndroidNative()) {
    try {
      await StatusBar.setBackgroundColor({ color: barColor });
    } catch {
      // ignore
    }
  }
  // Optional navigation bar hook if a custom Android bridge or plugin exposes it
  try {
    const win = window as unknown as {
      YaqeenNative?: { setNavigationBarColor?: (color: string, lightIcons: boolean) => void };
    };
    win.YaqeenNative?.setNavigationBarColor?.(isDark ? '#0B110F' : '#184534', false);
  } catch {
    // ignore
  }
}

/* -------------------------------------------------------------------------- */
/*  Channels & Permissions                                                    */
/* -------------------------------------------------------------------------- */

export async function ensureYaqeenAndroidChannels(): Promise<boolean> {
  if (!isAndroidNative() || !isPluginAvailable('LocalNotifications')) return false;
  try {
    // Main reminders channel (pre-prayer alerts, adhkar, salawat, daily reminders)
    await LocalNotifications.createChannel({
      id: ANDROID_CHANNELS.REMINDERS,
      name: 'تذكيرات يقين والمواقيت',
      description: 'تنبيهات اقتراب الصلاة والأذكار والورد اليومي والتذكير بالصلاة على النبي ﷺ',
      importance: 4,
      vibration: true,
      visibility: 1,
    });

    // Dedicated Adhan / spoken alert channel — strictly NO system sound so OS chime never overlaps Adhan audio
    await LocalNotifications.createChannel({
      id: ANDROID_CHANNELS.SILENT_SPEECH,
      name: 'تنبيهات الأذان (صامت النظام)',
      description: 'إشعارات دخول وقت الصلاة وفتح مشغل الأذان بدون نغمة نظام متداخلة',
      importance: 4,
      vibration: true,
      visibility: 1,
    });

    // Low-importance background playback control channel
    await LocalNotifications.createChannel({
      id: ANDROID_CHANNELS.MEDIA_PLAYBACK,
      name: 'مشغل الصوت في الخلفية',
      description: 'التحكم في تشغيل القرآن الكريم والتواشيح والإذاعة في الخلفية',
      importance: 2,
      vibration: false,
      visibility: 1,
    });

    return true;
  } catch {
    return false;
  }
}

export async function checkNativeNotificationPermissions(): Promise<{
  local: NativePermissionState;
  push: NativePermissionState;
}> {
  if (!isCapacitorNative()) {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      const webPerm = Notification.permission;
      const mapped: NativePermissionState =
        webPerm === 'granted' ? 'granted' : webPerm === 'denied' ? 'denied' : 'prompt';
      return { local: mapped, push: mapped };
    }
    return { local: 'unsupported', push: 'unsupported' };
  }

  let local: NativePermissionState = 'unsupported';
  let push: NativePermissionState = 'unsupported';

  if (isPluginAvailable('LocalNotifications')) {
    try {
      const res = await LocalNotifications.checkPermissions();
      local = normalizePerm(res?.display);
    } catch {
      local = 'unsupported';
    }
  }

  if (isPluginAvailable('PushNotifications')) {
    try {
      const res = await PushNotifications.checkPermissions();
      push = normalizePerm(res?.receive);
    } catch {
      push = 'unsupported';
    }
  }

  return { local, push };
}

export async function requestNativeNotificationPermissions(): Promise<{
  local: NativePermissionState;
  push: NativePermissionState;
}> {
  if (!isCapacitorNative()) {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      const res = await Notification.requestPermission().catch(
        () => 'default' as NotificationPermission
      );
      const mapped: NativePermissionState =
        res === 'granted' ? 'granted' : res === 'denied' ? 'denied' : 'prompt';
      return { local: mapped, push: mapped };
    }
    return { local: 'unsupported', push: 'unsupported' };
  }

  let local: NativePermissionState = 'unsupported';
  let push: NativePermissionState = 'unsupported';

  if (isPluginAvailable('LocalNotifications')) {
    try {
      const current = await LocalNotifications.checkPermissions();
      if (current.display === 'granted') {
        local = 'granted';
      } else {
        const res = await LocalNotifications.requestPermissions();
        local = normalizePerm(res?.display);
      }
    } catch {
      local = 'unsupported';
    }
  }

  if (isPluginAvailable('PushNotifications')) {
    try {
      const current = await PushNotifications.checkPermissions();
      if (current.receive === 'granted') {
        push = 'granted';
      } else {
        const res = await PushNotifications.requestPermissions();
        push = normalizePerm(res?.receive);
      }
    } catch {
      push = 'unsupported';
    }
  }

  if (local === 'granted') {
    await ensureYaqeenAndroidChannels();
  }

  if (push === 'granted') {
    void tryRegisterNativePush();
  }

  return { local, push };
}

export async function checkExactAlarmPermission(): Promise<ExactAlarmState> {
  if (!isAndroidNative() || !isPluginAvailable('LocalNotifications')) return 'unknown';
  try {
    const res = await LocalNotifications.checkExactNotificationSetting();
    if (res?.exact_alarm === 'granted') return 'granted';
    if (res?.exact_alarm === 'denied') return 'denied';
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

/* -------------------------------------------------------------------------- */
/*  Android System Settings Helpers                                           */
/* -------------------------------------------------------------------------- */

interface NativeSettingsResult {
  opened: boolean;
  guidance: string;
}

export async function openAndroidAppNotificationSettings(): Promise<NativeSettingsResult> {
  const guidance =
    'افتح إعدادات الهاتف ← التطبيقات ← يقين / Yaqeen ← الإشعارات ← اسمح بالإشعارات وتأكد من تفعيل قناة «تذكيرات يقين والمواقيت» وقناة «تنبيهات الأذان».';
  if (!isAndroidNative()) return { opened: false, guidance };
  try {
    const win = window as unknown as {
      YaqeenNative?: { openNotificationSettings?: () => boolean | Promise<boolean> };
    };
    if (win.YaqeenNative?.openNotificationSettings) {
      const ok = await win.YaqeenNative.openNotificationSettings();
      return { opened: Boolean(ok), guidance };
    }
  } catch {
    // fall back to guidance
  }
  return { opened: false, guidance };
}

export async function openAndroidBatteryOptimizationSettings(): Promise<NativeSettingsResult> {
  const guidance =
    'افتح إعدادات الهاتف ← التطبيقات ← يقين / Yaqeen ← البطارية ← اختر «غير مقيّد / Unrestricted» حتى تصل تنبيهات الصلاة والأذان والشاشة مقفلة.';
  if (!isAndroidNative()) return { opened: false, guidance };
  try {
    const win = window as unknown as {
      YaqeenNative?: { openBatterySettings?: () => boolean | Promise<boolean> };
    };
    if (win.YaqeenNative?.openBatterySettings) {
      const ok = await win.YaqeenNative.openBatterySettings();
      return { opened: Boolean(ok), guidance };
    }
  } catch {
    // fall back to guidance
  }
  return { opened: false, guidance };
}

export async function openAndroidExactAlarmSettings(): Promise<NativeSettingsResult> {
  const guidance =
    'افتح إعدادات الهاتف ← التطبيقات ← يقين / Yaqeen ← المنبّهات والتذكيرات (Alarms & reminders) ← فعّل «السماح بضبط المنبهات الدقيقة».';
  if (!isAndroidNative()) return { opened: false, guidance };

  if (isPluginAvailable('LocalNotifications')) {
    try {
      const res = await LocalNotifications.changeExactNotificationSetting();
      return {
        opened: true,
        guidance:
          res?.exact_alarm === 'granted'
            ? 'المنبهات الدقيقة مفعّلة بنجاح على جهازك.'
            : guidance,
      };
    } catch {
      // fall through
    }
  }

  try {
    const win = window as unknown as {
      YaqeenNative?: { openExactAlarmSettings?: () => boolean | Promise<boolean> };
    };
    if (win.YaqeenNative?.openExactAlarmSettings) {
      const ok = await win.YaqeenNative.openExactAlarmSettings();
      return { opened: Boolean(ok), guidance };
    }
  } catch {
    // fall through
  }
  return { opened: false, guidance };
}

/* -------------------------------------------------------------------------- */
/*  Native Push Notifications Registration (optional FCM/APNs readiness)      */
/* -------------------------------------------------------------------------- */

export async function tryRegisterNativePush(): Promise<{ ok: boolean; error?: string }> {
  if (!isCapacitorNative() || !isPluginAvailable('PushNotifications')) {
    return { ok: false, error: 'push-plugin-unavailable' };
  }
  try {
    const perm = await PushNotifications.checkPermissions();
    if (perm.receive !== 'granted') {
      writeLocalJson(LS_NATIVE_PUSH_STATUS_KEY, `permission:${perm.receive}`);
      return { ok: false, error: `permission:${perm.receive}` };
    }
    await PushNotifications.register();
    writeLocalJson(LS_NATIVE_PUSH_STATUS_KEY, 'register-requested');
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    writeLocalJson(LS_NATIVE_PUSH_STATUS_KEY, `error:${msg.slice(0, 120)}`);
    return { ok: false, error: msg };
  }
}

export function registerNativePushListeners(callbacks?: {
  onToken?: (token: string) => void;
  onError?: (error: string) => void;
  onTap?: (payload: AndroidSpeechTapPayload) => void;
}): () => void {
  if (!isCapacitorNative() || !isPluginAvailable('PushNotifications')) return () => {};

  let disposed = false;
  const handles: Array<{ remove: () => Promise<void> }> = [];

  const attach = (p: Promise<{ remove: () => Promise<void> }>) => {
    void p
      .then((h) => {
        if (disposed) {
          void h.remove().catch(() => undefined);
        } else {
          handles.push(h);
        }
      })
      .catch(() => undefined);
  };

  attach(
    PushNotifications.addListener('registration', (token) => {
      if (token?.value) {
        writeLocalJson(LS_NATIVE_PUSH_TOKEN_KEY, token.value);
        writeLocalJson(LS_NATIVE_PUSH_STATUS_KEY, 'registered');
        callbacks?.onToken?.(token.value);
      }
    })
  );

  attach(
    PushNotifications.addListener('registrationError', (err) => {
      const msg = err?.error || 'registration-error';
      writeLocalJson(LS_NATIVE_PUSH_STATUS_KEY, `error:${String(msg).slice(0, 120)}`);
      callbacks?.onError?.(String(msg));
    })
  );

  attach(
    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      const data = action?.notification?.data as Record<string, unknown> | undefined;
      if (!data) return;
      const isSpeech =
        data.type === 'speech' ||
        Boolean(data.silentSpeech) ||
        Boolean(data.isSpeech) ||
        Boolean(data.playAdhan);
      if (!isSpeech) return;
      callbacks?.onTap?.({
        nid: typeof data.nid === 'string' ? data.nid : undefined,
        prayer: typeof data.prayer === 'string' ? data.prayer : undefined,
        label: typeof data.label === 'string' ? data.label : undefined,
        text: typeof data.text === 'string' ? data.text : undefined,
        voiceId: data.voiceId as NotificationSettings['adhanVoiceId'] | undefined,
        isFajr: Boolean(data.isFajr),
        playAdhan: Boolean(data.playAdhan),
        phase: data.phase === 'dua' ? 'dua' : 'adhan',
      });
    })
  );

  return () => {
    disposed = true;
    for (const h of handles) {
      void h.remove().catch(() => undefined);
    }
  };
}

/* -------------------------------------------------------------------------- */
/*  Hardware Back Button & App Resume Listener (@capacitor/app)               */
/* -------------------------------------------------------------------------- */

export function registerAndroidBackButtonListener(
  onBack: () => boolean
): () => void {
  if (!isAndroidNative() || !isPluginAvailable('App')) return () => {};
  let disposed = false;
  let handle: { remove: () => Promise<void> } | null = null;

  void CapApp.addListener('backButton', ({ canGoBack }) => {
    try {
      const handled = onBack();
      if (handled) return;
      if (canGoBack) {
        window.history.back();
        return;
      }
      void CapApp.exitApp().catch(() => undefined);
    } catch {
      void CapApp.exitApp().catch(() => undefined);
    }
  })
    .then((h) => {
      if (disposed) {
        void h.remove().catch(() => undefined);
      } else {
        handle = h;
      }
    })
    .catch(() => undefined);

  return () => {
    disposed = true;
    if (handle) {
      void handle.remove().catch(() => undefined);
      handle = null;
    }
  };
}

export function registerNativeResumeListener(onResume: () => void): () => void {
  if (!isCapacitorNative() || !isPluginAvailable('App')) return () => {};
  let disposed = false;
  let handle: { remove: () => Promise<void> } | null = null;

  void CapApp.addListener('appStateChange', ({ isActive }) => {
    if (isActive) {
      onResume();
    }
  })
    .then((h) => {
      if (disposed) {
        void h.remove().catch(() => undefined);
      } else {
        handle = h;
      }
    })
    .catch(() => undefined);

  return () => {
    disposed = true;
    if (handle) {
      void handle.remove().catch(() => undefined);
      handle = null;
    }
  };
}

/* -------------------------------------------------------------------------- */
/*  Safe Diff/Replace Local Prayer & Pre-Adhan Scheduler                      */
/* -------------------------------------------------------------------------- */

export function numericNotificationIdFromNid(nid: string): number {
  let hash = 2166136261;
  for (let i = 0; i < nid.length; i += 1) {
    hash ^= nid.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const range = PRAYER_ALARM_ID_MAX - PRAYER_ALARM_ID_MIN;
  return PRAYER_ALARM_ID_MIN + 1 + ((hash >>> 0) % range);
}

/**
 * Schedules on-device prayer & "اقتربت الصلاة" notifications using Safe Diff/Replace:
 * - Builds the full next schedule FIRST (up to 3 days, capped safely at 48 alerts for Android+iOS).
 * - Never cancels existing pending notifications until the new batch schedules successfully.
 * - Falls back automatically without `allowWhileIdle` if Exact Alarms fail or are restricted.
 */
export async function scheduleAndroidPrayerNotifications(
  settings: NotificationSettings,
  city: CityInfo,
  methodId: CalculationMethodId
): Promise<number> {
  if (!isCapacitorNative() || !isPluginAvailable('LocalNotifications')) return 0;

  const nowMs = Date.now();
  const tz = resolveCityTimezone(city);
  const todayParts = getCityLocalParts(new Date(nowMs), tz, city.timezoneOffset);

  const existingMeta = readLocalJson<NativeScheduleMeta>(LS_SCHEDULE_META_KEY);

  try {
    // 1) Read currently pending Yaqeen prayer alarm IDs (DO NOT cancel yet!)
    const pendingRes = await LocalNotifications.getPending().catch(() => ({
      notifications: [] as Array<{ id: number }>,
    }));
    const oldYaqeenIds = (pendingRes?.notifications ?? [])
      .map((n) => n.id)
      .filter((id) => typeof id === 'number' && id >= PRAYER_ALARM_ID_MIN && id <= PRAYER_ALARM_ID_MAX);

    // Master switch off => clear our own prayer alarm IDs cleanly
    if (!settings.masterEnabled) {
      if (oldYaqeenIds.length > 0) {
        await LocalNotifications.cancel({
          notifications: oldYaqeenIds.map((id) => ({ id })),
        });
      }
      writeLocalJson(LS_SCHEDULE_META_KEY, {
        lastScheduledAt: nowMs,
        count: 0,
        exactAlarmStatus: await checkExactAlarmPermission(),
        fallbackUsed: false,
        cityId: city.id,
        cityName: city.name,
        methodId,
        dateKey: todayParts.dateKey,
      } satisfies NativeScheduleMeta);
      return 0;
    }

    // 2) Confirm permission (do not blindly re-prompt on every background effect)
    const permCheck = await LocalNotifications.checkPermissions();
    if (permCheck?.display !== 'granted') {
      writeLocalJson(LS_SCHEDULE_META_KEY, {
        lastScheduledAt: existingMeta?.lastScheduledAt ?? 0,
        count: oldYaqeenIds.length,
        exactAlarmStatus: await checkExactAlarmPermission(),
        fallbackUsed: false,
        cityId: city.id,
        cityName: city.name,
        methodId,
        dateKey: todayParts.dateKey,
        lastError: `إذن الإشعارات المحلية غير ممنوح (${permCheck?.display ?? 'prompt'})`,
      } satisfies NativeScheduleMeta);
      return 0;
    }

    if (isAndroidNative()) {
      await ensureYaqeenAndroidChannels();
    }

    const exactAlarmStatus = await checkExactAlarmPermission();
    const allowWhileIdlePreferred = isAndroidNative() ? exactAlarmStatus !== 'denied' : true;

    const leadMin = Number.isFinite(settings.prayerLeadMinutes)
      ? Math.max(0, Math.min(30, Math.floor(settings.prayerLeadMinutes)))
      : 0;
    const tenMinEnabled = settings.tenMinReminderEnabled !== false;

    const rawCandidates: Array<{
      fireAtMs: number;
      notif: LocalNotificationSchema;
    }> = [];
    const usedIds = new Set<number>();
    const allocateId = (nid: string): number => {
      let id = numericNotificationIdFromNid(nid);
      while (usedIds.has(id)) {
        id = id >= PRAYER_ALARM_ID_MAX ? PRAYER_ALARM_ID_MIN + 1 : id + 1;
      }
      usedIds.add(id);
      return id;
    };

    // 3) Build next 3 days (today + tomorrow + day after) sorted chronologically and capped at 48 alerts
    for (const dayOffset of [0, 1, 2]) {
      const refUtc = new Date(nowMs + dayOffset * 86_400_000);
      const localParts = getCityLocalParts(refUtc, tz, city.timezoneOffset);
      const baseLocalDate = new Date(localParts.year, localParts.month - 1, localParts.day, 12, 0, 0, 0);
      const times = calculatePrayerTimes(
        baseLocalDate,
        city.lat,
        city.lng,
        methodId,
        localParts.offsetHours
      );

      for (const key of PRAYER_KEYS) {
        if (!settings.prayersEnabled?.[key]) continue;
        const pDate = times[key];
        const exactUtcMs =
          Date.UTC(
            pDate.getFullYear(),
            pDate.getMonth(),
            pDate.getDate(),
            pDate.getHours(),
            pDate.getMinutes(),
            0
          ) -
          localParts.offsetHours * 3_600_000;

        const prayerName = PRAYER_LABELS[key];
        const voiceId: NotificationSettings['adhanVoiceId'] =
          key === 'fajr' && settings.adhanUseSpecialFajr ? 'fajr-alafasy' : settings.adhanVoiceId;

        // Pre-Adhan 10-minute alert ("اقتربت الصلاة — متبقي ١٠ دقائق")
        if (tenMinEnabled && leadMin !== 10) {
          const preUtcMs = exactUtcMs - 10 * 60_000;
          if (preUtcMs > nowMs + 15_000) {
            const nid = `local-pre10-${localParts.dateKey}-${key}`;
            rawCandidates.push({
              fireAtMs: preUtcMs,
              notif: {
                id: allocateId(nid),
                title: `اقتربت صلاة ${prayerName}`,
                body: `متبقٍ ١٠ دقائق على أذان ${prayerName} في ${city.name}. استعد للصلاة والوضوء.`,
                channelId: ANDROID_CHANNELS.REMINDERS,
                smallIcon: 'ic_stat_yaqeen',
                iconColor: '#184534',
                schedule: { at: new Date(preUtcMs), allowWhileIdle: allowWhileIdlePreferred },
                extra: {
                  nid,
                  tag: `yaqeen-pre10-${localParts.dateKey}-${key}`,
                  kind: 'prayer-reminder',
                  prayer: key,
                  url: `/?nid=${encodeURIComponent(nid)}`,
                },
              },
            });
          }
        }

        // Custom user lead-time alert (e.g., 5 / 10 / 15 min)
        if (leadMin > 0) {
          const leadUtcMs = exactUtcMs - leadMin * 60_000;
          if (leadUtcMs > nowMs + 15_000) {
            const nid = `local-lead${leadMin}-${localParts.dateKey}-${key}`;
            rawCandidates.push({
              fireAtMs: leadUtcMs,
              notif: {
                id: allocateId(nid),
                title: `اقتربت صلاة ${prayerName}`,
                body: `متبقٍ ${leadMin} دقيقة على أذان ${prayerName} في ${city.name}.`,
                channelId: ANDROID_CHANNELS.REMINDERS,
                smallIcon: 'ic_stat_yaqeen',
                iconColor: '#184534',
                schedule: { at: new Date(leadUtcMs), allowWhileIdle: allowWhileIdlePreferred },
                extra: {
                  nid,
                  tag: `yaqeen-lead-${localParts.dateKey}-${key}`,
                  kind: 'prayer-reminder',
                  prayer: key,
                  url: `/?nid=${encodeURIComponent(nid)}`,
                },
              },
            });
          }
        }

        // Exact Adhan alert ("الصلاة الآن") on SILENT_SPEECH channel
        if (exactUtcMs > nowMs + 15_000) {
          const nid = `local-adhan-${localParts.dateKey}-${key}`;
          rawCandidates.push({
            fireAtMs: exactUtcMs,
            notif: {
              id: allocateId(nid),
              title: `الصلاة الآن · ${prayerName}`,
              body: `حان الآن موعد أذان ${prayerName} في ${city.name} — اضغط لفتح مشغل الأذان والدعاء.`,
              channelId: ANDROID_CHANNELS.SILENT_SPEECH,
              smallIcon: 'ic_stat_yaqeen',
              iconColor: '#184534',
              schedule: { at: new Date(exactUtcMs), allowWhileIdle: allowWhileIdlePreferred },
              extra: {
                nid,
                tag: `yaqeen-adhan-${localParts.dateKey}-${key}`,
                kind: 'adhan',
                type: 'speech',
                silentSpeech: true,
                isSpeech: true,
                prayer: key,
                label: `أذان ${prayerName}`,
                isFajr: key === 'fajr',
                voiceId,
                playAdhan: settings.adhanAutoPlay,
                phase: 'adhan',
                url: `/?speak=1&nid=${encodeURIComponent(nid)}`,
              },
            },
          });
        }
      }
    }

    // Keep nearest upcoming notifications safely capped
    rawCandidates.sort((a, b) => a.fireAtMs - b.fireAtMs);
    const selected = rawCandidates.slice(0, MAX_SCHEDULED_PRAYER_ALERTS).map((item) => item.notif);

    if (selected.length === 0) {
      return 0;
    }

    // 4) Schedule NEW batch first (with safe fallback if allowWhileIdle fails on restricted ROMs)
    let fallbackUsed = exactAlarmStatus === 'denied';
    try {
      await LocalNotifications.schedule({ notifications: selected });
    } catch {
      fallbackUsed = true;
      const relaxed = selected.map((n) => ({
        ...n,
        schedule: n.schedule?.at ? { at: n.schedule.at, allowWhileIdle: false } : n.schedule,
      }));
      await LocalNotifications.schedule({ notifications: relaxed });
    }

    // 5) Safe Diff/Replace: ONLY cancel obsolete IDs AFTER the new schedule succeeded!
    const nextIdSet = new Set(selected.map((n) => n.id));
    const obsoleteIds = oldYaqeenIds.filter((id) => !nextIdSet.has(id));
    if (obsoleteIds.length > 0) {
      await LocalNotifications.cancel({
        notifications: obsoleteIds.map((id) => ({ id })),
      }).catch(() => undefined);
    }

    writeLocalJson(LS_SCHEDULE_META_KEY, {
      lastScheduledAt: nowMs,
      count: selected.length,
      exactAlarmStatus,
      fallbackUsed,
      cityId: city.id,
      cityName: city.name,
      methodId,
      dateKey: todayParts.dateKey,
    } satisfies NativeScheduleMeta);

    return selected.length;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    writeLocalJson(LS_SCHEDULE_META_KEY, {
      lastScheduledAt: existingMeta?.lastScheduledAt ?? 0,
      count: existingMeta?.count ?? 0,
      exactAlarmStatus: await checkExactAlarmPermission(),
      fallbackUsed: true,
      cityId: city.id,
      cityName: city.name,
      methodId,
      dateKey: todayParts.dateKey,
      lastError: msg.slice(0, 180),
    } satisfies NativeScheduleMeta);
    return 0;
  }
}

/* -------------------------------------------------------------------------- */
/*  Diagnostic Test Notifications & Status Snapshot                           */
/* -------------------------------------------------------------------------- */

export async function sendNativeDiagnosticNotification(
  kind: 'adhan' | 'pre-prayer',
  voiceId: NotificationSettings['adhanVoiceId'],
  cityName: string,
  prayerLabel = 'الظهر',
  leadMinutes = 10
): Promise<{ ok: boolean; error?: string }> {
  if (!isCapacitorNative() || !isPluginAvailable('LocalNotifications')) {
    return { ok: false, error: 'إضافة الإشعارات المحلية غير متاحة خارج تطبيق الهاتف.' };
  }
  try {
    const perms = await LocalNotifications.checkPermissions();
    if (perms.display !== 'granted') {
      const req = await LocalNotifications.requestPermissions();
      if (req.display !== 'granted') {
        return { ok: false, error: 'تم رفض إذن الإشعارات من إعدادات الجهاز.' };
      }
    }
    if (isAndroidNative()) {
      await ensureYaqeenAndroidChannels();
    }

    const fireAt = new Date(Date.now() + 2000);
    const isAdhan = kind === 'adhan';
    const isFajr = voiceId === 'fajr-alafasy';
    const nid = `diag-${kind}-${Date.now()}`;

    await LocalNotifications.schedule({
      notifications: [
        {
          id: isAdhan ? TEST_NOTIF_ID_ADHAN : TEST_NOTIF_ID_PRE_PRAYER,
          title: isAdhan
            ? isFajr
              ? 'اختبار إشعار أذان الفجر'
              : 'اختبار إشعار الأذان الآن'
            : `اقتربت صلاة ${prayerLabel} (اختبار)`,
          body: isAdhan
            ? 'اضغط لفتح مشغل الأذان والدعاء بالمؤذن الذي اخترته.'
            : `متبقٍ ${leadMinutes} دقائق على أذان ${prayerLabel} في ${cityName} — اختبار تنبيه قبل الصلاة.`,
          channelId: isAdhan ? ANDROID_CHANNELS.SILENT_SPEECH : ANDROID_CHANNELS.REMINDERS,
          smallIcon: 'ic_stat_yaqeen',
          iconColor: '#184534',
          schedule: { at: fireAt, allowWhileIdle: true },
          extra: isAdhan
            ? {
                nid,
                tag: `yaqeen-diag-adhan-${nid}`,
                kind: 'adhan',
                type: 'speech',
                silentSpeech: true,
                isSpeech: true,
                label: isFajr ? 'أذان الفجر المبارك' : 'تجربة الأذان والدعاء',
                isFajr,
                voiceId,
                playAdhan: true,
                phase: 'adhan',
                url: `/?speak=1&nid=${encodeURIComponent(nid)}`,
              }
            : {
                nid,
                tag: `yaqeen-diag-pre-${nid}`,
                kind: 'prayer-reminder',
                url: `/?nid=${encodeURIComponent(nid)}`,
              },
        },
      ],
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function getNativeNotificationDiagnostics(): Promise<NativeNotificationDiagnostics> {
  const native = isCapacitorNative();
  const android = isAndroidNative();
  const ios = isIosNative();
  const platform = (() => {
    try {
      return Capacitor.getPlatform();
    } catch {
      return 'web';
    }
  })();

  const perms = await checkNativeNotificationPermissions();
  const exactAlarmStatus = await checkExactAlarmPermission();
  const meta = readLocalJson<NativeScheduleMeta>(LS_SCHEDULE_META_KEY);
  const token = readLocalJson<string>(LS_NATIVE_PUSH_TOKEN_KEY);
  const pushStatus = readLocalJson<string>(LS_NATIVE_PUSH_STATUS_KEY);

  let remindersChannelReady = !android;
  let adhanChannelReady = !android;
  let channelsCount = 0;

  if (android && isPluginAvailable('LocalNotifications')) {
    try {
      const chRes = await LocalNotifications.listChannels();
      const channels = chRes?.channels ?? [];
      channelsCount = channels.length;
      remindersChannelReady = channels.some((c) => c.id === ANDROID_CHANNELS.REMINDERS);
      adhanChannelReady = channels.some((c) => c.id === ANDROID_CHANNELS.SILENT_SPEECH);
    } catch {
      remindersChannelReady = false;
      adhanChannelReady = false;
    }
  }

  let pendingList: Array<{ id: number; title?: string; at?: string }> = [];
  let pendingPrayerCount = 0;
  if (native && isPluginAvailable('LocalNotifications')) {
    try {
      const pending = await LocalNotifications.getPending();
      const items = pending?.notifications ?? [];
      pendingList = items
        .slice(0, 8)
        .map((n) => ({
          id: n.id,
          title: n.title,
          at: n.schedule?.at ? String(n.schedule.at) : undefined,
        }));
      pendingPrayerCount = items.filter(
        (n) => typeof n.id === 'number' && n.id >= PRAYER_ALARM_ID_MIN && n.id <= PRAYER_ALARM_ID_MAX
      ).length;
    } catch {
      // ignore
    }
  }

  return {
    isNative: native,
    isAndroid: android,
    isIos: ios,
    platform,
    localPermission: perms.local,
    pushPermission: perms.push,
    exactAlarmStatus,
    remindersChannelReady,
    adhanChannelReady,
    channelsCount,
    pendingCount: pendingPrayerCount || meta?.count || 0,
    pendingPrayerCount,
    pendingPreview: pendingList,
    lastScheduledAt: meta?.lastScheduledAt ?? null,
    lastScheduledCount: meta?.count ?? 0,
    lastScheduleError: meta?.lastError ?? null,
    fallbackUsed: Boolean(meta?.fallbackUsed),
    pushTokenPresent: Boolean(token),
    pushTokenPreview: token ? `${token.slice(0, 10)}…${token.slice(-6)}` : null,
    pushStatus,
  };
}

/* -------------------------------------------------------------------------- */
/*  Local Notification Tap Listener                                           */
/* -------------------------------------------------------------------------- */

export function registerAndroidNotificationTapListener(
  onSpeechTap: (payload: AndroidSpeechTapPayload) => void
): () => void {
  if (!isCapacitorNative() || !isPluginAvailable('LocalNotifications')) return () => {};

  let disposed = false;
  let handle: { remove: () => Promise<void> } | null = null;

  void LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
    const extra = event?.notification?.extra as Record<string, unknown> | undefined;
    if (!extra || typeof extra !== 'object') return;
    const isSpeech =
      extra.type === 'speech' ||
      Boolean(extra.silentSpeech) ||
      Boolean(extra.isSpeech) ||
      Boolean(extra.playAdhan);
    if (!isSpeech) return;

    onSpeechTap({
      nid: typeof extra.nid === 'string' ? extra.nid : undefined,
      prayer: typeof extra.prayer === 'string' ? extra.prayer : undefined,
      label: typeof extra.label === 'string' ? extra.label : undefined,
      text: typeof extra.text === 'string' ? extra.text : undefined,
      voiceId: extra.voiceId as NotificationSettings['adhanVoiceId'] | undefined,
      isFajr: Boolean(extra.isFajr),
      playAdhan: Boolean(extra.playAdhan),
      phase: extra.phase === 'dua' ? 'dua' : 'adhan',
    });
  })
    .then((listener) => {
      if (disposed) {
        void listener.remove().catch(() => undefined);
      } else {
        handle = listener;
      }
    })
    .catch(() => undefined);

  return () => {
    disposed = true;
    if (handle) {
      void handle.remove().catch(() => undefined);
      handle = null;
    }
  };
}
