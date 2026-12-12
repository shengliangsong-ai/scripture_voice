export const FULLSCREEN_TOGGLE_COOLDOWN_MS = 320;
export const EXIT_REVEAL_CLICK_GUARD_MS = 280;

export type WebKitDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

export type WebKitElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

/**
 * Only invoke browser-level native Element.requestFullscreen on desktop browsers outside
 * standalone PWA / iOS WebKit. On iPhone/iPad Safari and Home Screen standalone PWAs:
 * 1) Standalone apps are already chromeless, and WebKit's native fullscreen controller can
 *    oscillate or hang when combined with fixed viewport overlays and dynamic resize events.
 * 2) Native element fullscreen isolates `bookRootRef` into the Top Layer, hiding sibling UI
 *    like AudioPlayer and study modals outside the fullscreen subtree.
 */
export function shouldUseNativeFullscreen(params: {
  isIos: boolean;
  isStandalone: boolean;
  hasNativeApi: boolean;
}): boolean {
  return !params.isIos && !params.isStandalone && params.hasNativeApi;
}

export function getFullscreenElement(doc: Document | null | undefined): Element | null {
  if (!doc) return null;
  const wkDoc = doc as WebKitDocument;
  return doc.fullscreenElement ?? wkDoc.webkitFullscreenElement ?? null;
}

export function canRequestElementFullscreen(el: HTMLElement | null | undefined): boolean {
  if (!el) return false;
  const wkEl = el as WebKitElement;
  return typeof el.requestFullscreen === 'function' || typeof wkEl.webkitRequestFullscreen === 'function';
}

export async function requestElementFullscreen(el: HTMLElement | null | undefined): Promise<boolean> {
  if (!el) return false;
  const wkEl = el as WebKitElement;
  try {
    if (typeof el.requestFullscreen === 'function') {
      await el.requestFullscreen();
      return true;
    }
    if (typeof wkEl.webkitRequestFullscreen === 'function') {
      await wkEl.webkitRequestFullscreen();
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export async function exitDocumentFullscreen(doc: Document | null | undefined): Promise<void> {
  if (!doc || !getFullscreenElement(doc)) return;
  const wkDoc = doc as WebKitDocument;
  try {
    if (typeof doc.exitFullscreen === 'function') {
      await doc.exitFullscreen();
    } else if (typeof wkDoc.webkitExitFullscreen === 'function') {
      await wkDoc.webkitExitFullscreen();
    }
  } catch {
    // Ignore rejection when browser has already exited fullscreen
  }
}

export function canAttemptFullscreenToggle(params: {
  now: number;
  lastToggleAt: number;
  inFlight: boolean;
  cooldownMs?: number;
}): boolean {
  if (params.inFlight) return false;
  const cooldown = params.cooldownMs ?? FULLSCREEN_TOGGLE_COOLDOWN_MS;
  return params.now - params.lastToggleAt >= cooldown;
}

export function shouldSyncNativeFullscreenExit(params: {
  currentIsFullScreen: boolean;
  enteredNativeFs: boolean;
  hasFullscreenElement: boolean;
  inFlight: boolean;
}): boolean {
  return (
    params.currentIsFullScreen &&
    params.enteredNativeFs &&
    !params.hasFullscreenElement &&
    !params.inFlight
  );
}
