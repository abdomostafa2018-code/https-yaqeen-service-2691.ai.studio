import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register Service Worker with instant automatic updates so users always get the latest version on the same link
try {
  const hadController = Boolean(navigator.serviceWorker?.controller);
  let refreshing = false;

  if (navigator.serviceWorker) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      try {
        sessionStorage.setItem('yaqeen_just_updated', '1');
      } catch {
        // ignore
      }
      window.location.reload();
    });
  }

  registerSW({
    immediate: true,
    onOfflineReady() {
      try {
        window.dispatchEvent(new CustomEvent('yaqeen-offline-ready'));
      } catch {
        // ignore
      }
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      const checkUpdate = () => {
        if (navigator.onLine) {
          registration.update().catch(() => undefined);
        }
      };
      // Check immediately on boot, periodically, on tab refocus, and when reconnecting
      checkUpdate();
      window.setInterval(checkUpdate, 60_000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkUpdate();
      });
      window.addEventListener('online', checkUpdate);
      window.addEventListener('yaqeen-check-update', checkUpdate);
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

createRoot(document.getElementById('root')!).render(<App />);
