/**
 * Runtime-safe bridge for Capacitor Android native APIs.
 * Has zero hard imports from `@capacitor/*` so web/Cloud Run builds stay clean
 * even before Capacitor packages are installed locally for APK/AAB packaging.
 */

import type { CalculationMethodId, CityInfo, NotificationSettings, PrayerKey } from '../types';
import {
  PRAYER_LABELS,
  calculatePrayerTimes,
  getCityLocalParts,
  resolveCityTimezone,
} from './prayerTimes';

export const ANDROID_CHANNELS = {
  /** Regular reminders (Azkar, Wird, Salawat text-only, pre-prayer 10-min alert) */
  REMINDERS: 'yaqeen_reminders_v1',
  /** Spoken audio & Adhan alerts — silent system channel so OS chime never overlaps speech */
  SILENT_SPEECH: 'yaqeen_silent_speech_v1',
  /** Background playback foreground notification (Tawasheeh, Quran, Radio) */
  MEDIA_PLAYBACK: 'yaqeen_media_playback_v1',
} as const;

const PRAYER_ALARM_ID_MIN = 700000;
const PRAYER_ALARM_ID_MAX = 700999;

const PRAYER_KEYS: Array<Exclude<PrayerKey, 'sunrise'>> = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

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

interface ScheduledLocalNotification {
  id: number;
  title: string;
  body: string;
  channelId?: string;
  smallIcon?: string;
  iconColor?: string;
  schedule?: { at: Date; allowWhileIdle?: boolean };
  extra?: Record<string, unknown>;
}

interface PendingNotificationRef {
  id: number;
}

interface CapacitorLocalNotificationsPlugin {
  checkPermissions?: () => Promise<{ display?: string }>;
  requestPermissions?: () => Promise<{ display?: string }>;
  createChannel?: (opts: {
    id: string;
    name: string;
    description?: string;
    importance?: number;
    sound?: string;
    vibration?: boolean;
    visibility?: number;
  }) => Promise<void>;
  getPending?: () => Promise<{ notifications?: PendingNotificationRef[] }>;
  cancel?: (opts: { notifications: PendingNotificationRef[] }) => Promise<void>;
  schedule?: (opts: { notifications: ScheduledLocalNotification[] }) => Promise<void>;
  addListener?: (
    eventName: 'localNotificationActionPerformed',
    listenerFunc: (event: { notification?: { extra?: Record<string, unknown> } }) => void
  ) => Promise<{ remove: () => Promise<void> }> | { remove: () => Promise<void> };
}

interface CapacitorWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    getPlatform?: () => string;
    Plugins?: {
      LocalNotifications?: CapacitorLocalNotificationsPlugin;
    };
  };
}

function getLocalNotificationsPlugin(): CapacitorLocalNotificationsPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as CapacitorWindow).Capacitor;
  if (!cap?.isNativePlatform?.() || cap?.getPlatform?.() !== 'android') return null;
  return cap.Plugins?.LocalNotifications ?? null;
}

export function isCapacitorNativeAndroid(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as CapacitorWindow).Capacitor;
  return Boolean(cap?.isNativePlatform?.() && cap?.getPlatform?.() === 'android');
}

/**
 * Ensures Android 8+ notification channels exist on all Android OEMs with the silent speech
 * channel strictly muted (`sound: ''`) so the OS default chime never overlaps Adhan/TTS.
 */
