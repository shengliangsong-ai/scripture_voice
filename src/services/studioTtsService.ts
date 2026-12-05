export const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';

const MAX_BLOB_CACHE = 80;
const wavBlobUrlCache = new Map<string, string>();
const inFlightTtsRequests = new Map<string, Promise<string>>();
let sharedAudioEl: HTMLAudioElement | null = null;

export function getSharedStudioAudioElement(): HTMLAudioElement {
  if (!sharedAudioEl) {
    sharedAudioEl = new Audio();
    sharedAudioEl.setAttribute('playsinline', '');
    sharedAudioEl.setAttribute('webkit-playsinline', '');
    sharedAudioEl.preload = 'auto';
  }
  return sharedAudioEl;
}

export function unlockAudioElementSync(
  audioEl: HTMLAudioElement,
  preserveCurrentSrc = false
): void {
  audioEl.setAttribute('playsinline', '');
  audioEl.setAttribute('webkit-playsinline', '');
  audioEl.muted = false;
  audioEl.volume = 1;

  try {
    if (!preserveCurrentSrc || !audioEl.src || audioEl.src === window.location.href) {
      audioEl.onended = null;
      audioEl.onerror = null;
      audioEl.ontimeupdate = null;
      audioEl.src = SILENT_WAV_DATA_URI;
      audioEl.load();
    }
    const playPromise = audioEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      void playPromise.catch(() => undefined);
    }
  } catch {
    // Ignore autoplay probe errors outside gesture
  }
}

export async function fetchStudioTtsWavUrl(
  text: string,
  voiceName: string,
  lang: string,
  signal?: AbortSignal
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('Empty TTS text');
  }

  const cacheKey = `${voiceName}|${lang}|${trimmed}`;
  const cached = wavBlobUrlCache.get(cacheKey);
  if (cached) {
    // Refresh LRU order
    wavBlobUrlCache.delete(cacheKey);
    wavBlobUrlCache.set(cacheKey, cached);
    return cached;
  }

  const existingPromise = inFlightTtsRequests.get(cacheKey);
  if (existingPromise) {
    return existingPromise;
  }

  const requestPromise = (async () => {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: trimmed,
        voiceName,
        lang,
      }),
      signal,
    });

    if (!res.ok) {
      throw new Error(`TTS request failed with status ${res.status}`);
    }

    const blob = await res.blob();
    if (!blob || blob.size < 44) {
      throw new Error('TTS returned empty audio payload');
    }

    const blobUrl = URL.createObjectURL(blob);
    wavBlobUrlCache.set(cacheKey, blobUrl);

    if (wavBlobUrlCache.size > MAX_BLOB_CACHE) {
      const oldestKey = wavBlobUrlCache.keys().next().value;
      if (oldestKey) {
        wavBlobUrlCache.delete(oldestKey);
      }
    }

    return blobUrl;
  })().finally(() => {
    inFlightTtsRequests.delete(cacheKey);
  });

  inFlightTtsRequests.set(cacheKey, requestPromise);
  return requestPromise;
}
