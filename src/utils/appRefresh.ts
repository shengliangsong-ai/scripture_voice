import { getDataVersion } from '../services/bibleDataService';
import { clearContentCaches } from '../services/offlineDataService';

const DATA_VERSION_STORAGE_KEY = 'scripture_voice_data_version_v1';
const RUNTIME_DATA_CACHE_NAMES = ['scripture-data-cache', 'scripture-books-cache'];

export async function cleanupStaleDataCaches(): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  const currentVersion = getDataVersion();

  try {
    const prevVersion = localStorage.getItem(DATA_VERSION_STORAGE_KEY);
    if (prevVersion === currentVersion) return;

    if (typeof caches !== 'undefined') {
      const versionToken = `v=${encodeURIComponent(currentVersion)}`;
      await Promise.all(
        RUNTIME_DATA_CACHE_NAMES.map(async (cacheName) => {
          const exists = await caches.has(cacheName);
          if (!exists) return;
          const cache = await caches.open(cacheName);
          const requests = await cache.keys();
          await Promise.all(
            requests.map((req) => {
              const url = req.url;
              if (url.includes('.json') && !url.includes(versionToken)) {
                return cache.delete(req);
              }
              return Promise.resolve(false);
            })
          );
        })
      );
    }

    localStorage.setItem(DATA_VERSION_STORAGE_KEY, currentVersion);
  } catch {
    // Ignore storage or cache cleanup failures
  }
}

export async function reloadLatestAppVersion(): Promise<void> {
  let controllerReloaded = false;
  const isOnline = typeof navigator === 'undefined' || navigator.onLine !== false;
  const hadController =
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    Boolean(navigator.serviceWorker.controller);

  const onControllerChange = () => {
    if (hadController) {
      controllerReloaded = true;
    }
  };

  if (isOnline) {
    clearContentCaches();
    if (typeof caches !== 'undefined') {
      await Promise.all(
        RUNTIME_DATA_CACHE_NAMES.map(async (cacheName) => {
          try {
            const exists = await caches.has(cacheName);
            if (!exists) return;
            const cache = await caches.open(cacheName);
            const requests = await cache.keys();
            await Promise.all(
              requests.map((req) =>
                req.url.includes('.json') ? cache.delete(req) : Promise.resolve(false)
              )
            );
          } catch {
            // Ignore cache deletion errors
          }
        })
      );
    }

    try {
      await Promise.race([
        fetch('/sw.js', { cache: 'reload' }),
        new Promise<void>((resolve) => window.setTimeout(resolve, 1500)),
      ]);
    } catch {
      // Ignore network/cache-bust errors for sw.js
    }
  }

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange, { once: true });
    try {
      const registrations = await Promise.race([
        navigator.serviceWorker.getRegistrations(),
        new Promise<readonly ServiceWorkerRegistration[]>((resolve) =>
          window.setTimeout(() => resolve([]), 1500)
        ),
      ]);

      await Promise.all(
        registrations.map(async (reg) => {
          try {
            await Promise.race([
              reg.update(),
              new Promise<void>((resolve) => window.setTimeout(resolve, 1800)),
            ]);
            if (reg.waiting) {
              reg.waiting.postMessage({ type: 'SKIP_WAITING' });
            } else if (reg.installing) {
              const installing = reg.installing;
              await new Promise<void>((resolve) => {
                const timer = window.setTimeout(resolve, 1200);
                installing.addEventListener('statechange', () => {
                  if (installing.state === 'installed' && reg.waiting) {
                    reg.waiting.postMessage({ type: 'SKIP_WAITING' });
                    window.clearTimeout(timer);
                    resolve();
                  } else if (installing.state === 'redundant' || installing.state === 'activated') {
                    window.clearTimeout(timer);
                    resolve();
                  }
                });
              });
            }
          } catch {
            // Ignore registration update errors (e.g., offline)
          }
        })
      );
    } finally {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    }
  }

  if (isOnline) {
    try {
      const targetUrl = window.location.href.split('#')[0];
      await Promise.race([
        fetch(targetUrl, { cache: 'reload' }),
        new Promise<void>((resolve) => window.setTimeout(resolve, 1500)),
      ]);
    } catch {
      // Ignore network/cache-bust errors when offline
    }
  }

  if (!controllerReloaded) {
    window.location.reload();
  }
}
