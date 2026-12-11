import { useEffect, useState } from 'react';

export const OS_VOICE_STORAGE_KEY = 'scripture_voice_os_voice_v2';
export const OS_AUTO_VOICE_ID = 'os:auto';

export function isAutoOsVoice(voiceId?: string): boolean {
  return !voiceId || voiceId === OS_AUTO_VOICE_ID || voiceId.startsWith('studio:');
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    nav.standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches === true
  );
}

/**
 * Retain active SpeechSynthesisUtterance instances in a module Set until their
 * terminal onend/onerror fires. Prevents a known Safari / iOS WebKit GC bug where
 * overwritten or local utterances are garbage-collected mid-sentence, dropping onend.
 */
const retainedUtterances = new Set<SpeechSynthesisUtterance>();

export function retainUtterance(utterance: SpeechSynthesisUtterance): void {
  retainedUtterances.add(utterance);
}

export function releaseUtterance(utterance: SpeechSynthesisUtterance): void {
  retainedUtterances.delete(utterance);
}

export function clearRetainedUtterances(): void {
  retainedUtterances.clear();
}

/**
 * Generates an all-zero signed 16-bit mono PCM WAV data URL (0.5s @ 8kHz, ~8 KB).
 * Pure digital zero has zero DC offset and zero audible clicks, while keeping iOS
 * standalone WebApp AVAudioSession (.playback) & MediaSession awake across utterances.
 */
let cachedSilentWavUrl: string | null = null;
function getSilentWavDataUrl(): string | null {
  if (cachedSilentWavUrl) return cachedSilentWavUrl;
  if (typeof window === 'undefined' || typeof btoa !== 'function') return null;
  try {
    const sampleRate = 8000;
    const numSamples = 4000; // 0.5 seconds
    const dataBytes = numSamples * 2;
    const buffer = new ArrayBuffer(44 + dataBytes);
    const view = new DataView(buffer);

    const writeStr = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataBytes, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true); // PCM chunk size
    view.setUint16(20, 1, true); // PCM format
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true); // Byte rate
    view.setUint16(32, 2, true); // Block align
    view.setUint16(34, 16, true); // Bits per sample
    writeStr(36, 'data');
    view.setUint32(40, dataBytes, true);
    // Samples default to 0x0000 (exact 16-bit PCM silence)

    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunkSize = 0x4000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    cachedSilentWavUrl = `data:audio/wav;base64,${btoa(binary)}`;
    return cachedSilentWavUrl;
  } catch {
    return null;
  }
}

let iosAudioCtx: AudioContext | null = null;
let iosSilentLoopSrc: AudioBufferSourceNode | null = null;
let iosSilentHtmlAudio: HTMLAudioElement | null = null;
const keepAliveOwners = new Set<string>();

function startIosKeepAliveStream(): void {
  if (typeof window === 'undefined' || !isIosDevice()) {
    return;
  }
  try {
    const nav = navigator as Navigator & { audioSession?: { type?: string } };
    if (nav.audioSession && nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback';
    }
  } catch {
    // Ignore unsupported audioSession
  }

  try {
    const win = window as Window & { webkitAudioContext?: typeof AudioContext };
    const AudioCtx = window.AudioContext || win.webkitAudioContext;
    if (AudioCtx) {
      if (!iosAudioCtx || iosAudioCtx.state === 'closed') {
        iosAudioCtx = new AudioCtx();
      }
      if (iosAudioCtx.state === 'suspended') {
        void iosAudioCtx.resume().catch(() => undefined);
      }
      if (!iosSilentLoopSrc) {
        const silentBuf = iosAudioCtx.createBuffer(1, 22050, 22050);
        const src = iosAudioCtx.createBufferSource();
        src.buffer = silentBuf;
        src.loop = true;
        src.connect(iosAudioCtx.destination);
        src.start(0);
        iosSilentLoopSrc = src;
      }
    }
  } catch {
    // Ignore AudioContext priming errors
  }

  // In iOS Home Screen standalone PWA mode, holding a silent looping <audio> stream
  // prevents WebKit from suspending AVAudioSession between consecutive SpeechSynthesis utterances.
  try {
    const wavUrl = getSilentWavDataUrl();
    if (wavUrl && typeof Audio !== 'undefined') {
      if (!iosSilentHtmlAudio) {
        const el = new Audio(wavUrl);
        el.loop = true;
        el.preload = 'auto';
        el.volume = 0.01;
        el.setAttribute('playsinline', '');
        el.setAttribute('webkit-playsinline', '');
        iosSilentHtmlAudio = el;
      }
      if (iosSilentHtmlAudio.paused) {
        void iosSilentHtmlAudio.play().catch(() => undefined);
      }
    }
  } catch {
    // Ignore HTMLAudio keep-alive failures
  }
}