export async function ensureYaqeenAndroidChannels(): Promise<boolean> {
  const localNotifications = getLocalNotificationsPlugin();
  if (!localNotifications?.createChannel) return false;

  try {
    await localNotifications.createChannel({
      id: ANDROID_CHANNELS.REMINDERS,
      name: 'تذكيرات يقين والمواقيت',
      description: 'تنبيهات اقتراب الصلاة والأذكار والورد اليومي والتذكير بالصلاة على النبي ﷺ',
      importance: 4,
      vibration: true,
      visibility: 1,
    });
    await localNotifications.createChannel({
      id: ANDROID_CHANNELS.SILENT_SPEECH,
      name: 'الأذان والنطق الصوتي (صامت النظام)',
      description: 'قناة صامتة من نغمة النظام حتى لا تتداخل مع صوت الأذان أو النطق',
      importance: 4,
      sound: '',
      vibration: false,
      visibility: 1,
    });
    await localNotifications.createChannel({
      id: ANDROID_CHANNELS.MEDIA_PLAYBACK,
      name: 'مشغل الصوت في الخلفية',
      description: 'إشعار التحكم في تشغيل القرآن والتواشيح والإذاعة في الخلفية',
      importance: 2,
      sound: '',
      vibration: false,
      visibility: 1,
    });
    return true;
  } catch {
    return false;
  }
}

