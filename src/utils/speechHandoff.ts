import { AudioSegment } from '../types/scripture';
import {
  isAutoOsVoice,
  pickNaturalOsVoice,
  prepareSpeechSynthesisForGesture,
} from './speechVoices';

export interface SpokenChunkItem {
  text: string;
  verse?: number;
}

function splitLongSpokenLine(line: string, isCjk: boolean): string[] {
  const maxLen = isCjk ? 65 : 150;
  if (line.length <= maxLen) return [line];

  const parts = line
    .split(/(?<=[，、；：,;:])\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

  const grouped: string[] = [];
  let buf = '';
  for (const p of parts) {
    if ((buf + ' ' + p).trim().length > maxLen && buf.length > 0) {
      grouped.push(buf.trim());
      buf = p;
    } else {
      buf = buf ? `${buf}${isCjk ? '' : ' '}${p}` : p;
    }
  }
  if (buf.trim()) grouped.push(buf.trim());
  return grouped.length > 0 ? grouped : [line];
}

export function buildSpokenChunks(seg: AudioSegment | undefined): SpokenChunkItem[] {
  if (!seg) return [];
  const isCjk =
    seg.lang === 'zh' ||
    seg.lang === 'zh-CN' ||
    seg.lang === 'ja' ||
    seg.lang === 'ko';
  const raw = seg.spokenLines ?? [];
  const verseNums = seg.spokenVerseNumbers;
  const chunks: SpokenChunkItem[] = [];
  raw.forEach((line, idx) => {
    const verse = verseNums?.[idx];
    for (const part of splitLongSpokenLine(line, isCjk)) {
      chunks.push({ text: part, verse });
    }
  });
  return chunks;
}

export function findPositionForVerse(
  segments: AudioSegment[],
  targetVerse: number | undefined
): { segIndex: number; chunkIndex: number } {
  if (typeof targetVerse === 'number') {
    for (let s = 0; s < segments.length; s++) {
      const chunks = buildSpokenChunks(segments[s]);
      const c = chunks.findIndex((item) => item.verse === targetVerse);
      if (c !== -1) {
        return { segIndex: s, chunkIndex: c };
      }
    }
  }
  return { segIndex: 0, chunkIndex: 0 };
}

export interface SpeechHandoffEntry {
  requestId: number;
  segIndex: number;
  chunkIndex: number;
  utterance: SpeechSynthesisUtterance;
  matchedVoice: SpeechSynthesisVoice | null;
  queuedAt: number;
  started: boolean;
  ended: boolean;
  error: string | null;
  consumed: boolean;
}

let nextRequestCounter = 1;
let pendingHandoff: SpeechHandoffEntry | null = null;

export function allocatePlayRequestId(): number {
  nextRequestCounter += 1;
  return Date.now() * 100 + (nextRequestCounter % 100);
}

/**
 * Starts the first real chapter/lyrics utterance synchronously inside the user's
 * tap/click handler so iOS Safari unlocks AVSpeechSynthesizer with actual speech.
 */
export function startSyncSpeechHandoff(params: {
  requestId: number;
  segments: AudioSegment[];
  segIndex: number;
  chunkIndex: number;
  selectedVoiceURI?: string;
  playbackRate: number;
  availableVoices?: SpeechSynthesisVoice[];
}): SpeechHandoffEntry | null {
  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    return null;
  }

  const seg = params.segments[params.segIndex];
  const chunks = buildSpokenChunks(seg);
  const chunk = chunks[params.chunkIndex];
  if (!seg || !chunk?.text) {
    pendingHandoff = null;
    return null;
  }

  prepareSpeechSynthesisForGesture(true);

  const voicesNow =
    params.availableVoices && params.availableVoices.length > 0
      ? params.availableVoices
      : window.speechSynthesis.getVoices();
  const manualURI = isAutoOsVoice(params.selectedVoiceURI) ? '' : params.selectedVoiceURI;
  const matchedVoice = pickNaturalOsVoice(voicesNow, seg.bcp47, manualURI);

  const utterance = new SpeechSynthesisUtterance(chunk.text);
  utterance.lang = matchedVoice?.lang || seg.bcp47;
  if (matchedVoice) {
    utterance.voice = matchedVoice;
  }
  utterance.pitch = 1;
  utterance.rate = Math.min(2, Math.max(0.5, params.playbackRate));
  utterance.volume = 1;

  const entry: SpeechHandoffEntry = {
    requestId: params.requestId,
    segIndex: params.segIndex,
    chunkIndex: params.chunkIndex,
    utterance,
    matchedVoice,
    queuedAt: Date.now(),
    started: false,
    ended: false,
    error: null,
    consumed: false,
  };

  utterance.onstart = () => {
    entry.started = true;
  };
  utterance.onend = () => {
    entry.ended = true;
  };
  utterance.onerror = (ev) => {
    entry.error = ev.error || 'synthesis-failed';
  };

  pendingHandoff = entry;

  try {
    window.speechSynthesis.speak(utterance);
    if (window.speechSynthesis.paused && window.speechSynthesis.speaking) {
      window.speechSynthesis.resume();
    }
  } catch {
    entry.error = 'synthesis-failed';
  }

  return entry;
}

export function peekSpeechHandoff(requestId: number): SpeechHandoffEntry | null {
  if (!pendingHandoff || pendingHandoff.requestId !== requestId || pendingHandoff.consumed) {
    return null;
  }
  return pendingHandoff;
}

export function consumeSpeechHandoff(
  requestId: number,
  segIndex: number,
  chunkIndex: number
): SpeechHandoffEntry | null {
  if (
    !pendingHandoff ||
    pendingHandoff.requestId !== requestId ||
    pendingHandoff.segIndex !== segIndex ||
    pendingHandoff.chunkIndex !== chunkIndex ||
    pendingHandoff.consumed
  ) {
    return null;
  }
  pendingHandoff.consumed = true;
  const entry = pendingHandoff;
  pendingHandoff = null;
  return entry;
}

export function clearSpeechHandoff(): void {
  pendingHandoff = null;
}