function stopIosKeepAliveStream(): void {
  if (iosSilentLoopSrc) {
    try {
      iosSilentLoopSrc.stop();
      iosSilentLoopSrc.disconnect();
    } catch {
      // Ignore already stopped source
    }
    iosSilentLoopSrc = null;
  }
  if (iosSilentHtmlAudio) {
    try {
      iosSilentHtmlAudio.pause();
      iosSilentHtmlAudio.currentTime = 0;
    } catch {
      // Ignore pause errors
    }
  }
}

/**
 * Reference-counted audio session keep-alive for iOS Safari / Home Screen standalone mode.
 * Stays active across chunk transitions and shuts down cleanly once all owners stop.
 */
export function retainIosAudioKeepAlive(ownerId: string): void {
  keepAliveOwners.add(ownerId);
  startIosKeepAliveStream();
}

export function releaseIosAudioKeepAlive(ownerId: string): void {
  keepAliveOwners.delete(ownerId);
  if (keepAliveOwners.size === 0) {
    stopIosKeepAliveStream();
  }
}

/**
 * Configures iOS Safari / Chrome WebKit audio session for speaker playback and primes
 * Web Audio AudioContext synchronously inside a user tap gesture.
 */
export function activateIosSpeakerSession(): void {
  retainIosAudioKeepAlive('default');
}

export function deactivateIosSpeakerSession(): void {
  releaseIosAudioKeepAlive('default');
}

/**
 * Prepares OS SpeechSynthesis synchronously inside a user tap/click handler.
 * Resumes a paused synthesizer, activates iOS built-in speaker playback routing,
 * and only cancels when speech is genuinely running/pending.
 */
export function prepareSpeechSynthesisForGesture(cancelActive = false): boolean {
  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    return false;
  }
  activateIosSpeakerSession();
  try {
    const synth = window.speechSynthesis;
    if (synth.paused && synth.speaking) {
      synth.resume();
    }
    const hadActive = synth.speaking || synth.pending;
    if (cancelActive && hadActive) {
      clearRetainedUtterances();
      synth.cancel();
    }
    return hadActive;
  } catch {
    return false;
  }
}

export const LOW_QUALITY_OR_NOVELTY_HINTS = [
  'eddy',
  'flo',
  'reed',
  'rocko',
  'sandy',
  'shelley',
  'grandma',
  'grandpa',
  'albert',
  'bad news',
  'bahh',
  'bells',
  'boing',
  'bubbles',
  'cellos',
  'fred',
  'good news',
  'jester',
  'junior',
  'kathy',
  'organ',
  'ralph',
  'superstar',
  'trinoids',
  'eloquence',
  'whisper',
  'wobble',
  'zarvox',
];

export function isLowQualityVoice(v: SpeechSynthesisVoice): boolean {
  const name = v.name.toLowerCase();
  const uri = v.voiceURI.toLowerCase();
  return LOW_QUALITY_OR_NOVELTY_HINTS.some((hint) => name.includes(hint) || uri.includes(hint));
}

