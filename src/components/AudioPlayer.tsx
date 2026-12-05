import { Moon, Pause, Play, SkipBack, SkipForward, Sun, Volume2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getUiStrings } from '../data/uiStrings';
import {
  fetchStudioTtsWavUrl,
  getSharedStudioAudioElement,
  unlockAudioElementSync,
} from '../services/studioTtsService';
import { AudioSegment, SupportedLang } from '../types/scripture';
import {
  DEFAULT_STUDIO_VOICE_ID,
  OS_AUTO_VOICE_ID,
  STUDIO_VOICES,
  getNaturalVoicesForLanguage,
  getStudioVoiceName,
  isStudioVoiceId,
  pickNaturalOsVoice,
  readSavedOsVoices,
  saveOsVoiceForLocale,
  useSpeechVoices,
} from '../utils/speechVoices';

interface AudioPlayerProps {
  lang: SupportedLang;
  chapterKey: string;
  title: string;
  artworkUrl?: string;
  segments: AudioSegment[];
  startVerse?: number;
  playRequestId?: number;
  playbackRate: number;
  onPlaybackRateChange: (rate: number) => void;
  audioMode: 'full' | 'scripture';
  onAudioModeChange: (mode: 'full' | 'scripture') => void;
  autoNext: boolean;
  onAutoNextChange: (autoNext: boolean) => void;
  onChapterFinishedNext?: () => void;
  selectedVoiceURI?: string;
  onVoiceURIChange?: (voiceURI: string) => void;
  onClose: () => void;
  onActiveVerseChange?: (verse: number | undefined) => void;
  onPlayingChange?: (playing: boolean) => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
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

interface SpokenChunkItem {
  text: string;
  verse?: number;
}

function buildSpokenChunks(seg: AudioSegment | undefined): SpokenChunkItem[] {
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

function findPositionForVerse(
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

type SleepTimerMode = 'off' | 'chapter' | 15 | 30 | 60;
const SLEEP_OPTIONS: SleepTimerMode[] = ['off', 'chapter', 15, 30, 60];

export function AudioPlayer({
  lang,
  chapterKey,
  title,
  artworkUrl,
  segments,
  startVerse,
  playRequestId = 0,
  playbackRate,
  onPlaybackRateChange,
  audioMode,
  onAudioModeChange,
  autoNext,
  onAutoNextChange,
  onChapterFinishedNext,
  selectedVoiceURI: propSelectedVoiceURI,
  onVoiceURIChange,
  onClose,
  onActiveVerseChange,
  onPlayingChange,
}: AudioPlayerProps) {
  const ui = getUiStrings(lang);
  const { supportsSpeech, voices: availableVoices } = useSpeechVoices();

  const utteranceSessionRef = useRef<number>(0);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const initialPos = useMemo(
    () => findPositionForVerse(segments, startVerse),
    // Only used on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [activeIndex, setActiveIndex] = useState(initialPos.segIndex);
  const [lineIndex, setLineIndex] = useState(initialPos.chunkIndex);
  const [isPlaying, setIsPlaying] = useState(true);
  const [sleepMode, setSleepMode] = useState<SleepTimerMode>('off');
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number>(0);
  const [keepScreenOn, setKeepScreenOn] = useState<boolean>(true);
  const supportsWakeLock =
    typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const [localSavedByLocale, setLocalSavedByLocale] = useState<Record<string, string>>(() =>
    readSavedOsVoices()
  );
  const [audioError, setAudioError] = useState<string | null>(null);

  const autoNextRef = useRef(autoNext);
  autoNextRef.current = autoNext;
  const sleepModeRef = useRef<SleepTimerMode>(sleepMode);
  sleepModeRef.current = sleepMode;
  const onChapterFinishedNextRef = useRef(onChapterFinishedNext);
  onChapterFinishedNextRef.current = onChapterFinishedNext;
  const currentVerseRef = useRef<number | undefined>(startVerse);
  const prevChapterKeyRef = useRef<string>(chapterKey);
  const prevPlayRequestIdRef = useRef<number>(playRequestId);
  const prevSegmentsRef = useRef<AudioSegment[]>(segments);

  const studioAbortRef = useRef<AbortController | null>(null);
  const [studioFallbackActive, setStudioFallbackActive] = useState<boolean>(false);

  const activeSegment = segments[activeIndex];
  const isControlledVoice =
    typeof propSelectedVoiceURI === 'string' && typeof onVoiceURIChange === 'function';

  const matchingOsVoices = useMemo(() => {
    if (!activeSegment || !supportsSpeech) return [];
    return getNaturalVoicesForLanguage(availableVoices, activeSegment.bcp47);
  }, [activeSegment, availableVoices, supportsSpeech]);

  const rawSelectedVoiceURI = isControlledVoice
    ? propSelectedVoiceURI
    : activeSegment
    ? localSavedByLocale[activeSegment.bcp47] ?? DEFAULT_STUDIO_VOICE_ID
    : DEFAULT_STUDIO_VOICE_ID;

  const selectedVoiceURI =
    isStudioVoiceId(rawSelectedVoiceURI) ||
    rawSelectedVoiceURI === OS_AUTO_VOICE_ID ||
    matchingOsVoices.some((v) => v.voiceURI === rawSelectedVoiceURI)
      ? rawSelectedVoiceURI || DEFAULT_STUDIO_VOICE_ID
      : DEFAULT_STUDIO_VOICE_ID;

  const usingStudioVoice =
    isStudioVoiceId(selectedVoiceURI) &&
    !studioFallbackActive &&
    (typeof navigator === 'undefined' || navigator.onLine !== false);

  const autoMatchedVoice = useMemo(() => {
    if (!activeSegment || !supportsSpeech) return null;
    return pickNaturalOsVoice(availableVoices, activeSegment.bcp47);
  }, [activeSegment, availableVoices, supportsSpeech]);

  const resolvedVoice = useMemo(() => {
    if (!activeSegment || !supportsSpeech) return null;
    return pickNaturalOsVoice(
      availableVoices,
      activeSegment.bcp47,
      selectedVoiceURI === OS_AUTO_VOICE_ID || isStudioVoiceId(selectedVoiceURI)
        ? ''
        : selectedVoiceURI
    );
  }, [activeSegment, availableVoices, supportsSpeech, selectedVoiceURI]);

  const spokenChunks = useMemo(() => buildSpokenChunks(activeSegment), [activeSegment]);

  // Keep track of currently spoken verse so toggling Scripture-only / Full mode preserves verse
  useEffect(() => {
    const verse = spokenChunks[lineIndex]?.verse;
    if (typeof verse === 'number') {
      currentVerseRef.current = verse;
    }
  }, [spokenChunks, lineIndex]);

  // Cancel any ongoing speech on unmount
  useEffect(() => {
    return () => {
      utteranceSessionRef.current += 1;
      studioAbortRef.current?.abort();
      if (typeof window !== 'undefined') {
        const audioEl = getSharedStudioAudioElement();
        audioEl.pause();
        audioEl.onended = null;
        audioEl.onerror = null;
      }
      if (supportsSpeech && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
        window.speechSynthesis.cancel();
      }
    };
  }, [supportsSpeech]);

  // Reposition playlist on explicit play requests, chapter changes, or segment updates
  useEffect(() => {
    const playIdChanged = playRequestId !== prevPlayRequestIdRef.current;
    const chapterChanged = chapterKey !== prevChapterKeyRef.current;
    const segmentsChanged = segments !== prevSegmentsRef.current;

    if (!playIdChanged && !chapterChanged && !segmentsChanged) return;

    prevPlayRequestIdRef.current = playRequestId;
    prevChapterKeyRef.current = chapterKey;
    prevSegmentsRef.current = segments;

    utteranceSessionRef.current += 1;
    studioAbortRef.current?.abort();
    if (typeof window !== 'undefined') {
      getSharedStudioAudioElement().pause();
    }
    if (supportsSpeech && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
      window.speechSynthesis.cancel();
    }

    if (playIdChanged) {
      const pos = findPositionForVerse(segments, startVerse);
      currentVerseRef.current = startVerse;
      setActiveIndex(pos.segIndex);
      setLineIndex(pos.chunkIndex);
      setIsPlaying(true);
      setAudioError(null);
      return;
    }

    if (chapterChanged) {
      currentVerseRef.current = undefined;
      setActiveIndex(0);
      setLineIndex(0);
      setIsPlaying(true);
      setAudioError(null);
      return;
    }

    // Same chapter (e.g. audioMode or devotionalLength toggled): preserve verse position when possible
    const preserved = findPositionForVerse(segments, currentVerseRef.current);
    setActiveIndex(preserved.segIndex);
    setLineIndex(preserved.chunkIndex);
    setAudioError(null);
  }, [segments, chapterKey, startVerse, playRequestId, supportsSpeech]);

  // Sleep timer countdown (numeric minute presets)
  useEffect(() => {
    if (typeof sleepMode !== 'number') return;
    const timer = window.setInterval(() => {
      setSleepSecondsLeft((prev) => {
        if (prev <= 1) {
          utteranceSessionRef.current += 1;
          if (supportsSpeech) {
            window.speechSynthesis.cancel();
          }
          setIsPlaying(false);
          setSleepMode('off');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sleepMode, supportsSpeech]);

  // Safari / mobile SpeechSynthesis keep-alive while playing
  useEffect(() => {
    if (!supportsSpeech || !isPlaying) return;
    const keepAlive = window.setInterval(() => {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }, 8000);
    return () => window.clearInterval(keepAlive);
  }, [supportsSpeech, isPlaying]);

  // Listen for keyboard Spacebar play/pause toggle
  useEffect(() => {
    const onToggleEvent = () => {
      setAudioError(null);
      setIsPlaying((prev) => !prev);
    };
    window.addEventListener('scripture-voice:toggle-play', onToggleEvent);
    return () => window.removeEventListener('scripture-voice:toggle-play', onToggleEvent);
  }, []);

  // Screen Wake Lock during active playback so mobile devices do not sleep mid-chapter
  useEffect(() => {
    if (!supportsWakeLock) return;
    const navWake = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    let cancelled = false;

    const releaseCurrent = async () => {
      const sentinel = wakeLockRef.current;
      wakeLockRef.current = null;
      if (sentinel) {
        await sentinel.release().catch(() => undefined);
      }
    };

    const requestLock = async () => {
      if (!isPlaying || !keepScreenOn || document.visibilityState !== 'visible') {
        await releaseCurrent();
        return;
      }
      if (wakeLockRef.current || !navWake.wakeLock) return;
      try {
        const sentinel = await navWake.wakeLock.request('screen');
        if (cancelled) {
          await sentinel.release().catch(() => undefined);
          return;
        }
        wakeLockRef.current = sentinel;
      } catch {
        // Silently ignore battery/visibility rejection
      }
    };

    void requestLock();
    const onVisChange = () => {
      void requestLock();
    };
    document.addEventListener('visibilitychange', onVisChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisChange);
      void releaseCurrent();
    };
  }, [supportsWakeLock, isPlaying, keepScreenOn]);

  const advanceAfterChunk = useCallback(
    (segIdx: number, chunkIdx: number, chunkTotal: number) => {
      if (chunkIdx < chunkTotal - 1) {
        setLineIndex(chunkIdx + 1);
      } else if (segIdx < segments.length - 1) {
        setActiveIndex(segIdx + 1);
        setLineIndex(0);
      } else if (sleepModeRef.current === 'chapter') {
        setIsPlaying(false);
        setLineIndex(0);
        setSleepMode('off');
      } else if (autoNextRef.current && onChapterFinishedNextRef.current) {
        onChapterFinishedNextRef.current();
      } else {
        setIsPlaying(false);
        setLineIndex(0);
      }
    },
    [segments.length]
  );

  const speakCurrentChunk = useCallback(
    (segIdx: number, chunkIdx: number) => {
      if (!supportsSpeech) return;
      const seg = segments[segIdx];
      if (!seg) return;

      const chunks = buildSpokenChunks(seg);
      const chunkItem = chunks[chunkIdx];
      if (!chunkItem?.text) return;

      const session = ++utteranceSessionRef.current;
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }

      const utterance = new SpeechSynthesisUtterance(chunkItem.text);
      activeUtteranceRef.current = utterance;
      utterance.lang = seg.bcp47;

      const voicesNow =
        availableVoices.length > 0 ? availableVoices : window.speechSynthesis.getVoices();
      const manualURI =
        selectedVoiceURI === OS_AUTO_VOICE_ID || isStudioVoiceId(selectedVoiceURI)
          ? ''
          : selectedVoiceURI;
      const matchedVoice = pickNaturalOsVoice(voicesNow, seg.bcp47, manualURI);
      if (matchedVoice) {
        utterance.voice = matchedVoice;
        utterance.lang = matchedVoice.lang || seg.bcp47;
      }

      utterance.pitch = 1;
      utterance.rate = Math.min(2, Math.max(0.5, playbackRate));
      utterance.volume = 1;

      utterance.onend = () => {
        if (utteranceSessionRef.current !== session) return;
        advanceAfterChunk(segIdx, chunkIdx, chunks.length);
      };

      utterance.onerror = (ev) => {
        if (utteranceSessionRef.current !== session) return;
        if (ev.error === 'interrupted' || ev.error === 'canceled') return;
        if (matchedVoice) {
          const retry = new SpeechSynthesisUtterance(chunkItem.text);
          activeUtteranceRef.current = retry;
          retry.lang = seg.bcp47;
          retry.rate = Math.min(2, Math.max(0.5, playbackRate));
          retry.onend = () => {
            if (utteranceSessionRef.current !== session) return;
            advanceAfterChunk(segIdx, chunkIdx, chunks.length);
          };
          retry.onerror = () => {
            if (utteranceSessionRef.current !== session) return;
            setAudioError(ui.audioSynthUnavailable(seg.bcp47));
            setIsPlaying(false);
          };
          window.speechSynthesis.speak(retry);
          return;
        }
        setAudioError(ui.audioSynthUnavailable(seg.bcp47));
        setIsPlaying(false);
      };

      window.speechSynthesis.speak(utterance);
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    },
    [supportsSpeech, segments, availableVoices, selectedVoiceURI, playbackRate, advanceAfterChunk, ui]
  );

  // Sync playbackRate onto active HTMLAudioElement without restarting current clip
  useEffect(() => {
    if (typeof window === 'undefined' || !usingStudioVoice) return;
    const audioEl = getSharedStudioAudioElement();
    audioEl.playbackRate = Math.min(2, Math.max(0.5, playbackRate));
  }, [playbackRate, usingStudioVoice]);

  // Drive either Shared Studio Voice (<audio>) or OS SpeechSynthesis
  useEffect(() => {
    if (!activeSegment) return;

    if (!isPlaying) {
      utteranceSessionRef.current += 1;
      studioAbortRef.current?.abort();
      if (typeof window !== 'undefined') {
        getSharedStudioAudioElement().pause();
      }
      if (supportsSpeech && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
        window.speechSynthesis.cancel();
      }
      return;
    }

    if (usingStudioVoice) {
      const chunks = buildSpokenChunks(activeSegment);
      const chunkItem = chunks[lineIndex];
      if (!chunkItem?.text) return;

      if (supportsSpeech && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
        window.speechSynthesis.cancel();
      }

      const session = ++utteranceSessionRef.current;
      studioAbortRef.current?.abort();
      const controller = new AbortController();
      studioAbortRef.current = controller;

      const studioVoiceName = getStudioVoiceName(selectedVoiceURI);
      const audioEl = getSharedStudioAudioElement();
      audioEl.onended = null;
      audioEl.onerror = null;

      // Prefetch upcoming chunk in background
      const nextChunk =
        chunks[lineIndex + 1] ?? buildSpokenChunks(segments[activeIndex + 1])[0];
      const nextLang =
        chunks[lineIndex + 1]
          ? activeSegment.lang
          : segments[activeIndex + 1]?.lang ?? activeSegment.lang;
      if (nextChunk?.text) {
        void fetchStudioTtsWavUrl(nextChunk.text, studioVoiceName, nextLang).catch(() => undefined);
      }

      void fetchStudioTtsWavUrl(
        chunkItem.text,
        studioVoiceName,
        activeSegment.lang,
        controller.signal
      )
        .then(async (blobUrl) => {
          if (utteranceSessionRef.current !== session || controller.signal.aborted) return;
          audioEl.src = blobUrl;
          audioEl.playbackRate = Math.min(2, Math.max(0.5, playbackRate));
          audioEl.onended = () => {
            if (utteranceSessionRef.current !== session) return;
            advanceAfterChunk(activeIndex, lineIndex, chunks.length);
          };
          audioEl.onerror = () => {
            if (utteranceSessionRef.current !== session) return;
            setStudioFallbackActive(true);
          };
          await audioEl.play();
        })
        .catch((err) => {
          if (controller.signal.aborted || utteranceSessionRef.current !== session) return;
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setStudioFallbackActive(true);
        });

      return () => {
        controller.abort();
      };
    }

    if (!supportsSpeech) {
      setAudioError(ui.audioSynthUnavailable(activeSegment.bcp47));
      setIsPlaying(false);
      return;
    }

    speakCurrentChunk(activeIndex, lineIndex);
  }, [
    usingStudioVoice,
    supportsSpeech,
    activeSegment,
    activeIndex,
    lineIndex,
    isPlaying,
    selectedVoiceURI,
    segments,
    playbackRate,
    advanceAfterChunk,
    speakCurrentChunk,
    ui,
  ]);

  // Notify PassageReader which verse is currently being spoken
  useEffect(() => {
    if (!onActiveVerseChange) return;
    if (!isPlaying || !activeSegment || activeSegment.role !== 'scripture') {
      onActiveVerseChange(undefined);
      return;
    }
    const verse = spokenChunks[lineIndex]?.verse;
    onActiveVerseChange(verse);
  }, [isPlaying, activeSegment, spokenChunks, lineIndex, onActiveVerseChange]);

  useEffect(() => {
    onPlayingChange?.(isPlaying);
  }, [isPlaying, onPlayingChange]);

  useEffect(() => {
    return () => {
      onActiveVerseChange?.(undefined);
      onPlayingChange?.(false);
    };
  }, [onActiveVerseChange, onPlayingChange]);

  // Register lock-screen / headphone Media Session controls with chapter artwork
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !activeSegment) {
      return;
    }
    const ms = navigator.mediaSession;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const artworkList: MediaImage[] = [];
    if (artworkUrl) {
      const resolvedSrc = artworkUrl.startsWith('http') ? artworkUrl : `${origin}${artworkUrl}`;
      const isSvg = artworkUrl.toLowerCase().endsWith('.svg');
      artworkList.push({
        src: resolvedSrc,
        sizes: isSvg ? '512x512' : '960x540',
        type: isSvg ? 'image/svg+xml' : 'image/jpeg',
      });
    }
    artworkList.push(
      { src: `${origin}/pwa-512x512.png`, sizes: '512x512', type: 'image/png' },
      { src: `${origin}/pwa-192x192.png`, sizes: '192x192', type: 'image/png' }
    );

    ms.metadata = new MediaMetadata({
      title,
      artist: `${resolvedVoice?.name ?? activeSegment.voice} · ${activeSegment.bcp47}`,
      album: ui.appName,
      artwork: artworkList,
    });
    ms.playbackState = isPlaying ? 'playing' : 'paused';

    const chunkTotal = Math.max(1, spokenChunks.length);
    const duration = Math.max(1, activeSegment.durationSec);
    const position = Math.min(duration, Math.round(duration * (lineIndex / chunkTotal)));
    try {
      ms.setPositionState?.({
        duration,
        playbackRate,
        position,
      });
    } catch {
      // Some browsers reject setPositionState on unsupported engines
    }

    ms.setActionHandler('play', () => setIsPlaying(true));
    ms.setActionHandler('pause', () => setIsPlaying(false));
    ms.setActionHandler('stop', () => {
      utteranceSessionRef.current += 1;
      if (supportsSpeech) {
        window.speechSynthesis.cancel();
      }
      setIsPlaying(false);
      onClose();
    });
    ms.setActionHandler('previoustrack', () => {
      if (activeIndex > 0) {
        setActiveIndex((i) => i - 1);
        setLineIndex(0);
        setIsPlaying(true);
      } else {
        setLineIndex(0);
      }
    });
    ms.setActionHandler('nexttrack', () => {
      if (activeIndex < segments.length - 1) {
        setActiveIndex((i) => i + 1);
        setLineIndex(0);
        setIsPlaying(true);
      }
    });

    return () => {
      try {
        ms.setActionHandler('play', null);
        ms.setActionHandler('pause', null);
        ms.setActionHandler('stop', null);
        ms.setActionHandler('previoustrack', null);
        ms.setActionHandler('nexttrack', null);
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [
    title,
    artworkUrl,
    activeSegment,
    resolvedVoice,
    activeIndex,
    segments.length,
    spokenChunks.length,
    lineIndex,
    playbackRate,
    isPlaying,
    supportsSpeech,
    onClose,
    ui.appName,
  ]);

  if (!activeSegment) return null;

  const totalChunks = Math.max(1, spokenChunks.length);
  const canPlayAudio = usingStudioVoice || supportsSpeech;
  const progressFraction = canPlayAudio ? (lineIndex + 1) / totalChunks : 0;
  const estElapsed = canPlayAudio
    ? Math.round(activeSegment.durationSec * (lineIndex / totalChunks))
    : 0;
  const estTotal = activeSegment.durationSec;

  const currentSpokenLine = spokenChunks[lineIndex]?.text ?? '';

  const handleOsVoiceChange = (voiceURI: string) => {
    setStudioFallbackActive(false);
    if (isStudioVoiceId(voiceURI) && typeof window !== 'undefined') {
      unlockAudioElementSync(getSharedStudioAudioElement());
    }
    if (onVoiceURIChange) {
      onVoiceURIChange(voiceURI);
      return;
    }
    if (!activeSegment) return;
    setLocalSavedByLocale((prev) => saveOsVoiceForLocale(prev, activeSegment.bcp47, voiceURI));
  };

  const handleTogglePlay = () => {
    setAudioError(null);
    if (!isPlaying && isStudioVoiceId(selectedVoiceURI) && typeof window !== 'undefined') {
      setStudioFallbackActive(false);
      unlockAudioElementSync(getSharedStudioAudioElement());
    }
    setIsPlaying((prev) => !prev);
  };

  const handlePrevPart = () => {
    setAudioError(null);
    if (isStudioVoiceId(selectedVoiceURI) && typeof window !== 'undefined') {
      unlockAudioElementSync(getSharedStudioAudioElement());
    }
    if (activeIndex > 0) {
      setActiveIndex((i) => i - 1);
      setLineIndex(0);
      setIsPlaying(true);
    } else {
      setLineIndex(0);
      setIsPlaying(true);
    }
  };

  const handleNextPart = () => {
    setAudioError(null);
    if (isStudioVoiceId(selectedVoiceURI) && typeof window !== 'undefined') {
      unlockAudioElementSync(getSharedStudioAudioElement());
    }
    if (activeIndex < segments.length - 1) {
      setActiveIndex((i) => i + 1);
      setLineIndex(0);
      setIsPlaying(true);
    }
  };

  const handleSeek = (val: number) => {
    if (canPlayAudio) {
      if (isStudioVoiceId(selectedVoiceURI) && typeof window !== 'undefined') {
        unlockAudioElementSync(getSharedStudioAudioElement());
      }
      const targetLine = Math.min(
        totalChunks - 1,
        Math.max(0, Math.floor((val / Math.max(1, estTotal)) * totalChunks))
      );
      setLineIndex(targetLine);
      setIsPlaying(true);
    }
  };

  const handleClose = () => {
    utteranceSessionRef.current += 1;
    studioAbortRef.current?.abort();
    if (typeof window !== 'undefined') {
      getSharedStudioAudioElement().pause();
    }
    if (supportsSpeech && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
      window.speechSynthesis.cancel();
    }
    onClose();
  };

  return (
    <div
      role="region"
      aria-label="Offline voice scripture player"
      className="no-print fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#1a1715]/95 backdrop-blur-md border-t border-bible-200 dark:border-[#362e29] shadow-lg"
    >
      <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-3 flex flex-col sm:flex-row items-center gap-3 sm:gap-6">
        {/* Track Info + Live Spoken Line */}
        <div className="flex items-center gap-3 min-w-0 w-full sm:w-80 shrink-0">
          <div className="w-9 h-9 rounded-md bg-bible-100 dark:bg-[#2a2420] flex items-center justify-center shrink-0 text-bible-800 dark:text-[#e3d7cd]">
            <Volume2 className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-xs font-semibold text-bible-900 dark:text-[#f3ece6] truncate">
              {title} · {activeSegment.bcp47}
            </p>
            <p className="text-[11px] text-bible-700 dark:text-[#c7b5a8] truncate tabular-nums">
              {audioError
                ? audioError
                : currentSpokenLine
                ? `${ui.partProgress(activeIndex + 1, segments.length)}: ${currentSpokenLine}`
                : ui.playingPartProgress(activeIndex + 1, segments.length, activeSegment.label)}
            </p>
          </div>
        </div>

        {/* Transport & Seek Bar */}
        <div className="flex-1 w-full flex items-center gap-3">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={activeIndex === 0 && lineIndex === 0}
              onClick={handlePrevPart}
              aria-label="Previous segment"
              className="inline-flex items-center justify-center w-9 h-9 rounded-md text-bible-700 dark:text-[#c7b5a8] hover:bg-bible-100 dark:hover:bg-[#2d2723] disabled:opacity-35 transition-colors"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'Pause reading' : 'Play reading'}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-bible-800 hover:bg-bible-900 dark:bg-[#7c5c4c] dark:hover:bg-[#8e6a59] text-white transition-colors focus-visible:outline-2 focus-visible:outline-bible-700"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              disabled={activeIndex >= segments.length - 1}
              onClick={handleNextPart}
              aria-label="Next segment"
              className="inline-flex items-center justify-center w-9 h-9 rounded-md text-bible-700 dark:text-[#c7b5a8] hover:bg-bible-100 dark:hover:bg-[#2d2723] disabled:opacity-35 transition-colors"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          <span className="text-[11px] text-bible-700 dark:text-[#c7b5a8] tabular-nums w-9 text-right shrink-0">
            {formatTime(estElapsed)}
          </span>

          <input
            type="range"
            aria-label="Audio seek progress"
            min={0}
            max={estTotal || 1}
            step={1}
            value={supportsSpeech ? Math.round(progressFraction * estTotal) : 0}
            onChange={(e) => handleSeek(Number(e.target.value))}
            className="flex-1 h-1.5 accent-bible-800 dark:accent-[#b68d79] cursor-pointer"
          />

          <span className="text-[11px] text-bible-500 dark:text-[#9c897c] tabular-nums w-9 shrink-0">
            {formatTime(estTotal)}
          </span>
        </div>

        {/* Mode, Auto-Next, Sleep Timer, OS Voice, Speed & Close */}
        <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
          {activeSegment.role !== 'lyrics' && (
            <>
              <button
                type="button"
                onClick={() => onAudioModeChange(audioMode === 'full' ? 'scripture' : 'full')}
                aria-pressed={audioMode === 'scripture'}
                className={`h-8 px-2 text-[11px] font-medium border rounded-md transition-colors whitespace-nowrap ${
                  audioMode === 'scripture'
                    ? 'bg-bible-800 border-bible-800 dark:bg-[#7c5c4c] dark:border-[#7c5c4c] text-white hover:bg-bible-900 dark:hover:bg-[#8e6a59]'
                    : 'bg-bible-50 dark:bg-[#241f1c] border-bible-200 dark:border-[#362e29] text-bible-800 dark:text-[#e3d7cd] hover:bg-bible-100 dark:hover:bg-[#2f2824]'
                }`}
              >
                {audioMode === 'scripture' ? ui.audioModeScripture : ui.audioModeFull}
              </button>

              <button
                type="button"
                onClick={() => onAutoNextChange(!autoNext)}
                aria-pressed={autoNext}
                className={`h-8 px-2 text-[11px] font-medium border rounded-md transition-colors whitespace-nowrap ${
                  autoNext
                    ? 'bg-bible-800 border-bible-800 dark:bg-[#7c5c4c] dark:border-[#7c5c4c] text-white hover:bg-bible-900 dark:hover:bg-[#8e6a59]'
                    : 'bg-bible-50 dark:bg-[#241f1c] border-bible-200 dark:border-[#362e29] text-bible-800 dark:text-[#e3d7cd] hover:bg-bible-100 dark:hover:bg-[#2f2824]'
                }`}
              >
                {ui.autoNextLabel}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              const idx = SLEEP_OPTIONS.indexOf(sleepMode);
              const next = SLEEP_OPTIONS[(idx + 1) % SLEEP_OPTIONS.length];
              setSleepMode(next);
              setSleepSecondsLeft(typeof next === 'number' ? next * 60 : 0);
            }}
            aria-label={ui.sleepTimerAria}
            aria-pressed={sleepMode !== 'off'}
            className={`inline-flex items-center gap-1 h-8 px-2 text-[11px] font-medium border rounded-md transition-colors whitespace-nowrap tabular-nums ${
              sleepMode !== 'off'
                ? 'bg-bible-800 border-bible-800 dark:bg-[#7c5c4c] dark:border-[#7c5c4c] text-white hover:bg-bible-900 dark:hover:bg-[#8e6a59]'
                : 'bg-bible-50 dark:bg-[#241f1c] border-bible-200 dark:border-[#362e29] text-bible-800 dark:text-[#e3d7cd] hover:bg-bible-100 dark:hover:bg-[#2f2824]'
            }`}
          >
            <Moon className="w-3 h-3" />
            <span>
              {sleepMode === 'off'
                ? ui.sleepTimerOff
                : sleepMode === 'chapter'
                ? ui.sleepTimerChapter
                : ui.sleepTimerActive(Math.max(1, Math.ceil(sleepSecondsLeft / 60)))}
            </span>
          </button>

          {supportsWakeLock && (
            <button
              type="button"
              onClick={() => setKeepScreenOn((v) => !v)}
              aria-label={keepScreenOn ? ui.wakeLockActiveAria : ui.wakeLockInactiveAria}
              aria-pressed={keepScreenOn}
              title={keepScreenOn ? ui.wakeLockActiveAria : ui.wakeLockInactiveAria}
              className={`inline-flex items-center gap-1 h-8 px-2 text-[11px] font-medium border rounded-md transition-colors whitespace-nowrap ${
                keepScreenOn
                  ? 'bg-bible-800 border-bible-800 dark:bg-[#7c5c4c] dark:border-[#7c5c4c] text-white hover:bg-bible-900 dark:hover:bg-[#8e6a59]'
                  : 'bg-bible-50 dark:bg-[#241f1c] border-bible-200 dark:border-[#362e29] text-bible-800 dark:text-[#e3d7cd] hover:bg-bible-100 dark:hover:bg-[#2f2824]'
              }`}
            >
              <Sun className="w-3 h-3" />
              <span className="hidden xl:inline">{ui.wakeLockLabel}</span>
            </button>
          )}

            <select
              aria-label={ui.voicePickerAria}
              value={selectedVoiceURI}
              onChange={(e) => handleOsVoiceChange(e.target.value)}
              className="h-8 max-w-[155px] sm:max-w-[190px] px-2 text-[11px] font-medium text-bible-800 dark:text-[#e3d7cd] bg-bible-50 dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] hover:bg-bible-100 dark:hover:bg-[#2f2824] rounded-md transition-colors truncate cursor-pointer"
            >
              <optgroup label={ui.studioVoiceGroupLabel}>
                {STUDIO_VOICES.map((name) => (
                  <option key={name} value={`studio:${name}`}>
                    {ui.studioVoiceOptionLabel(name)}
                  </option>
                ))}
              </optgroup>
              {supportsSpeech && (
                <optgroup label={ui.deviceVoiceGroupLabel}>
                  <option value={OS_AUTO_VOICE_ID}>
                    {autoMatchedVoice
                      ? `${ui.voicePickerAuto} · ${autoMatchedVoice.name}`
                      : ui.voicePickerAuto}
                  </option>
                  {matchingOsVoices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>

          <button
            type="button"
            onClick={() => {
              const speeds = [0.85, 1, 1.15, 1.3];
              const idx = speeds.indexOf(playbackRate);
              onPlaybackRateChange(speeds[(idx + 1) % speeds.length]);
            }}
            aria-label="Playback speed"
            className="h-8 px-2 text-[11px] font-medium tabular-nums text-bible-800 dark:text-[#e3d7cd] bg-bible-50 dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] hover:bg-bible-100 dark:hover:bg-[#2f2824] rounded-md transition-colors whitespace-nowrap"
          >
            {playbackRate === 1 ? '1.0×' : `${playbackRate}×`}
          </button>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close audio player"
            className="inline-flex items-center justify-center w-9 h-9 rounded-md text-bible-500 dark:text-[#9c897c] hover:text-bible-900 dark:hover:text-[#f3ece6] hover:bg-bible-100 dark:hover:bg-[#2d2723] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