export function numericNotificationIdFromNid(nid: string): number {
  let hash = 2166136261;
  for (let i = 0; i < nid.length; i += 1) {
    hash ^= nid.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 2147483647 || 1;
}

/**
 * Schedules exact on-device Android prayer notifications (`allowWhileIdle: true`) for
 * today's remaining prayers and tomorrow across ALL Android phones, eliminating network/cron delay.
 * Returns the number of scheduled alerts (0 on web or if permission/plugin is unavailable).
 */
export async function scheduleAndroidPrayerNotifications(
  settings: NotificationSettings,
  city: CityInfo,
  methodId: CalculationMethodId
): Promise<number> {
  const localNotifications = getLocalNotificationsPlugin();
  if (!localNotifications?.schedule) return 0;

  try {
    // Always clear previous Yaqeen prayer alarm IDs first so settings changes never duplicate
    const idsToCancel: PendingNotificationRef[] = [];
    if (localNotifications.getPending) {
      const pending = await localNotifications.getPending();
      for (const n of pending?.notifications ?? []) {
        if (typeof n.id === 'number' && n.id >= PRAYER_ALARM_ID_MIN && n.id <= PRAYER_ALARM_ID_MAX) {
          idsToCancel.push({ id: n.id });
        }
      }
    }
    if (idsToCancel.length > 0 && localNotifications.cancel) {
      await localNotifications.cancel({ notifications: idsToCancel });
    }

    if (!settings.masterEnabled) return 0;

    let displayPerm = 'granted';
    if (localNotifications.checkPermissions) {
      const status = await localNotifications.checkPermissions();
      displayPerm = status?.display ?? 'prompt';
    }
    if (displayPerm !== 'granted' && localNotifications.requestPermissions) {
      const requested = await localNotifications.requestPermissions();
      displayPerm = requested?.display ?? 'denied';
    }
    if (displayPerm !== 'granted') return 0;

    await ensureYaqeenAndroidChannels();

    const nowMs = Date.now();
    const tz = resolveCityTimezone(city);
    const leadMin = Number.isFinite(settings.prayerLeadMinutes)
      ? Math.max(0, Math.min(30, Math.floor(settings.prayerLeadMinutes)))
      : 0;
    const tenMinEnabled = settings.tenMinReminderEnabled !== false;
    const notifications: ScheduledLocalNotification[] = [];

    let seqId = PRAYER_ALARM_ID_MIN + 1;
    const nextId = (): number => {
      const current = seqId;
      seqId = seqId >= PRAYER_ALARM_ID_MAX ? PRAYER_ALARM_ID_MIN + 1 : seqId + 1;
      return current;
    };

    for (const dayOffset of [0, 1]) {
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
        // Convert city-local hours/minutes (returned by calculatePrayerTimes) to exact UTC epoch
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

        // 1) "اقتربت الصلاة — متبقي ١٠ دقائق" pre-Adhan reminder
        if (tenMinEnabled && leadMin !== 10) {
          const preUtcMs = exactUtcMs - 10 * 60_000;
          if (preUtcMs > nowMs + 15_000) {
            const nid = `local-pre10-${localParts.dateKey}-${key}`;
            notifications.push({
              id: nextId(),
              title: `اقتربت صلاة ${prayerName}`,
              body: `متبقٍ ١٠ دقائق على أذان ${prayerName} في ${city.name}. استعد للصلاة والوضوء.`,
              channelId: ANDROID_CHANNELS.REMINDERS,
              smallIcon: 'ic_stat_yaqeen',
              iconColor: '#184534',
              schedule: { at: new Date(preUtcMs), allowWhileIdle: true },
              extra: {
                nid,
                tag: `yaqeen-pre10-${localParts.dateKey}-${key}`,
                kind: 'prayer-reminder',
                prayer: key,
                url: `/?nid=${encodeURIComponent(nid)}`,
              },
            });
          }
        }

        // 2) Custom lead-time reminder if user configured e.g. 5 or 15 min
        if (leadMin > 0) {
          const leadUtcMs = exactUtcMs - leadMin * 60_000;
          if (leadUtcMs > nowMs + 15_000) {
            const nid = `local-lead${leadMin}-${localParts.dateKey}-${key}`;
            notifications.push({
              id: nextId(),
              title: `اقتربت صلاة ${prayerName}`,
              body: `متبقٍ ${leadMin} دقيقة على أذان ${prayerName} في ${city.name}.`,
              channelId: ANDROID_CHANNELS.REMINDERS,
              smallIcon: 'ic_stat_yaqeen',
              iconColor: '#184534',
              schedule: { at: new Date(leadUtcMs), allowWhileIdle: true },
              extra: {
                nid,
                tag: `yaqeen-lead-${localParts.dateKey}-${key}`,
                kind: 'prayer-reminder',
                prayer: key,
                url: `/?nid=${encodeURIComponent(nid)}`,
              },
            });
          }
        }

        // 3) Exact "الصلاة الآن" Adhan notification on the SILENT_SPEECH channel
        if (exactUtcMs > nowMs + 15_000) {
          const nid = `local-adhan-${localParts.dateKey}-${key}`;
          notifications.push({
            id: nextId(),
            title: `الصلاة الآن · ${prayerName}`,
            body: `حان الآن موعد أذان ${prayerName} في ${city.name}. حيّ على الصلاة، حيّ على الفلاح.`,
            channelId: ANDROID_CHANNELS.SILENT_SPEECH,
            smallIcon: 'ic_stat_yaqeen',
            iconColor: '#184534',
            schedule: { at: new Date(exactUtcMs), allowWhileIdle: true },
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
          });
        }
      }
    }

    if (notifications.length === 0) return 0;
    await localNotifications.schedule({ notifications });
    return notifications.length;
  } catch {
    return 0;
  }
}

/**
 * Listens for taps on Capacitor local notifications and forwards spoken/Adhan payloads
 * so the app opens straight into Adhan playback with strict `nid` deduplication.
 */
export function registerAndroidNotificationTapListener(
  onSpeechTap: (payload: AndroidSpeechTapPayload) => void
): () => void {
  const localNotifications = getLocalNotificationsPlugin();
  if (!localNotifications?.addListener) return () => {};

  let disposed = false;
  let handle: { remove: () => Promise<void> } | null = null;

  const maybePromise = localNotifications.addListener('localNotificationActionPerformed', (event) => {
    const extra = event?.notification?.extra;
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
  });

  if (maybePromise && typeof (maybePromise as Promise<{ remove: () => Promise<void> }>).then === 'function') {
    void (maybePromise as Promise<{ remove: () => Promise<void> }>)
      .then((listener) => {
        if (disposed) {
          void listener.remove().catch(() => undefined);
        } else {
          handle = listener;
        }
      })
      .catch(() => undefined);
  } else if (maybePromise && 'remove' in maybePromise) {
    handle = maybePromise as { remove: () => Promise<void> };
  }

  return () => {
    disposed = true;
    if (handle) {
      void handle.remove().catch(() => undefined);
      handle = null;
    }
  };
}