export function scoreOsVoice(v: SpeechSynthesisVoice, bcp47: string): number {
  const targetLower = bcp47.toLowerCase().replace('_', '-');
  const name = v.name.toLowerCase();
  const onIos = isIosDevice();
  let score = 0;

  if (v.lang.toLowerCase().replace('_', '-') === targetLower) score += 40;

  if (onIos) {
    // On iOS/iPadOS WebKit, only on-device localService voices play reliably in Safari;
    // un-downloaded Siri / Enhanced / remote entries often stall silently.
    score += v.localService ? 55 : -60;
    if (v.default) score += 35;
    if (name.includes('siri')) score -= 25;
  } else {
    if (!v.localService) score += 10;
    if (
      name.includes('natural') ||
      name.includes('neural') ||
      name.includes('google') ||
      name.includes('microsoft') ||
      name.includes('siri') ||
      name.includes('enhanced') ||
      name.includes('premium')
    ) {
      score += 25;
    }
  }

  if (
    name.includes('xiaoxiao') ||
    name.includes('xiaoyi') ||
    name.includes('yunxi') ||
    name.includes('yunyang') ||
    name.includes('tingting') ||
    name.includes('ting-ting') ||
    name.includes('meijia') ||
    name.includes('mei-jia') ||
    name.includes('sinji') ||
    name.includes('sin-ji') ||
    name.includes('lilian') ||
    name.includes('shanshan') ||
    name.includes('yu-shu') ||
    name.includes('yushu') ||
    name.includes('hsiaochen') ||
    name.includes('yunjhe') ||
    name.includes('samantha') ||
    name.includes('daniel') ||
    name.includes('aria') ||
    name.includes('guy') ||
    name.includes('jenny') ||
    name.includes('ava') ||
    name.includes('karen')
  ) {
    score += 20;
  }
  if (isLowQualityVoice(v)) {
    score -= 100;
  }
  return score;
}

export function getNaturalVoicesForLanguage(
  availableVoices: SpeechSynthesisVoice[],
  bcp47: string
): SpeechSynthesisVoice[] {
  if (!availableVoices || availableVoices.length === 0) return [];
  const targetLower = bcp47.toLowerCase().replace('_', '-');
  const langPrefix = targetLower.split('-')[0];
  const exactMatches = availableVoices.filter(
    (v) => v.lang.toLowerCase().replace('_', '-') === targetLower && !isLowQualityVoice(v)
  );
  const prefixMatches = availableVoices.filter(
    (v) => v.lang.toLowerCase().replace('_', '-').startsWith(langPrefix) && !isLowQualityVoice(v)
  );

  // On iOS, if exact locale has no installed localService voice (e.g. zh-TW missing Meijia while
  // zh-CN Tingting is installed), allow prefix matches so a real local iPhone voice is available.
  const onIos = isIosDevice();
  const basePool =
    exactMatches.length > 0 && (!onIos || exactMatches.some((v) => v.localService))
      ? exactMatches
      : prefixMatches;

  return [...basePool].sort((a, b) => scoreOsVoice(b, bcp47) - scoreOsVoice(a, bcp47));
}

export function pickNaturalOsVoice(
  availableVoices: SpeechSynthesisVoice[],
  bcp47: string,
  preferredVoiceURI?: string
): SpeechSynthesisVoice | null {
  const pool = getNaturalVoicesForLanguage(availableVoices, bcp47);

  if (!isAutoOsVoice(preferredVoiceURI)) {
    const manual = pool.find((v) => v.voiceURI === preferredVoiceURI);
    if (manual) return manual;
  }

  if (pool.length === 0) return null;

  if (isIosDevice()) {
    const localPool = pool.filter((v) => v.localService);
    if (localPool.length > 0) {
      return localPool[0];
    }
    return null;
  }

  return pool[0] ?? null;
}

export function readSavedOsVoices(): Record<string, string> {
  try {
    const raw = localStorage.getItem(OS_VOICE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    const sanitized: Record<string, string> = {};
    for (const [locale, uri] of Object.entries(parsed)) {
      if (typeof uri === 'string' && !uri.startsWith('studio:')) {
        sanitized[locale] = uri;
      }
    }
    return sanitized;
  } catch {
    return {};
  }
}

export function saveOsVoiceForLocale(
  prev: Record<string, string>,
  bcp47: string,
  voiceURI: string
): Record<string, string> {
  const next = { ...prev };
  if (voiceURI && !voiceURI.startsWith('studio:')) {
    next[bcp47] = voiceURI;
  } else {
    delete next[bcp47];
  }
  try {
    localStorage.setItem(OS_VOICE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function useSpeechVoices(): {
  supportsSpeech: boolean;
  voices: SpeechSynthesisVoice[];
} {
  const supportsSpeech =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() =>
    supportsSpeech ? window.speechSynthesis.getVoices() : []
  );

  useEffect(() => {
    if (!supportsSpeech) return;
    const refreshVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };
    refreshVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoices);
    };
  }, [supportsSpeech]);

  return { supportsSpeech, voices };
}
