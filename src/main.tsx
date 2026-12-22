import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

// Auto-update service worker: checks GitHub Pages for new builds on load, reconnect,
// tab focus, and periodically, then silently reloads once the new version activates.
if ('serviceWorker' in navigator) {
  let reloading = false;
  const hadController = Boolean(navigator.serviceWorker.controller);

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloading) {
      reloading = true;
      window.location.reload();
    }
  });
}

registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;

    const checkUpdate = () => {
      registration.update().catch(() => {});
    };

    // Check immediately when back online or when Smartboard wakes / returns to app
    window.addEventListener('online', checkUpdate);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkUpdate();
      }
    });

    // Periodic background check every 15 minutes while app stays open
    window.setInterval(checkUpdate, 15 * 60 * 1000);
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
