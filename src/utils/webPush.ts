import type { CalculationMethodId, CityInfo, NotificationSettings } from '../types';
import { resolveCityTimezone } from './prayerTimes';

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
    timezone: resolveCityTimezone(city),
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

export type SwDiagnosticStatus = 'ready' | 'missing' | 'unsupported';

export async function waitForActiveServiceWorker(
  timeoutMs = 5000
): Promise<{ reg: ServiceWorkerRegistration | null; status: SwDiagnosticStatus; error?: string }> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return {
      reg: null,
      status: 'unsupported',
      error: 'المتصفح الحالي لا يدعم Service Worker أو يعمل في نافذة غير مدعومة.',
    };
  }
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (existing) {
      if (existing.waiting) {
        try {
          existing.waiting.postMessage({ type: 'YAQEEN_SKIP_WAITING' });
        } catch {
          // ignore
        }
      }
      if (existing.active) {
        return { reg: existing, status: 'ready' };
      }
    }
    const timeout = new Promise<null>((resolve) => window.setTimeout(() => resolve(null), timeoutMs));
    const readyReg = await Promise.race([
      navigator.serviceWorker.ready.catch(() => null),
      timeout,
    ]);
    if (readyReg && readyReg.active) {
      return { reg: readyReg, status: 'ready' };
    }
    const afterWait = await navigator.serviceWorker.getRegistration();
    if (afterWait && afterWait.active) {
      return { reg: afterWait, status: 'ready' };
    }
    return {
      reg: null,
      status: 'missing',
      error:
        'عامل الخلفية (Service Worker) غير نشط بعد. حدّث الصفحة أو افتح الموقع مباشرة عبر HTTPS (خارج المعاينة).',
    };
  } catch (err) {
    return {
      reg: null,
      status: 'missing',
      error: err instanceof Error ? err.message : 'تعذّر التحقق من Service Worker.',
    };
  }
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (!isWebPushSupported()) return null;
  try {
    const { reg } = await waitForActiveServiceWorker(3500);
    if (!reg) return null;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

function uint8ArraysEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export async function syncPushSubscription(
  settings: NotificationSettings,
  city: CityInfo,
  methodId: CalculationMethodId,
  forceCreate = false
): Promise<{
  ok: boolean;
  subscription: PushSubscription | null;
  reason?: string;
  errorMessage?: string;
}> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      ok: false,
      subscription: null,
      reason: 'unsupported',
      errorMessage: 'المتصفح الحالي لا يدعم إشعارات المتصفح.',
    };
  }
  if (!window.isSecureContext) {
    return {
      ok: false,
      subscription: null,
      reason: 'insecure',
      errorMessage: 'إشعارات الخلفية تتطلب فتح الموقع عبر اتصال آمن (HTTPS).',
    };
  }
  if (!isWebPushSupported()) {
    return {
      ok: false,
      subscription: null,
      reason: 'unsupported',
      errorMessage:
        'المتصفح لا يدعم إشعارات الخلفية (على آيفون يجب إضافة الموقع إلى الشاشة الرئيسية أولاً، iOS 16.4 فأحدث).',
    };
  }
  if (Notification.permission === 'denied') {
    return {
      ok: false,
      subscription: null,
      reason: 'denied',
      errorMessage:
        'إذن الإشعارات مرفوض من إعدادات المتصفح. افتح إعدادات الموقع (أيقونة القفل بجانب الرابط) واسمح بالإشعارات ثم أعد المحاولة.',
    };
  }
  if (Notification.permission !== 'granted') {
    return {
      ok: false,
      subscription: null,
      reason: 'permission',
      errorMessage: 'لم يتم منح إذن الإشعارات بعد. اضغط «سماح / Allow» عند ظهور رسالة المتصفح.',
    };
  }

  try {
    const swCheck = await waitForActiveServiceWorker(6000);
    if (!swCheck.reg) {
      return {
        ok: false,
        subscription: null,
        reason: 'sw-missing',
        errorMessage: swCheck.error || 'Service Worker غير نشط حالياً. أعد تحميل الصفحة ثم جرّب مرة أخرى.',
      };
    }
    const reg = swCheck.reg;
    // Trigger background update check safely without blocking subscription
    if (navigator.onLine) {
      void reg.update().catch(() => undefined);
    }

    let sub = await reg.pushManager.getSubscription();
    let expectedKeyBytes: Uint8Array | null = null;
    let resubscribedForVapid = false;

    // Always verify against current server VAPID public key (even on background sync)
    // so key rotation triggers automatic re-subscription without silent push failures.
    try {
      const keyRes = await fetch('/api/push/public-key', { cache: 'no-store' });
      if (!keyRes.ok) {
        if (forceCreate || !sub) {
          let serverErr = 'خدمة إشعارات الخلفية غير مفعّلة على الخادم حالياً.';
          try {
            const data = (await keyRes.json()) as { error?: string };
            if (data?.error) serverErr = data.error;
          } catch {
            // ignore
          }
          return {
            ok: false,
            subscription: null,
            reason: keyRes.status === 503 ? 'vapid-disabled' : 'server',
            errorMessage: serverErr,
          };
        }
      } else {
        const keyData = (await keyRes.json()) as { publicKey?: string };
        if (keyData.publicKey) {
          expectedKeyBytes = urlBase64ToUint8Array(keyData.publicKey);
        } else if (forceCreate || !sub) {
          return {
            ok: false,
            subscription: null,
            reason: 'vapid-disabled',
            errorMessage: 'مفتاح إشعارات الخلفية (VAPID) غير متوفر من الخادم.',
          };
        }
      }
    } catch {
      if (forceCreate || !sub) {
        return {
          ok: false,
          subscription: null,
          reason: 'server',
          errorMessage: 'تعذّر الاتصال بالخادم للتحقق من مفتاح الإشعارات.',
        };
      }
    }

    // If an existing subscription was created with an old/different VAPID key, unsubscribe and re-subscribe
    if (sub && expectedKeyBytes) {
      const existingKey = sub.options?.applicationServerKey;
      if (existingKey && !uint8ArraysEqual(new Uint8Array(existingKey), expectedKeyBytes)) {
        try {
          await sub.unsubscribe();
        } catch {
          // ignore
        }
        sub = null;
        resubscribedForVapid = true;
      }
    }

    if (!sub && (forceCreate || resubscribedForVapid) && expectedKeyBytes) {
      try {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: expectedKeyBytes as unknown as BufferSource,
        });
      } catch (subErr) {
        // Recover once if browser reports existing incompatible subscription
        const errName = subErr instanceof Error ? subErr.name : '';
        if (errName === 'InvalidStateError') {
          const stale = await reg.pushManager.getSubscription();
          if (stale) {
            await stale.unsubscribe().catch(() => undefined);
          }
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: expectedKeyBytes as unknown as BufferSource,
          });
        } else {
          const msg =
            errName === 'NotAllowedError'
              ? 'تم رفض اشتراك الإشعارات من المتصفح. تأكد من السماح بالإشعارات في إعدادات الموقع.'
              : errName === 'AbortError'
              ? 'تعذّر الاتصال بخدمة إشعارات المتصفح (Push Service). تأكد من اتصال الإنترنت وعدم تفعيل حجب الإعلانات أو وضع التصفح الخفي.'
              : `تعذّر تسجيل الاشتراك في المتصفح: ${subErr instanceof Error ? subErr.message : String(subErr)}`;
          return {
            ok: false,
            subscription: null,
            reason: errName || 'subscribe-failed',
            errorMessage: msg,
          };
        }
      }
    }

    if (!sub) {
      return {
        ok: false,
        subscription: null,
        reason: 'not-subscribed',
        errorMessage: 'لم يتم إنشاء اشتراك إشعارات الخلفية بعد. اضغط زر التفعيل للمحاولة.',
      };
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
      let serverErr = 'تعذّر حفظ اشتراك الإشعارات على الخادم.';
      try {
        const data = (await res.json()) as { error?: string };
        if (data?.error) serverErr = data.error;
      } catch {
        // ignore
      }
      return { ok: false, subscription: sub, reason: 'server', errorMessage: serverErr };
    }
    return { ok: true, subscription: sub };
  } catch (err) {
    return {
      ok: false,
      subscription: null,
      reason: 'error',
      errorMessage:
        err instanceof Error
          ? `خطأ أثناء تفعيل إشعارات الخلفية: ${err.message}`
          : 'حدث خطأ غير متوقع أثناء تفعيل إشعارات الخلفية.',
    };
  }
}

