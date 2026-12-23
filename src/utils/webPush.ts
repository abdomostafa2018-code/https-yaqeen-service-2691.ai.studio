import type { CalculationMethodId, CityInfo, NotificationSettings } from '../types';

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function buildPushPrefsPayload(
  settings: NotificationSettings,
  city: CityInfo,
  methodId: CalculationMethodId
) {
  return {
    masterEnabled: settings.masterEnabled,
    soundEnabled: settings.soundEnabled,
    lat: city.lat,
    lng: city.lng,
    timezoneOffset: city.timezoneOffset,
    methodId,
    prayersEnabled: settings.prayersEnabled,
    prayerLeadMinutes: settings.prayerLeadMinutes,
    tenMinReminderEnabled: settings.tenMinReminderEnabled !== false,
    adhanVoiceId: settings.adhanVoiceId,
    adhanUseSpecialFajr: settings.adhanUseSpecialFajr,
    salawatEnabled: settings.salawatEnabled,
    salawatIntervalMinutes: settings.salawatIntervalMinutes,
    salawatStartHour: settings.salawatStartHour,
    salawatEndHour: settings.salawatEndHour,
    istighfarEnabled: settings.istighfarEnabled,
    istighfarIntervalMinutes: settings.istighfarIntervalMinutes,
    nafahatEnabled: settings.nafahatEnabled,
    nafahatIntervalHours: settings.nafahatIntervalHours,
    morningAdhkarEnabled: settings.morningAdhkarEnabled,
    morningAdhkarTime: settings.morningAdhkarTime,
    eveningAdhkarEnabled: settings.eveningAdhkarEnabled,
    eveningAdhkarTime: settings.eveningAdhkarTime,
    wirdEnabled: settings.wirdReminderEnabled,
    wirdTime: settings.wirdReminderTime,
    qiyamEnabled: settings.qiyamEnabled,
    qiyamTime: settings.qiyamTime,
    sadaqahEnabled: settings.sadaqahEnabled,
    sadaqahTime: settings.sadaqahTime,
    fridayEnabled: settings.fridayEnabled,
  };
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (!isWebPushSupported()) return null;
  try {
    const reg = await navigator.serviceWorker.ready;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function syncPushSubscription(
  settings: NotificationSettings,
  city: CityInfo,
  methodId: CalculationMethodId,
  forceCreate = false
): Promise<{ ok: boolean; subscription: PushSubscription | null; reason?: string }> {
  if (!isWebPushSupported()) {
    return { ok: false, subscription: null, reason: 'unsupported' };
  }
  if (Notification.permission !== 'granted') {
    return { ok: false, subscription: null, reason: 'permission' };
  }
  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub && forceCreate) {
      const keyRes = await fetch('/api/push/public-key');
      if (!keyRes.ok) {
        return { ok: false, subscription: null, reason: 'server' };
      }
      const keyData = (await keyRes.json()) as { publicKey?: string };
      if (!keyData.publicKey) {
        return { ok: false, subscription: null, reason: 'server' };
      }
      const applicationServerKey = urlBase64ToUint8Array(keyData.publicKey);
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey as unknown as BufferSource,
      });
    }
    if (!sub) {
      return { ok: false, subscription: null, reason: 'not-subscribed' };
    }

    const res = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        prefs: buildPushPrefsPayload(settings, city, methodId),
      }),
    });
    if (!res.ok) {
      return { ok: false, subscription: sub, reason: 'server' };
    }
    return { ok: true, subscription: sub };
  } catch {
    return { ok: false, subscription: null, reason: 'error' };
  }
}

export async function sendServerPushTest(
  kind: 'general' | 'salawat' | 'istighfar' | 'nafaha' | 'adhan',
  voiceId: string,
  soundEnabled: boolean
): Promise<boolean> {
  try {
    const sub = await getActivePushSubscription();
    if (!sub) return false;
    const res = await fetch('/api/push/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        kind,
        voiceId,
        soundEnabled,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
