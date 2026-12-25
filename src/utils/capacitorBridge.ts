/**
 * Runtime-safe bridge for Capacitor Android native APIs.
 * Has zero hard imports from `@capacitor/*` so web/Cloud Run builds stay clean
 * even before Capacitor packages are installed locally for APK/AAB packaging.
 */

export const ANDROID_CHANNELS = {
  /** Regular reminders (Azkar, Wird, Salawat text-only, etc.) with default system tone */
  REMINDERS: 'yaqeen_reminders_v1',
  /** Spoken audio & Adhan alerts — silent system channel so OS chime never overlaps speech */
  SILENT_SPEECH: 'yaqeen_silent_speech_v1',
  /** Background playback foreground notification (Tawasheeh, Quran, Radio) */
  MEDIA_PLAYBACK: 'yaqeen_media_playback_v1',
} as const;

interface CapacitorWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    getPlatform?: () => string;
    Plugins?: {
      LocalNotifications?: {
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
        schedule?: (opts: {
          notifications: Array<{
            id: number;
            title: string;
            body: string;
            channelId?: string;
            schedule?: { at: Date; allowWhileIdle?: boolean };
            extra?: Record<string, unknown>;
          }>;
        }) => Promise<void>;
      };
    };
  };
}

export function isCapacitorNativeAndroid(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as CapacitorWindow).Capacitor;
  return Boolean(cap?.isNativePlatform?.() && cap?.getPlatform?.() === 'android');
}

/**
 * Ensures Android 8+ notification channels exist with the silent speech channel
 * strictly muted (`sound: ''`) so the OS default chime never overlaps Adhan/TTS.
 */
export async function ensureYaqeenAndroidChannels(): Promise<boolean> {
  if (!isCapacitorNativeAndroid()) return false;
  const localNotifications = (window as CapacitorWindow).Capacitor?.Plugins?.LocalNotifications;
  if (!localNotifications?.createChannel) return false;

  try {
    await localNotifications.createChannel({
      id: ANDROID_CHANNELS.REMINDERS,
      name: 'تذكيرات يقين اليومية',
      description: 'تنبيهات الأذكار والورد اليومي والتذكير بالصلاة على النبي ﷺ',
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