export async function sendServerPushTest(
  kind: 'general' | 'salawat' | 'istighfar' | 'nafaha' | 'adhan',
  voiceId: string,
  soundEnabled: boolean
): Promise<{ ok: boolean; errorMessage?: string }> {
  try {
    const sub = await getActivePushSubscription();
    if (!sub) {
      return {
        ok: false,
        errorMessage: 'لا يوجد اشتراك فعّال لإشعارات الخلفية حالياً — أعد الضغط على «تفعيل إشعارات شريط الموبايل».',
      };
    }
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
    if (!res.ok) {
      let errMsg = 'تعذّر إرسال إشعار الخلفية من الخادم.';
      try {
        const data = (await res.json()) as { error?: string };
        if (data?.error) errMsg = data.error;
      } catch {
        // ignore
      }
      return { ok: false, errorMessage: errMsg };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      errorMessage:
        err instanceof Error
          ? `تعذّر الوصول للخادم: ${err.message}`
          : 'تعذّر الوصول للخادم لإرسال إشعار التجربة.',
    };
  }
}

export interface ServerPushDiagnosticStatus {
  ok: boolean;
  vapidReady: boolean;
  storeMode: 'firestore' | 'file' | 'unknown';
  firestoreConnected: boolean;
  firestoreError?: string;
  registered: boolean;
  lastUpdatedAt?: string;
}

export async function fetchServerPushStatus(): Promise<ServerPushDiagnosticStatus> {
  try {
    const sub = await getActivePushSubscription();
    const res = await fetch('/api/push/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({
        endpoint: sub?.endpoint,
      }),
    });
    if (!res.ok) {
      return {
        ok: false,
        vapidReady: false,
        storeMode: 'unknown',
        firestoreConnected: false,
        registered: false,
        firestoreError: `تعذّر قراءة حالة الخادم (HTTP ${res.status})`,
      };
    }
    const data = (await res.json()) as Partial<ServerPushDiagnosticStatus>;
    return {
      ok: Boolean(data.ok),
      vapidReady: Boolean(data.vapidReady),
      storeMode: data.storeMode === 'firestore' ? 'firestore' : data.storeMode === 'file' ? 'file' : 'unknown',
      firestoreConnected: Boolean(data.firestoreConnected),
      firestoreError: data.firestoreError,
      registered: Boolean(data.registered),
      lastUpdatedAt: data.lastUpdatedAt,
    };
  } catch (err) {
    return {
      ok: false,
      vapidReady: false,
      storeMode: 'unknown',
      firestoreConnected: false,
      registered: false,
      firestoreError: err instanceof Error ? err.message : 'تعذّر الاتصال بالخادم',
    };
  }
}
