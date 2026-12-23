import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register Service Worker quietly without triggering reload loops on startup
try {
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
      // Check gently every 30 minutes or when reconnecting / manually requested
      window.setInterval(checkUpdate, 30 * 60_000);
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
