import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register Service Worker with automatic update checks on reopen and an in-app update event
try {
  let applySWUpdate: ((reloadPage?: boolean) => Promise<void>) | null = null;
  const dispatchUpdateAvailable = () => {
    try {
      window.dispatchEvent(
        new CustomEvent('yaqeen-update-available', {
          detail: { apply: applySWUpdate },
        })
      );
    } catch {
      // ignore
    }
  };
  (window as unknown as { __yaqeenApplyUpdate?: () => Promise<void> }).__yaqeenApplyUpdate =
    async () => {
      try {
        if (applySWUpdate) {
          await applySWUpdate(true);
          return;
        }
      } catch {
        // fallback below
      }
      try {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((k) => k === 'yaqeen-images-cache' || k.startsWith('workbox-precache-'))
            .map((k) => caches.delete(k))
        );
      } catch {
        // ignore
      }
      try {
        if ('serviceWorker' in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map((r) => r.update()));
        }
      } catch {
        // ignore
      }
      window.location.reload();
    };

  applySWUpdate = registerSW({
    immediate: true,
    onOfflineReady() {
      try {
        window.dispatchEvent(new CustomEvent('yaqeen-offline-ready'));
      } catch {
        // ignore
      }
    },
    onNeedRefresh() {
      dispatchUpdateAvailable();
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      const checkUpdate = () => {
        if (navigator.onLine) {
          registration.update().catch(() => undefined);
        }
      };
      // Check right away on reopen, when tab becomes visible again, online, or every 30 min
      checkUpdate();
      window.setInterval(checkUpdate, 30 * 60_000);
      window.addEventListener('online', checkUpdate);
      window.addEventListener('yaqeen-check-update', checkUpdate);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          checkUpdate();
        }
      });
    },
  });
} catch {
  // Ignore registration failures in restricted preview frames
}

// Catch Google Maps demo-key auth/quota failures and notify App UI cleanly
const dispatchGmpQuotaExceeded = () => {
  try {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  } catch {
    // ignore
  }
};

(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  dispatchGmpQuotaExceeded();
};

const origConsoleError = console.error.bind(console);
console.error = (...args: unknown[]) => {
  const joined = args.map((a) => (typeof a === 'string' ? a : String(a ?? ''))).join(' ');
  if (/OverQuotaMapError|QuotaExceededError|ApiTargetBlockedMapError|BillingNotEnabledMapError/i.test(joined)) {
    dispatchGmpQuotaExceeded();
  }
  origConsoleError(...args);
};

// Apply iPhone-only compatibility classes without affecting Android layout or dimensions
try {
  const ua = navigator.userAgent || '';
  if (/iPhone/i.test(ua)) {
    const root = document.documentElement;
    root.classList.add('is-iphone');
    const isStandalone =
      (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      window.matchMedia('(display-mode: standalone)').matches;
    if (isStandalone) {
      root.classList.add('is-iphone-standalone');
    }
  }
} catch {
  // ignore
}

createRoot(document.getElementById('root')!).render(<App />);
