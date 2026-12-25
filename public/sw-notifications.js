/* Custom Service Worker push & notification handler for Yaqeen PWA */
const SW_CACHE_VERSION = 'yaqeen-v3';
const LEGACY_CACHES_TO_DELETE = ['yaqeen-images-cache', 'yaqeen-images-cache-v2'];

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('message', (event) => {
  if (event?.data?.type === 'YAQEEN_SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((key) => {
              if (LEGACY_CACHES_TO_DELETE.includes(key)) return true;
              if (key.startsWith('workbox-precache-')) return true;
              if (
                (key.startsWith('yaqeen-precache-') ||
                  /^yaqeen-v\d+-precache-/.test(key)) &&
                !key.includes(SW_CACHE_VERSION)
              ) {
                return true;
              }
              return false;
            })
            .map((key) => caches.delete(key))
        );
      } catch {
        // ignore cache cleanup failures
      }
      if (self.clients && typeof self.clients.claim === 'function') {
        await self.clients.claim();
      }
    })()
  );
});

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    if (event.data) {
      payload = event.data.json();
    }
  } catch {
    try {
      payload = {
        title: 'تذكير من يقين / Yaqeen',
        body: event.data ? event.data.text() : 'اذكر الله الآن.',
      };
    } catch {
      payload = { title: 'تذكير من يقين / Yaqeen', body: 'اذكر الله الآن.' };
    }
  }

  const makeUniqueId = () => {
    try {
      if (self.crypto && typeof self.crypto.randomUUID === 'function') {
        return self.crypto.randomUUID();
      }
    } catch {
      // fallback below
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  };

  const title = typeof payload.title === 'string' && payload.title ? payload.title : 'يقين / Yaqeen';
  const body = typeof payload.body === 'string' && payload.body ? payload.body : '';
  const isAdhan = Boolean(payload.playAdhan);
  const isSpeech = isAdhan || payload.type === 'speech' || Boolean(payload.silentSpeech);
  // Suppress default OS notification chime for Adhan/TTS alerts so it never overlaps spoken audio
  const silent = isSpeech ? true : Boolean(payload.silent);

  // Unique notification ID (nid) and unique tag per notification to prevent duplicate replay/stacking
  const nid =
    typeof payload.nid === 'string' && payload.nid.trim()
      ? payload.nid.trim().slice(0, 80)
      : makeUniqueId();
  const baseTag =
    typeof payload.tag === 'string' && payload.tag.trim()
      ? payload.tag.trim().slice(0, 64)
      : `yaqeen-${isSpeech ? 'speech' : 'notif'}`;
  const uniqueTag = baseTag.includes(nid) ? baseTag : `${baseTag}-${nid.slice(0, 12)}`;

  const appendParams = (baseUrl, extra) => {
    try {
      const u = new URL(baseUrl, self.location.origin);
      for (const [k, v] of Object.entries(extra)) {
        if (v !== undefined && v !== null && v !== '' && !u.searchParams.has(k)) {
          u.searchParams.set(k, String(v));
        }
      }
      return `${u.pathname}${u.search}${u.hash}`;
    } catch {
      let result = baseUrl;
      for (const [k, v] of Object.entries(extra)) {
        if (v !== undefined && v !== null && v !== '' && !result.includes(`${k}=`)) {
          result += `${result.includes('?') ? '&' : '?'}${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`;
        }
      }
      return result;
    }
  };

  const rawDataUrl = typeof payload.url === 'string' && payload.url.startsWith('/') ? payload.url : '/';
  const dataUrl = appendParams(rawDataUrl, {
    nid,
    ...(isSpeech ? { speak: '1' } : {}),
  });

  const options = {
    body,
    dir: 'rtl',
    lang: 'ar',
    icon: '/pwa-192x192.png?v=2',
    badge: '/pwa-192x192.png?v=2',
    tag: uniqueTag,
    renotify: false,
    silent,
    requireInteraction: isAdhan || isSpeech || Boolean(payload.requireInteraction),
    vibrate: Array.isArray(payload.vibrate)
      ? payload.vibrate
      : isAdhan
      ? [450, 200, 450, 200, 600, 200, 450]
      : [180, 90, 180],
    timestamp: Date.now(),
    data: {
      nid,
      tag: uniqueTag,
      url: dataUrl,
      type: isSpeech ? 'speech' : typeof payload.type === 'string' ? payload.type : 'reminder',
      silentSpeech: isSpeech,
      playAdhan: isAdhan,
      label: typeof payload.label === 'string' ? payload.label : isAdhan ? 'أذان الصلاة' : title,
      prayer: typeof payload.prayer === 'string' ? payload.prayer : undefined,
      isFajr: Boolean(payload.isFajr),
      voiceId: typeof payload.voiceId === 'string' ? payload.voiceId : undefined,
      text: typeof payload.text === 'string' ? payload.text : isSpeech ? body : undefined,
      kind: typeof payload.kind === 'string' ? payload.kind : 'general',
    },
  };

  if (typeof payload.image === 'string' && payload.image.startsWith('/')) {
    options.image = payload.image;
  }

  if (Array.isArray(payload.actions) && payload.actions.length > 0) {
    options.actions = payload.actions;
  } else if (isAdhan) {
    options.actions = [
      { action: 'play', title: 'فيديو الأذان' },
      { action: 'dua', title: 'دعاء بعد الأذان' },
    ];
  }

  const showSafe = async () => {
    try {
      await self.registration.showNotification(title, options);
    } catch {
      const minimalOptions = {
        body,
        dir: 'rtl',
        lang: 'ar',
        icon: '/pwa-192x192.png?v=2',
        badge: '/pwa-192x192.png?v=2',
        tag: options.tag,
        silent: options.silent,
        data: options.data,
      };
      await self.registration.showNotification(title, minimalOptions);
    }
  };

  event.waitUntil(showSafe());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const isSpeech = Boolean(data.playAdhan) || data.type === 'speech' || Boolean(data.silentSpeech);
  const nid =
    typeof data.nid === 'string' && data.nid
      ? data.nid
      : event.notification.tag || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const rawUrl = typeof data.url === 'string' && data.url.startsWith('/') ? data.url : '/';
  const phase = event.action === 'dua' ? 'dua' : 'adhan';

  let targetUrl = rawUrl;
  try {
    const u = new URL(rawUrl, self.location.origin);
    u.searchParams.set('nid', nid);
    if (isSpeech && !u.searchParams.has('speak')) u.searchParams.set('speak', '1');
    if (event.action === 'dua' && !u.searchParams.has('phase')) u.searchParams.set('phase', 'dua');
    targetUrl = `${u.pathname}${u.search}${u.hash}`;
  } catch {
    const sep = targetUrl.includes('?') ? '&' : '?';
    if (!targetUrl.includes('nid=')) targetUrl = `${targetUrl}${sep}nid=${encodeURIComponent(nid)}`;
    if (isSpeech && !targetUrl.includes('speak=')) targetUrl += '&speak=1';
    if (event.action === 'dua' && !targetUrl.includes('phase=')) targetUrl += '&phase=dua';
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          if (typeof client.postMessage === 'function') {
            if (isSpeech) {
              client.postMessage({
                type: 'PLAY_SPEECH',
                data: {
                  ...data,
                  nid,
                  url: targetUrl,
                  phase,
                },
              });
            } else {
              client.postMessage({
                type: 'YAQEEN_NOTIF_CLICK',
                nid,
                kind: data.kind || 'general',
              });
            }
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});

self.addEventListener('pushsubscriptionchange', (event) => {
  const decodeBase64Url = (base64String) => {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = self.atob(base64);
    const output = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; i += 1) {
      output[i] = rawData.charCodeAt(i);
    }
    return output;
  };

  event.waitUntil(
    (async () => {
      try {
        let appServerKey = null;
        try {
          const keyRes = await fetch('/api/push/public-key', { cache: 'no-store' });
          if (keyRes.ok) {
            const keyData = await keyRes.json();
            if (keyData && typeof keyData.publicKey === 'string' && keyData.publicKey) {
              appServerKey = decodeBase64Url(keyData.publicKey);
            }
          }
        } catch {
          // fall back to old key if offline
        }
        if (!appServerKey && event.oldSubscription && event.oldSubscription.options) {
          appServerKey = event.oldSubscription.options.applicationServerKey || null;
        }
        if (!appServerKey || !self.registration || !self.registration.pushManager) return;

        const nextSub = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: appServerKey,
        });
        const oldEndpoint =
          event.oldSubscription && typeof event.oldSubscription.endpoint === 'string'
            ? event.oldSubscription.endpoint
            : undefined;

        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subscription: nextSub.toJSON(),
            previousEndpoint: oldEndpoint,
            preservePrefs: true,
          }),
        });
      } catch {
        // ignore renewal errors; foreground sync will retry on next open
      }
    })()
  );
});
