/* Custom Service Worker push & notification handler for Yaqeen PWA */
const SW_CACHE_VERSION = 'yaqeen-v3';
const LEGACY_CACHES_TO_DELETE = ['yaqeen-images-cache', 'yaqeen-images-cache-v2'];

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter(
              (key) =>
                LEGACY_CACHES_TO_DELETE.includes(key) ||
                (key.startsWith('yaqeen-precache-') && !key.includes(SW_CACHE_VERSION))
            )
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

  const title = typeof payload.title === 'string' && payload.title ? payload.title : 'يقين / Yaqeen';
  const body = typeof payload.body === 'string' && payload.body ? payload.body : '';
  const isAdhan = Boolean(payload.playAdhan);
  const silent = Boolean(payload.silent);

  const options = {
    body,
    dir: 'rtl',
    lang: 'ar',
    icon: '/pwa-192x192.png?v=2',
    badge: '/pwa-192x192.png?v=2',
    tag: typeof payload.tag === 'string' && payload.tag ? payload.tag : `yaqeen-${Date.now()}`,
    renotify: true,
    silent,
    requireInteraction: isAdhan || Boolean(payload.requireInteraction),
    vibrate: Array.isArray(payload.vibrate)
      ? payload.vibrate
      : isAdhan
      ? [450, 200, 450, 200, 600, 200, 450]
      : [180, 90, 180],
    timestamp: Date.now(),
    data: {
      url: typeof payload.url === 'string' && payload.url.startsWith('/') ? payload.url : '/',
      playAdhan: isAdhan,
      label: typeof payload.label === 'string' ? payload.label : 'أذان الصلاة',
      isFajr: Boolean(payload.isFajr),
      voiceId: typeof payload.voiceId === 'string' ? payload.voiceId : undefined,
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

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const rawUrl = typeof data.url === 'string' && data.url.startsWith('/') ? data.url : '/';
  const sep = rawUrl.includes('?') ? '&' : '?';
  const targetUrl =
    event.action === 'dua' && !rawUrl.includes('phase=')
      ? `${rawUrl}${sep}phase=dua`
      : rawUrl;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          if (typeof client.postMessage === 'function') {
            if (data.playAdhan) {
              client.postMessage({
                type: 'YAQEEN_PLAY_ADHAN',
                label: data.label || 'أذان الصلاة',
                isFajr: Boolean(data.isFajr),
                voiceId: data.voiceId || undefined,
                phase: event.action === 'dua' ? 'dua' : 'adhan',
              });
            } else {
              client.postMessage({
                type: 'YAQEEN_NOTIF_CLICK',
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
