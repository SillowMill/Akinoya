import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import App from './App.tsx';
import { VipAccessProvider } from './context/VipAccessContext';
import { AuthProvider } from './context/AuthContext';
import { AuthModal } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';
import { applyPerformanceTier } from './utils/performance';

// Flag older / low-power devices so CSS can drop heavy blurs, glows & shadows
applyPerformanceTier();

// Signal to index.html boot watchdog that the JS entry module executed cleanly
if (typeof window !== 'undefined') {
  (window as any).__AKINOYA_BOOTED__ = true;

  // Strip one-time cache-bust param `_r` after an automatic stale-chunk reload
  try {
    const currentUrl = new URL(window.location.href);
    if (currentUrl.searchParams.has('_r')) {
      currentUrl.searchParams.delete('_r');
      window.history.replaceState(window.history.state, '', currentUrl.pathname + currentUrl.search + currentUrl.hash);
    }
  } catch {}

  // Recover automatically if a lazy route chunk was invalidated mid-session by a new deployment
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    try {
      const key = 'akinoya_preload_reload_at';
      const last = Number(sessionStorage.getItem(key) || '0');
      if (Date.now() - last > 15000) {
        sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  });
}

// Safari / WebKit Cache Invalidator & BFCache Sync (offloaded so startup renders immediately)
const CURRENT_BUILD_VERSION = '1.0.4-20261228';

const runCacheInvalidator = () => {
  try {
    const storedVersion = localStorage.getItem('akinoya_app_build_version');
    if (storedVersion && storedVersion !== CURRENT_BUILD_VERSION) {
      localStorage.setItem('akinoya_app_build_version', CURRENT_BUILD_VERSION);
      if ('caches' in window) {
        caches.keys().then((names) => {
          names.forEach((name) => caches.delete(name));
        });
      }
    } else if (!storedVersion) {
      localStorage.setItem('akinoya_app_build_version', CURRENT_BUILD_VERSION);
    }
  } catch {}
};

if (typeof window !== 'undefined') {
  let lastVersionCheck = 0;
  const checkLiveBuildVersion = () => {
    const now = Date.now();
    if (now - lastVersionCheck < 30000) return;
    lastVersionCheck = now;
    fetch('/index.html', { cache: 'no-store' })
      .then((res) => (res.ok ? res.text() : ''))
      .then((html) => {
        const match = html.match(/name="build-version"\s+content="([^"]+)"/i);
        if (match && match[1] && match[1] !== CURRENT_BUILD_VERSION) {
          window.location.reload();
        }
      })
      .catch(() => {});
  };

  // Refresh stale iOS Safari BFCache tabs automatically when a newer deploy is live
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      checkLiveBuildVersion();
    }
  });
}

if (typeof window !== 'undefined') {
  if ('requestIdleCallback' in window) {
    (window as any).requestIdleCallback(runCacheInvalidator, { timeout: 2500 });
  } else {
    setTimeout(runCacheInvalidator, 150);
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <VipAccessProvider>
      <AuthProvider>
        <App />
        <AuthModal />
        <Analytics />
      </AuthProvider>
    </VipAccessProvider>
  </ErrorBoundary>
);
