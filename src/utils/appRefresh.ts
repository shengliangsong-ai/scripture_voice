export async function reloadLatestAppVersion(): Promise<void> {
  let controllerReloaded = false;
  const hadController =
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    Boolean(navigator.serviceWorker.controller);

  const onControllerChange = () => {
    if (hadController) {
      controllerReloaded = true;
    }
  };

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

  if (typeof navigator === 'undefined' || navigator.onLine !== false) {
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
