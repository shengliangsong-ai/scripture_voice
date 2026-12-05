import {
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Captions,
  ChevronDown,
  ChevronUp,
  Moon,
  Play,
  Shuffle,
  SlidersHorizontal,
  Square,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BIBLE_BOOKS,
  CHAPTER_ARTWORK_MAP,
  DEFAULT_UI_LANGS,
  SUPPORTED_LANGUAGES,
  getBookBySlug,
  getBookName,
  getChapterArtwork,
} from '../data/bibleBooks';
import { getUiStrings } from '../data/uiStrings';
import { LoadedChapterBundle, loadChapterBundle } from '../services/offlineDataService';
import {
  fetchStudioTtsWavUrl,
  getSharedStudioAudioElement,
  unlockAudioElementSync,
} from '../services/studioTtsService';
import { SupportedLang, VerseBookmark } from '../types/scripture';
import {
  DEFAULT_STUDIO_VOICE_ID,
  OS_AUTO_VOICE_ID,
  STUDIO_VOICES,
  getStudioVoiceName,
  isStudioVoiceId,
} from '../utils/speechVoices';

type DeckScope = 'NT' | 'OT' | 'ALL' | 'BOOKMARKED';
type NtSectionFilter = 'ALL' | 'GOSPELS' | 'ACTS' | 'PAUL' | 'GENERAL' | 'REVELATION';

export interface ShortsCardItem {
  key: string;
  bookId: number;
  bookSlug: string;
  chapter: number;
  chaptersInBook: number;
  testament: 'OT' | 'NT';
  artworkUrl?: string;
}

interface ChapterSpeechChunk {
  text: string;
  verse: number;
}

interface ChapterStudioPassage {
  text: string;
  verseStart: number;
  verseEnd: number;
  displayWords: string;
}

interface CardResumePosition {
  mode: 'studio' | 'os';
  voiceId: string;
  chunkIdx: number;
  currentTime: number;
  blobUrl?: string;
  verse: number;
  text: string;
}

interface FlashcardFrontPageProps {
  lang: SupportedLang;
  availableLangs?: SupportedLang[];
  onLangChange: (lang: SupportedLang) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  activeOsVoice?: SpeechSynthesisVoice | null;
  selectedVoiceURI?: string;
  onVoiceURIChange?: (voiceURI: string) => void;
  playbackRate: number;
  bookmarks: VerseBookmark[];
  isModalOpen: boolean;
  onToggleChapterBookmark: (bookSlug: string, chapter: number) => void;
  onOpenChapter: (bookSlug: string, chapter: number, verse?: number) => void;
}

function getNtSection(bookId: number): Exclude<NtSectionFilter, 'ALL'> {
  if (bookId <= 43) return 'GOSPELS';
  if (bookId === 44) return 'ACTS';
  if (bookId <= 57) return 'PAUL';
  if (bookId <= 65) return 'GENERAL';
  return 'REVELATION';
}

function splitTextForSpeech(text: string, isCjk: boolean): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const maxLen = isCjk ? 55 : 135;
  if (trimmed.length <= maxLen) return [trimmed];

  const sentenceParts = trimmed
    .split(/(?<=[。！？.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const sentence of sentenceParts) {
    if (sentence.length <= maxLen) {
      chunks.push(sentence);
      continue;
    }
    const clauseParts = sentence
      .split(/(?<=[，、；：,;:])\s*/)
      .map((p) => p.trim())
      .filter(Boolean);

    let buf = '';
    for (const part of clauseParts) {
      if ((buf + (isCjk ? '' : ' ') + part).trim().length > maxLen && buf.length > 0) {
        chunks.push(buf.trim());
        buf = part;
      } else {
        buf = buf ? `${buf}${isCjk ? '' : ' '}${part}` : part;
      }
    }
    if (buf.trim()) chunks.push(buf.trim());
  }

  return chunks.length > 0 ? chunks : [trimmed];
}

function buildChapterSpeechChunks(
  bundle: LoadedChapterBundle,
  bookName: string,
  chapter: number,
  lang: SupportedLang,
  includeIntro = true
): ChapterSpeechChunk[] {
  const isCjk = lang === 'zh' || lang === 'zh-CN';
  const chunks: ChapterSpeechChunk[] = [];
  const firstVerseNum = bundle.scripture.verses[0]?.verse ?? 1;

  if (includeIntro) {
    const intro = isCjk
      ? `${bookName}第${chapter}章。`
      : `${bookName}, chapter ${chapter}.`;
    chunks.push({ text: intro, verse: firstVerseNum });
  }

  for (const v of bundle.scripture.verses) {
    for (const part of splitTextForSpeech(v.text, isCjk)) {
      chunks.push({ text: part, verse: v.verse });
    }
  }

  return chunks;
}

function buildChapterStudioPassages(
  bundle: LoadedChapterBundle,
  bookName: string,
  chapter: number,
  lang: SupportedLang,
  includeIntro = true
): ChapterStudioPassage[] {
  const isCjk = lang === 'zh' || lang === 'zh-CN';
  const verses = bundle.scripture.verses;
  if (verses.length === 0) return [];

  const passages: ChapterStudioPassage[] = [];
  const maxLen = isCjk ? 105 : 220;
  const firstVerse = verses[0];
  const intro = includeIntro
    ? isCjk
      ? `${bookName}第${chapter}章。`
      : `${bookName}, chapter ${chapter}. `
    : '';

  // Passage 0 stays short (intro + first verse) so initial studio audio starts fast on mobile
  passages.push({
    text: `${intro}${firstVerse.text}`.trim(),
    verseStart: firstVerse.verse,
    verseEnd: firstVerse.verse,
    displayWords: firstVerse.text,
  });

  let bufText = '';
  let bufWords = '';
  let startVerse = verses[1]?.verse ?? firstVerse.verse;
  let endVerse = startVerse;

  for (let i = 1; i < verses.length; i++) {
    const v = verses[i];
    const clean = v.text.trim();
    if (!clean) continue;

    const candidate = bufText ? `${bufText}${isCjk ? '' : ' '}${clean}` : clean;
    if (bufText && candidate.length > maxLen) {
      passages.push({
        text: bufText,
        verseStart: startVerse,
        verseEnd: endVerse,
        displayWords: bufWords,
      });
      bufText = clean;
      bufWords = clean;
      startVerse = v.verse;
      endVerse = v.verse;
    } else {
      bufText = candidate;
      bufWords = bufWords ? `${bufWords} ${clean}` : clean;
      if (!bufWords || startVerse > v.verse) startVerse = v.verse;
      if (bufText === clean) startVerse = v.verse;
      endVerse = v.verse;
    }
  }

  if (bufText) {
    passages.push({
      text: bufText,
      verseStart: startVerse,
      verseEnd: endVerse,
      displayWords: bufWords,
    });
  }

  return passages;
}

export function FlashcardFrontPage({
  lang,
  availableLangs = DEFAULT_UI_LANGS,
  onLangChange,
  isDarkMode,
  onToggleDarkMode,
  activeOsVoice,
  selectedVoiceURI = DEFAULT_STUDIO_VOICE_ID,
  onVoiceURIChange,
  playbackRate,
  bookmarks,
  isModalOpen,
  onToggleChapterBookmark,
  onOpenChapter,
}: FlashcardFrontPageProps) {
  const ui = getUiStrings(lang);

  // Default to New Testament ("new bible")
  const [scope, setScope] = useState<DeckScope>('NT');
  const [ntSection, setNtSection] = useState<NtSectionFilter>('ALL');
  const [selectedBookSlug, setSelectedBookSlug] = useState<string>('ALL');
  const [isShuffled, setIsShuffled] = useState<boolean>(false);
  const [shuffleSeed, setShuffleSeed] = useState<number>(1);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState<boolean>(false);
  const [failedArtKeys, setFailedArtKeys] = useState<Record<string, boolean>>({});
  const [showCaptions, setShowCaptions] = useState<boolean>(true);
  const [loadedBundles, setLoadedBundles] = useState<Record<string, LoadedChapterBundle>>({});

  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [speakingCardKey, setSpeakingCardKey] = useState<string | null>(null);
  const [activeSpokenVerse, setActiveSpokenVerse] = useState<number | undefined>(undefined);
  const [activeSpokenText, setActiveSpokenText] = useState<string>('');
  const [pausedPreviewByCard, setPausedPreviewByCard] = useState<
    Record<string, { verse: number; text: string }>
  >({});

  const feedRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const prefetchedUrlsRef = useRef<Set<string>>(new Set());
  const bundleCacheRef = useRef<Map<string, LoadedChapterBundle>>(new Map());
  const speechSessionRef = useRef<number>(0);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speechWatchdogRef = useRef<number | null>(null);
  const studioAbortRef = useRef<AbortController | null>(null);
  const pausedResumeByCardRef = useRef<Map<string, CardResumePosition>>(new Map());
  const currentPlaybackRef = useRef<{
    resumeKey: string;
    mode: 'studio' | 'os';
    voiceId: string;
    chunkIdx: number;
    currentTime: number;
    blobUrl?: string;
    verse: number;
    text: string;
  } | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const activeOsVoiceRef = useRef<SpeechSynthesisVoice | null | undefined>(activeOsVoice);
  activeOsVoiceRef.current = activeOsVoice;
  const selectedVoiceURIRef = useRef<string>(selectedVoiceURI);
  selectedVoiceURIRef.current = selectedVoiceURI;
  const playbackRateRef = useRef<number>(playbackRate);
  playbackRateRef.current = playbackRate;

  const bookmarkedChapterKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const bm of bookmarks) {
      keys.add(`${bm.bookSlug}_${bm.chapter}`);
    }
    return keys;
  }, [bookmarks]);

  const illustratedOtBookSlugs = useMemo(() => {
    const slugs = new Set<string>();
    for (const b of BIBLE_BOOKS) {
      if (b.testament !== 'OT') continue;
      for (let ch = 1; ch <= b.chapters; ch++) {
        if (CHAPTER_ARTWORK_MAP[`${b.slug}_${ch}`]) {
          slugs.add(b.slug);
          break;
        }
      }
    }
    return slugs;
  }, []);

  const booksInScope = useMemo(() => {
    return BIBLE_BOOKS.filter((b) => {
      if (scope === 'NT') {
        if (b.testament !== 'NT') return false;
        if (ntSection !== 'ALL' && getNtSection(b.id) !== ntSection) return false;
        return true;
      }
      if (scope === 'OT') {
        return b.testament === 'OT' && illustratedOtBookSlugs.has(b.slug);
      }
      if (scope === 'ALL') {
        return b.testament === 'NT' || illustratedOtBookSlugs.has(b.slug);
      }
      for (let ch = 1; ch <= b.chapters; ch++) {
        if (bookmarkedChapterKeys.has(`${b.slug}_${ch}`)) return true;
      }
      return false;
    });
  }, [scope, ntSection, illustratedOtBookSlugs, bookmarkedChapterKeys]);

  const orderedDeck = useMemo<ShortsCardItem[]>(() => {
    const cards: ShortsCardItem[] = [];
    for (const book of booksInScope) {
      if (selectedBookSlug !== 'ALL' && book.slug !== selectedBookSlug) continue;
      for (let ch = 1; ch <= book.chapters; ch++) {
        const key = `${book.slug}_${ch}`;
        const art = getChapterArtwork(book.slug, ch);

        if (scope === 'BOOKMARKED') {
          if (!bookmarkedChapterKeys.has(key)) continue;
        } else if (!art) {
          continue;
        }

        cards.push({
          key,
          bookId: book.id,
          bookSlug: book.slug,
          chapter: ch,
          chaptersInBook: book.chapters,
          testament: book.testament,
          artworkUrl: art?.url,
        });
      }
    }
    return cards;
  }, [booksInScope, selectedBookSlug, scope, bookmarkedChapterKeys]);

  const deck = useMemo<ShortsCardItem[]>(() => {
    if (!isShuffled || orderedDeck.length <= 1) return orderedDeck;
    const copy = [...orderedDeck];
    let state = (shuffleSeed * 1664525 + 1013904223) >>> 0;
    for (let i = copy.length - 1; i > 0; i--) {
      state = (state * 1664525 + 1013904223) >>> 0;
      const j = state % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [orderedDeck, isShuffled, shuffleSeed]);

  const safeIndex = deck.length > 0 ? Math.min(activeIndex, deck.length - 1) : 0;
  const activeCard = deck[safeIndex] ?? null;

  const stopSpeech = useCallback((preserveResume = true) => {
    speechSessionRef.current += 1;
    studioAbortRef.current?.abort();
    studioAbortRef.current = null;
    activeUtteranceRef.current = null;
    if (speechWatchdogRef.current !== null) {
      window.clearInterval(speechWatchdogRef.current);
      speechWatchdogRef.current = null;
    }

    const activePos = currentPlaybackRef.current;
    let pausedCurrentTime = activePos?.currentTime ?? 0;

    if (typeof window !== 'undefined') {
      const audioEl = getSharedStudioAudioElement();
      if (
        activePos?.mode === 'studio' &&
        Number.isFinite(audioEl.currentTime) &&
        audioEl.currentTime > 0
      ) {
        pausedCurrentTime = audioEl.currentTime;
      }
      audioEl.onended = null;
      audioEl.onerror = null;
      audioEl.ontimeupdate = null;
      audioEl.pause();
    }

    if (preserveResume && activePos) {
      pausedResumeByCardRef.current.set(activePos.resumeKey, {
        mode: activePos.mode,
        voiceId: activePos.voiceId,
        chunkIdx: activePos.chunkIdx,
        currentTime: activePos.mode === 'studio' ? pausedCurrentTime : 0,
        blobUrl: activePos.blobUrl,
        verse: activePos.verse,
        text: activePos.text,
      });
      setPausedPreviewByCard((prev) => ({
        ...prev,
        [activePos.resumeKey]: { verse: activePos.verse, text: activePos.text },
      }));
    } else if (!preserveResume && activePos) {
      pausedResumeByCardRef.current.delete(activePos.resumeKey);
      setPausedPreviewByCard((prev) => {
        if (!prev[activePos.resumeKey]) return prev;
        const next = { ...prev };
        delete next[activePos.resumeKey];
        return next;
      });
    }
    currentPlaybackRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    }
    setIsSpeaking(false);
    setSpeakingCardKey(null);
    setActiveSpokenVerse(undefined);
    setActiveSpokenText('');
  }, []);

  useEffect(() => {
    return () => stopSpeech(false);
  }, [stopSpeech]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    getSharedStudioAudioElement().playbackRate = Math.min(2, Math.max(0.5, playbackRate));
  }, [playbackRate]);

  // Safari / mobile SpeechSynthesis keep-alive while speaking a full chapter
  useEffect(() => {
    if (!isSpeaking || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const keepAlive = window.setInterval(() => {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }, 5000);
    return () => window.clearInterval(keepAlive);
  }, [isSpeaking]);

  // Screen Wake Lock during active chapter playback so mobile screen stays awake
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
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

    if (isSpeaking && document.visibilityState === 'visible' && navWake.wakeLock) {
      void navWake.wakeLock
        .request('screen')
        .then((sentinel) => {
          if (cancelled) {
            void sentinel.release().catch(() => undefined);
            return;
          }
          wakeLockRef.current = sentinel;
        })
        .catch(() => undefined);
    } else {
      void releaseCurrent();
    }

    return () => {
      cancelled = true;
      void releaseCurrent();
    };
  }, [isSpeaking]);

  // Reset scroll position when deck filters change
  const resetToTop = useCallback(() => {
    setActiveIndex(0);
    stopSpeech();
    if (feedRef.current) {
      feedRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [stopSpeech]);

  // Observe visible slide in snap feed
  useEffect(() => {
    const rootEl = feedRef.current;
    if (!rootEl || deck.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            const idxAttr = entry.target.getAttribute('data-slide-index');
            if (idxAttr !== null) {
              const parsed = Number.parseInt(idxAttr, 10);
              if (Number.isFinite(parsed)) {
                setActiveIndex(parsed);
              }
            }
          }
        }
      },
      { root: rootEl, threshold: 0.55 }
    );

    for (const el of slideRefs.current) {
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [deck]);

  // Preload active & neighboring chapter bundles (for synchronous iOS speech + words overlay) and artwork
  useEffect(() => {
    if (!activeCard) return;
    let cancelled = false;

    const candidateIndices = [safeIndex, safeIndex + 1, safeIndex - 1];
    for (const idx of candidateIndices) {
      if (idx < 0 || idx >= deck.length) continue;
      const target = deck[idx];
      if (!target) continue;

      if (target.artworkUrl && !prefetchedUrlsRef.current.has(target.artworkUrl)) {
        prefetchedUrlsRef.current.add(target.artworkUrl);
        const img = new window.Image();
        img.decoding = 'async';
        img.src = target.artworkUrl;
      }

      const cacheKey = `${target.bookSlug}_${target.chapter}_${lang}`;
      if (!bundleCacheRef.current.has(cacheKey)) {
        void loadChapterBundle(target.bookSlug, target.chapter, lang)
          .then((loaded) => {
            if (cancelled) return;
            bundleCacheRef.current.set(cacheKey, loaded);
            setLoadedBundles((prev) => (prev[cacheKey] ? prev : { ...prev, [cacheKey]: loaded }));
          })
          .catch(() => undefined);
      } else {
        const cached = bundleCacheRef.current.get(cacheKey)!;
        setLoadedBundles((prev) => (prev[cacheKey] ? prev : { ...prev, [cacheKey]: cached }));
      }
    }

    return () => {
      cancelled = true;
    };
  }, [safeIndex, activeCard, deck, lang]);

  // Stop speech cleanly when user scrolls to a different slide or changes language
  useEffect(() => {
    if (!activeCard) return;
    if (speakingCardKey && speakingCardKey !== activeCard.key) {
      stopSpeech();
    }
  }, [activeCard, speakingCardKey, stopSpeech]);

  useEffect(() => {
    stopSpeech();
  }, [lang, selectedVoiceURI, stopSpeech]);

  const goToIndex = useCallback(
    (nextIndex: number) => {
      if (deck.length === 0) return;
      const clamped = Math.max(0, Math.min(deck.length - 1, nextIndex));
      setActiveIndex(clamped);
      slideRefs.current[clamped]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [deck.length]
  );

  const speakChunkAt = useCallback(
    (
      chunks: ChapterSpeechChunk[],
      chunkIdx: number,
      session: number,
      cardLang: SupportedLang,
      cardKey: string
    ) => {
      if (speechWatchdogRef.current !== null) {
        window.clearInterval(speechWatchdogRef.current);
        speechWatchdogRef.current = null;
      }
      if (speechSessionRef.current !== session) return;
      if (
        typeof window === 'undefined' ||
        !('speechSynthesis' in window) ||
        typeof SpeechSynthesisUtterance === 'undefined'
      ) {
        setIsSpeaking(false);
        setSpeakingCardKey(null);
        return;
      }

      const resumeKey = `${cardKey}_${cardLang}`;
      const voiceId = selectedVoiceURIRef.current || OS_AUTO_VOICE_ID;
      if (chunkIdx >= chunks.length) {
        activeUtteranceRef.current = null;
        currentPlaybackRef.current = null;
        pausedResumeByCardRef.current.delete(resumeKey);
        setPausedPreviewByCard((prev) => {
          if (!prev[resumeKey]) return prev;
          const next = { ...prev };
          delete next[resumeKey];
          return next;
        });
        setIsSpeaking(false);
        setSpeakingCardKey(null);
        setActiveSpokenVerse(undefined);
        setActiveSpokenText('');
        return;
      }

      const chunk = chunks[chunkIdx];
      pausedResumeByCardRef.current.set(resumeKey, {
        mode: 'os',
        voiceId,
        chunkIdx,
        currentTime: 0,
        verse: chunk.verse,
        text: chunk.text,
      });
      currentPlaybackRef.current = {
        resumeKey,
        mode: 'os',
        voiceId,
        chunkIdx,
        currentTime: 0,
        verse: chunk.verse,
        text: chunk.text,
      };
      setActiveSpokenVerse(chunk.verse);
      setActiveSpokenText(chunk.text);

      const bcp47 = cardLang === 'zh' ? 'zh-TW' : cardLang === 'zh-CN' ? 'zh-CN' : 'en-US';
      const utterance = new SpeechSynthesisUtterance(chunk.text);
      activeUtteranceRef.current = utterance;

      const voice = activeOsVoiceRef.current;
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang || bcp47;
      } else {
        utterance.lang = bcp47;
      }
      utterance.rate = Math.min(2, Math.max(0.5, playbackRateRef.current));
      utterance.pitch = 1;
      utterance.volume = 1;

      let finished = false;
      let started = false;
      let retriedWithoutVoice = false;
      const queuedAt = Date.now();

      const advance = () => {
        if (finished || speechSessionRef.current !== session) return;
        finished = true;
        if (speechWatchdogRef.current !== null) {
          window.clearInterval(speechWatchdogRef.current);
          speechWatchdogRef.current = null;
        }
        speakChunkAt(chunks, chunkIdx + 1, session, cardLang, cardKey);
      };

      const retryWithoutExplicitVoice = () => {
        if (finished || retriedWithoutVoice || speechSessionRef.current !== session) return;
        retriedWithoutVoice = true;
        finished = true;
        if (speechWatchdogRef.current !== null) {
          window.clearInterval(speechWatchdogRef.current);
          speechWatchdogRef.current = null;
        }
        window.speechSynthesis.cancel();
        const retry = new SpeechSynthesisUtterance(chunk.text);
        activeUtteranceRef.current = retry;
        retry.lang = bcp47;
        retry.rate = Math.min(2, Math.max(0.5, playbackRateRef.current));
        retry.onend = () => {
          if (speechSessionRef.current !== session) return;
          speakChunkAt(chunks, chunkIdx + 1, session, cardLang, cardKey);
        };
        retry.onerror = () => {
          if (speechSessionRef.current !== session) return;
          activeUtteranceRef.current = null;
          setIsSpeaking(false);
          setSpeakingCardKey(null);
        };
        window.speechSynthesis.speak(retry);
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      };

      utterance.onstart = () => {
        if (speechSessionRef.current === session) {
          started = true;
        }
      };

      utterance.onend = () => {
        advance();
      };

      utterance.onerror = (ev) => {
        if (finished || speechSessionRef.current !== session) return;
        if (ev.error === 'interrupted' || ev.error === 'canceled') {
          finished = true;
          if (speechWatchdogRef.current !== null) {
            window.clearInterval(speechWatchdogRef.current);
            speechWatchdogRef.current = null;
          }
          activeUtteranceRef.current = null;
          setIsSpeaking(false);
          setSpeakingCardKey(null);
          return;
        }
        if (voice && !retriedWithoutVoice) {
          retryWithoutExplicitVoice();
          return;
        }
        finished = true;
        if (speechWatchdogRef.current !== null) {
          window.clearInterval(speechWatchdogRef.current);
          speechWatchdogRef.current = null;
        }
        activeUtteranceRef.current = null;
        setIsSpeaking(false);
        setSpeakingCardKey(null);
      };

      window.speechSynthesis.speak(utterance);
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      // Guard against iOS silently stalling when an OS voice isn't downloaded or Safari omits onend
      speechWatchdogRef.current = window.setInterval(() => {
        if (finished || speechSessionRef.current !== session) {
          if (speechWatchdogRef.current !== null) {
            window.clearInterval(speechWatchdogRef.current);
            speechWatchdogRef.current = null;
          }
          return;
        }
        const elapsed = Date.now() - queuedAt;
        const synthBusy = window.speechSynthesis.speaking || window.speechSynthesis.pending;
        if (!started && voice && !retriedWithoutVoice && elapsed > 1100) {
          retryWithoutExplicitVoice();
          return;
        }
        if (started && !synthBusy && !window.speechSynthesis.paused && elapsed > 800) {
          advance();
        }
      }, 900);
    },
    []
  );

  const playStudioPassageAt = useCallback(
    (
      passages: ChapterStudioPassage[],
      passageIdx: number,
      session: number,
      cardLang: SupportedLang,
      cardKey: string,
      voiceId: string,
      bundle: LoadedChapterBundle,
      bookName: string,
      chapter: number,
      resumeTimeSec = 0
    ) => {
      if (speechSessionRef.current !== session) return;
      const resumeKey = `${cardKey}_${cardLang}`;

      if (passageIdx >= passages.length) {
        currentPlaybackRef.current = null;
        pausedResumeByCardRef.current.delete(resumeKey);
        setPausedPreviewByCard((prev) => {
          if (!prev[resumeKey]) return prev;
          const next = { ...prev };
          delete next[resumeKey];
          return next;
        });
        setIsSpeaking(false);
        setSpeakingCardKey(null);
        setActiveSpokenVerse(undefined);
        setActiveSpokenText('');
        return;
      }

      const passage = passages[passageIdx];
      const studioVoiceName = getStudioVoiceName(voiceId);
      setActiveSpokenVerse(passage.verseStart);
      setActiveSpokenText(passage.displayWords);

      pausedResumeByCardRef.current.set(resumeKey, {
        mode: 'studio',
        voiceId,
        chunkIdx: passageIdx,
        currentTime: resumeTimeSec,
        verse: passage.verseStart,
        text: passage.displayWords,
      });
      currentPlaybackRef.current = {
        resumeKey,
        mode: 'studio',
        voiceId,
        chunkIdx: passageIdx,
        currentTime: resumeTimeSec,
        verse: passage.verseStart,
        text: passage.displayWords,
      };

      studioAbortRef.current?.abort();
      const controller = new AbortController();
      studioAbortRef.current = controller;

      // Prefetch upcoming passage so chapter playback flows seamlessly without gaps
      const nextPassage = passages[passageIdx + 1];
      if (nextPassage?.text) {
        void fetchStudioTtsWavUrl(nextPassage.text, studioVoiceName, cardLang).catch(
          () => undefined
        );
      }

      const fallbackToOsSpeech = () => {
        if (speechSessionRef.current !== session) return;
        const osChunks = buildChapterSpeechChunks(bundle, bookName, chapter, cardLang, passageIdx === 0);
        if (osChunks.length === 0) {
          setIsSpeaking(false);
          setSpeakingCardKey(null);
          return;
        }
        const matchIdx = osChunks.findIndex((c) => c.verse >= passage.verseStart);
        speakChunkAt(osChunks, matchIdx >= 0 ? matchIdx : 0, session, cardLang, cardKey);
      };

      void fetchStudioTtsWavUrl(passage.text, studioVoiceName, cardLang, controller.signal)
        .then(async (blobUrl) => {
          if (speechSessionRef.current !== session || controller.signal.aborted) return;

          const audioEl = getSharedStudioAudioElement();
          audioEl.onended = null;
          audioEl.onerror = null;
          audioEl.ontimeupdate = null;

          if (currentPlaybackRef.current) {
            currentPlaybackRef.current.blobUrl = blobUrl;
          }
          const savedPos = pausedResumeByCardRef.current.get(resumeKey);
          if (savedPos && savedPos.mode === 'studio' && savedPos.chunkIdx === passageIdx) {
            savedPos.blobUrl = blobUrl;
          }

          audioEl.src = blobUrl;
          audioEl.playbackRate = Math.min(2, Math.max(0.5, playbackRateRef.current));

          if (resumeTimeSec > 0.25) {
            const seekTarget = resumeTimeSec;
            const applySeek = () => {
              try {
                if (Number.isFinite(audioEl.duration) && seekTarget < audioEl.duration - 0.3) {
                  audioEl.currentTime = seekTarget;
                } else if (!Number.isFinite(audioEl.duration)) {
                  audioEl.currentTime = seekTarget;
                }
              } catch {
                // Ignore unseekable state
              }
            };
            if (audioEl.readyState >= 1) {
              applySeek();
            } else {
              audioEl.addEventListener('loadedmetadata', applySeek, { once: true });
            }
          }

          audioEl.ontimeupdate = () => {
            if (speechSessionRef.current !== session) return;
            if (currentPlaybackRef.current && currentPlaybackRef.current.resumeKey === resumeKey) {
              currentPlaybackRef.current.currentTime = audioEl.currentTime;
            }
          };

          audioEl.onended = () => {
            if (speechSessionRef.current !== session) return;
            playStudioPassageAt(
              passages,
              passageIdx + 1,
              session,
              cardLang,
              cardKey,
              voiceId,
              bundle,
              bookName,
              chapter,
              0
            );
          };

          audioEl.onerror = () => {
            if (speechSessionRef.current !== session) return;
            fallbackToOsSpeech();
          };

          await audioEl.play();
        })
        .catch((err) => {
          if (controller.signal.aborted || speechSessionRef.current !== session) return;
          if (err instanceof DOMException && err.name === 'AbortError') return;
          fallbackToOsSpeech();
        });
    },
    [speakChunkAt]
  );

  // Synchronous onClick entry point: unlocks iOS Safari HTML5 audio & SpeechSynthesis immediately
  const handleToggleAudio = useCallback(
    (targetCard?: ShortsCardItem) => {
      const card = targetCard ?? activeCard;
      if (!card) return;

      if (isSpeaking && speakingCardKey === card.key) {
        stopSpeech(true);
        return;
      }

      const voiceId = selectedVoiceURIRef.current || DEFAULT_STUDIO_VOICE_ID;
      const useStudio =
        isStudioVoiceId(voiceId) &&
        (typeof navigator === 'undefined' || navigator.onLine !== false);

      const cacheKey = `${card.bookSlug}_${card.chapter}_${lang}`;
      const resumeKey = `${card.key}_${lang}`;
      const savedResume = pausedResumeByCardRef.current.get(resumeKey);
      const cachedBundle = bundleCacheRef.current.get(cacheKey);
      const book = getBookBySlug(card.bookSlug);
      const bookName = book ? getBookName(book, lang) : card.bookSlug;

      if (useStudio) {
        const audioEl = getSharedStudioAudioElement();
        const canInstantResume = Boolean(
          savedResume &&
            savedResume.mode === 'studio' &&
            savedResume.voiceId === voiceId &&
            savedResume.blobUrl &&
            audioEl.src === savedResume.blobUrl &&
            cachedBundle
        );

        const session = ++speechSessionRef.current;
        studioAbortRef.current?.abort();
        studioAbortRef.current = null;
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
            window.speechSynthesis.cancel();
          }
        }

        setIsSpeaking(true);
        setSpeakingCardKey(card.key);

        if (canInstantResume && savedResume && cachedBundle) {
          const passages = buildChapterStudioPassages(
            cachedBundle,
            bookName,
            card.chapter,
            lang,
            true
          );
          const safeIdx =
            savedResume.chunkIdx >= 0 && savedResume.chunkIdx < passages.length
              ? savedResume.chunkIdx
              : 0;
          const passage = passages[safeIdx];
          if (passage) {
            setActiveSpokenVerse(passage.verseStart);
            setActiveSpokenText(passage.displayWords);
            currentPlaybackRef.current = {
              resumeKey,
              mode: 'studio',
              voiceId,
              chunkIdx: safeIdx,
              currentTime: savedResume.currentTime,
              blobUrl: savedResume.blobUrl,
              verse: passage.verseStart,
              text: passage.displayWords,
            };

            const nextPassage = passages[safeIdx + 1];
            if (nextPassage?.text) {
              void fetchStudioTtsWavUrl(
                nextPassage.text,
                getStudioVoiceName(voiceId),
                lang
              ).catch(() => undefined);
            }

            audioEl.playbackRate = Math.min(2, Math.max(0.5, playbackRateRef.current));
            audioEl.ontimeupdate = () => {
              if (speechSessionRef.current !== session) return;
              if (
                currentPlaybackRef.current &&
                currentPlaybackRef.current.resumeKey === resumeKey
              ) {
                currentPlaybackRef.current.currentTime = audioEl.currentTime;
              }
            };
            audioEl.onended = () => {
              if (speechSessionRef.current !== session) return;
              playStudioPassageAt(
                passages,
                safeIdx + 1,
                session,
                lang,
                card.key,
                voiceId,
                cachedBundle,
                bookName,
                card.chapter,
                0
              );
            };
            audioEl.onerror = () => {
              if (speechSessionRef.current !== session) return;
              playStudioPassageAt(
                passages,
                safeIdx,
                session,
                lang,
                card.key,
                voiceId,
                cachedBundle,
                bookName,
                card.chapter,
                0
              );
            };

            try {
              if (
                savedResume.currentTime > 0.1 &&
                (!Number.isFinite(audioEl.duration) ||
                  savedResume.currentTime < audioEl.duration - 0.25)
              ) {
                audioEl.currentTime = savedResume.currentTime;
              }
            } catch {
              // Ignore unseekable position
            }

            void audioEl.play().catch(() => {
              playStudioPassageAt(
                passages,
                safeIdx,
                session,
                lang,
                card.key,
                voiceId,
                cachedBundle,
                bookName,
                card.chapter,
                savedResume.currentTime
              );
            });
            return;
          }
        }

        // Synchronous tap-unlock so iOS Safari allows async WAV audio playback once /api/tts returns
        unlockAudioElementSync(audioEl);

        if (cachedBundle) {
          const passages = buildChapterStudioPassages(
            cachedBundle,
            bookName,
            card.chapter,
            lang,
            true
          );
          let startIdx = 0;
          let resumeTimeSec = 0;
          if (savedResume) {
            if (savedResume.mode === 'studio') {
              startIdx =
                savedResume.chunkIdx >= 0 && savedResume.chunkIdx < passages.length
                  ? savedResume.chunkIdx
                  : 0;
              resumeTimeSec = savedResume.currentTime;
            } else {
              const matched = passages.findIndex((p) => p.verseEnd >= savedResume.verse);
              startIdx = matched >= 0 ? matched : 0;
            }
          }
          playStudioPassageAt(
            passages,
            startIdx,
            session,
            lang,
            card.key,
            voiceId,
            cachedBundle,
            bookName,
            card.chapter,
            resumeTimeSec
          );
          return;
        }

        const introLabel = lang.startsWith('zh')
          ? `${bookName}第${card.chapter}章`
          : `${bookName} ${card.chapter}`;
        setActiveSpokenVerse(1);
        setActiveSpokenText(introLabel);

        void loadChapterBundle(card.bookSlug, card.chapter, lang)
          .then((bundle) => {
            bundleCacheRef.current.set(cacheKey, bundle);
            setLoadedBundles((prev) => (prev[cacheKey] ? prev : { ...prev, [cacheKey]: bundle }));
            if (speechSessionRef.current !== session) return;
            const passages = buildChapterStudioPassages(
              bundle,
              bookName,
              card.chapter,
              lang,
              true
            );
            playStudioPassageAt(
              passages,
              0,
              session,
              lang,
              card.key,
              voiceId,
              bundle,
              bookName,
              card.chapter,
              0
            );
          })
          .catch(() => {
            if (speechSessionRef.current === session) {
              setIsSpeaking(false);
              setSpeakingCardKey(null);
            }
          });
        return;
      }

      if (
        typeof window === 'undefined' ||
        !('speechSynthesis' in window) ||
        typeof SpeechSynthesisUtterance === 'undefined'
      ) {
        return;
      }

      const session = ++speechSessionRef.current;
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }

      setIsSpeaking(true);
      setSpeakingCardKey(card.key);

      if (cachedBundle) {
        const chunks = buildChapterSpeechChunks(cachedBundle, bookName, card.chapter, lang, true);
        let startIdx = 0;
        if (savedResume) {
          if (savedResume.mode === 'os') {
            startIdx =
              savedResume.chunkIdx >= 0 && savedResume.chunkIdx < chunks.length
                ? savedResume.chunkIdx
                : 0;
          } else {
            const matched = chunks.findIndex((c) => c.verse >= savedResume.verse);
            startIdx = matched >= 0 ? matched : 0;
          }
        }
        speakChunkAt(chunks, startIdx, session, lang, card.key);
        return;
      }

      // Cold-tap fallback: unlock iOS WebKit immediately by speaking chapter title synchronously,
      // while full chapter verses fetch in parallel and chain in onend.
      const introText = lang.startsWith('zh')
        ? `${bookName}第${card.chapter}章。`
        : `${bookName}, chapter ${card.chapter}.`;
      const bcp47 = lang === 'zh' ? 'zh-TW' : lang === 'zh-CN' ? 'zh-CN' : 'en-US';

      let loadedChunks: ChapterSpeechChunk[] | null = null;
      let introDone = false;

      setActiveSpokenVerse(1);
      setActiveSpokenText(introText);

      const introUtterance = new SpeechSynthesisUtterance(introText);
      activeUtteranceRef.current = introUtterance;
      const voice = activeOsVoiceRef.current;
      if (voice) {
        introUtterance.voice = voice;
        introUtterance.lang = voice.lang || bcp47;
      } else {
        introUtterance.lang = bcp47;
      }
      introUtterance.rate = Math.min(2, Math.max(0.5, playbackRateRef.current));

      introUtterance.onend = () => {
        if (speechSessionRef.current !== session) return;
        introDone = true;
        if (loadedChunks && loadedChunks.length > 0) {
          speakChunkAt(loadedChunks, 0, session, lang, card.key);
        }
      };

      introUtterance.onerror = () => {
        if (speechSessionRef.current !== session) return;
        activeUtteranceRef.current = null;
        setIsSpeaking(false);
        setSpeakingCardKey(null);
      };

      window.speechSynthesis.speak(introUtterance);
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      void loadChapterBundle(card.bookSlug, card.chapter, lang)
        .then((bundle) => {
          bundleCacheRef.current.set(cacheKey, bundle);
          setLoadedBundles((prev) => (prev[cacheKey] ? prev : { ...prev, [cacheKey]: bundle }));
          if (speechSessionRef.current !== session) return;
          const chunks = buildChapterSpeechChunks(bundle, bookName, card.chapter, lang, false);
          loadedChunks = chunks;
          if (introDone) {
            speakChunkAt(chunks, 0, session, lang, card.key);
          }
        })
        .catch(() => {
          if (speechSessionRef.current === session && introDone) {
            setIsSpeaking(false);
            setSpeakingCardKey(null);
          }
        });
    },
    [activeCard, isSpeaking, speakingCardKey, lang, playStudioPassageAt, speakChunkAt, stopSpeech]
  );

  // Keyboard navigation for Shorts feed
  useEffect(() => {
    if (isModalOpen || isFilterSheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'j') {
        e.preventDefault();
        goToIndex(safeIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'k') {
        e.preventDefault();
        goToIndex(safeIndex - 1);
      } else if (e.key === 'Enter' && activeCard) {
        if (tag === 'BUTTON' || tag === 'A') return;
        e.preventDefault();
        onOpenChapter(activeCard.bookSlug, activeCard.chapter);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen, isFilterSheetOpen, safeIndex, goToIndex, activeCard, onOpenChapter]);

  const visibleLanguages = SUPPORTED_LANGUAGES.filter(
    (opt) => availableLangs.includes(opt.code) || opt.code === lang
  );

  return (
    <div className="relative h-[calc(100dvh-3.5rem)] w-full overflow-hidden bg-[#100e0d] text-white select-none">
      {/* Top Bar Inside Shorts Viewport: Testament Quick Switch + Words Overlay Toggle */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 sm:left-6 sm:right-6 z-20 flex items-center justify-between gap-2">
        <div
          role="group"
          aria-label={ui.flashcards.eyebrow}
          className="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-xl bg-black/50 backdrop-blur-md border border-white/15"
        >
          {(
            [
              { id: 'NT', label: ui.flashcards.scopeNew },
              { id: 'OT', label: ui.flashcards.scopeOld },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setScope(tab.id);
                setSelectedBookSlug('ALL');
                setNtSection('ALL');
                resetToTop();
              }}
              className={`min-h-[36px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                scope === tab.id
                  ? 'bg-white text-[#1a1614] font-semibold'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowCaptions((v) => !v)}
          aria-pressed={showCaptions}
          aria-label={ui.flashcards.shortsCaptionsButton}
          className={`pointer-events-auto inline-flex items-center gap-1.5 min-h-[36px] px-3 text-xs font-medium rounded-xl backdrop-blur-md border transition-colors whitespace-nowrap shrink-0 ${
            showCaptions
              ? 'bg-white/95 text-[#1a1614] border-white'
              : 'bg-black/50 text-white/85 border-white/15 hover:text-white'
          }`}
        >
          <Captions className="w-4 h-4" />
          <span>{ui.flashcards.shortsCaptionsButton}</span>
        </button>
      </div>

      {/* Empty Deck Fallback */}
      {deck.length === 0 ? (
        <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center space-y-4">
          <BookOpen className="w-9 h-9 text-white/60" />
          <div className="space-y-1">
            <h1 className="font-display text-xl font-semibold text-white">
              {ui.flashcards.emptyDeckTitle}
            </h1>
            <p className="text-xs text-white/70 max-w-sm mx-auto">
              {ui.flashcards.emptyDeckHint}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setScope('NT');
              setSelectedBookSlug('ALL');
              setNtSection('ALL');
              resetToTop();
            }}
            className="min-h-[44px] px-5 text-xs font-semibold bg-white text-[#1a1614] rounded-xl hover:bg-white/90 transition-colors"
          >
            {ui.flashcards.resetFiltersButton}
          </button>
        </div>
      ) : (
        /* Vertical TikTok / YouTube Shorts Snap Feed */
        <div
          ref={feedRef}
          className="h-full w-full overflow-y-auto snap-y snap-mandatory no-scrollbar scroll-smooth"
        >
          {deck.map((card, idx) => {
            const book = getBookBySlug(card.bookSlug);
            const bookName = book ? getBookName(book, lang) : card.bookSlug;
            const reference = `${bookName} ${card.chapter}`;
            const isNearActive = Math.abs(idx - safeIndex) <= 3;
            const isBookmarked = bookmarkedChapterKeys.has(card.key);
            const isThisSpeaking = isSpeaking && speakingCardKey === card.key;

            const bundle = loadedBundles[`${card.bookSlug}_${card.chapter}_${lang}`];
            const verses = bundle?.scripture.verses ?? [];
            const totalVerses = verses.length;
            const firstVerse = verses[0];
            const resumeKey = `${card.key}_${lang}`;
            const pausedPreview = pausedPreviewByCard[resumeKey];
            const hasPausedResume = !isThisSpeaking && Boolean(pausedPreview);
            const overlayVerseNum = isThisSpeaking
              ? activeSpokenVerse ?? firstVerse?.verse ?? 1
              : pausedPreview?.verse ?? firstVerse?.verse;
            const overlayWords = isThisSpeaking
              ? activeSpokenText || firstVerse?.text || ''
              : pausedPreview?.text ?? firstVerse?.text ?? '';

            return (
              <section
                key={card.key}
                ref={(el) => {
                  slideRefs.current[idx] = el as HTMLDivElement | null;
                }}
                data-slide-index={idx}
                className="relative h-[calc(100dvh-3.5rem)] w-full snap-start snap-always flex items-center justify-center overflow-hidden bg-[#100e0d]"
              >
                {/* Ambient Edge-to-Edge Backdrop Matched to Painting */}
                {isNearActive && card.artworkUrl && !failedArtKeys[card.key] && (
                  <img
                    src={card.artworkUrl}
                    alt=""
                    aria-hidden="true"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-125 blur-2xl brightness-[0.38]"
                  />
                )}

                {/* Tap-to-Open Full Detail Page Hit Area + Words Overlay on Artwork */}
                <button
                  type="button"
                  onClick={() => onOpenChapter(card.bookSlug, card.chapter)}
                  aria-label={`${reference} — ${ui.flashcards.openChapter}`}
                  className="group relative z-10 w-full h-full flex flex-col items-center justify-center px-0 sm:px-16 lg:px-24 py-14 focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                >
                  <div className="relative w-full max-w-[960px] aspect-[16/9] sm:rounded-2xl overflow-hidden shadow-2xl ring-1 ring-white/15 bg-[#1a1614]">
                    {isNearActive && card.artworkUrl && !failedArtKeys[card.key] ? (
                      <img
                        src={card.artworkUrl}
                        alt={reference}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedArtKeys((prev) => ({ ...prev, [card.key]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-white/75">
                        <BookOpen className="w-8 h-8" />
                        <span className="font-display text-lg font-semibold">{reference}</span>
                      </div>
                    )}

                    {/* Desktop / Tablet Words Overlay directly over lower edge of painting */}
                    {showCaptions && overlayWords && (
                      <div className="hidden sm:block pointer-events-none absolute inset-x-4 bottom-4 z-10 text-left">
                        <div className="max-w-2xl bg-black/65 backdrop-blur-md border border-white/15 rounded-xl px-4 py-2.5 shadow-lg">
                          <div className="flex items-center gap-2 text-[11px] font-medium text-white/75 mb-0.5 tabular-nums">
                            {isThisSpeaking && (
                              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            )}
                            <span>
                              {reference}
                              {overlayVerseNum ? `:${overlayVerseNum}` : ''}
                            </span>
                            {totalVerses > 0 && isThisSpeaking && (
                              <span>
                                · {overlayVerseNum ?? 1} / {totalVerses}
                              </span>
                            )}
                          </div>
                          <p className="text-sm leading-snug text-white line-clamp-3">
                            {overlayWords}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Mobile Words Overlay anchored cleanly over/below painting, clearing right thumb rail */}
                  {showCaptions && overlayWords && (
                    <div className="sm:hidden pointer-events-none relative z-10 w-full pl-3 pr-20 -mt-5 text-left">
                      <div className="bg-black/70 backdrop-blur-md border border-white/15 rounded-xl px-3.5 py-2.5 shadow-lg">
                        <div className="flex items-center gap-2 text-[11px] font-medium text-white/75 mb-0.5 tabular-nums">
                          {isThisSpeaking && (
                            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                          )}
                          <span>
                            {reference}
                            {overlayVerseNum ? `:${overlayVerseNum}` : ''}
                          </span>
                          {totalVerses > 0 && isThisSpeaking && (
                            <span>
                              · {overlayVerseNum ?? 1} / {totalVerses}
                            </span>
                          )}
                        </div>
                        <p className="text-[13px] leading-snug text-white line-clamp-3">
                          {overlayWords}
                        </p>
                      </div>
                    </div>
                  )}
                </button>

                {/* Subtle Bottom Scrim for Minimal Reference Label */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/85 via-black/35 to-transparent z-10"
                />

                {/* Minimal Bottom-Left Reference Overlay */}
                <div className="pointer-events-none absolute bottom-5 left-4 sm:left-8 right-20 z-20 space-y-0.5 text-left">
                  <h2 className="font-display text-xl sm:text-3xl font-semibold text-white tracking-wide drop-shadow">
                    {reference}
                  </h2>
                  <p className="text-xs text-white/75 tabular-nums">
                    {card.testament === 'NT' ? ui.flashcards.scopeNew : ui.flashcards.scopeOld}
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span>
                      {idx + 1} / {deck.length}
                    </span>
                  </p>
                </div>

                {/* Right-Side Thumb-Zone Action Rail (TikTok / Shorts Ergonomics, >= 44px Hitboxes) */}
                <div className="absolute right-3 sm:right-6 bottom-6 sm:bottom-8 z-20 flex flex-col items-center gap-3">
                  {/* Step Up (Prev) */}
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      goToIndex(idx - 1);
                    }}
                    aria-label={ui.flashcards.shortsPrevAria}
                    className="hidden sm:inline-flex items-center justify-center w-11 h-11 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-white hover:bg-black/70 disabled:opacity-30 transition-colors"
                  >
                    <ChevronUp className="w-5 h-5" />
                  </button>

                  {/* Listen / Stop / Resume Full Chapter Audio */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleAudio(card);
                    }}
                    aria-pressed={isThisSpeaking}
                    aria-label={
                      isThisSpeaking
                        ? ui.flashcards.shortsStopButton
                        : hasPausedResume
                        ? ui.flashcards.shortsResumeButton
                        : ui.flashcards.shortsAudioButton
                    }
                    className="flex flex-col items-center gap-1 group"
                  >
                    <span
                      className={`inline-flex items-center justify-center w-12 h-12 rounded-full backdrop-blur-md border transition-colors ${
                        isThisSpeaking
                          ? 'bg-white text-[#1a1614] border-white'
                          : 'bg-black/45 border-white/15 text-white group-hover:bg-black/70'
                      }`}
                    >
                      {isThisSpeaking ? (
                        <Square className="w-4 h-4 fill-current" />
                      ) : hasPausedResume ? (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      ) : (
                        <Volume2 className="w-5 h-5" />
                      )}
                    </span>
                    <span className="text-[11px] font-medium text-white/90 drop-shadow">
                      {isThisSpeaking
                        ? ui.flashcards.shortsStopButton
                        : hasPausedResume
                        ? ui.flashcards.shortsResumeButton
                        : ui.flashcards.shortsAudioButton}
                    </span>
                  </button>

                  {/* Bookmark / Save */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleChapterBookmark(card.bookSlug, card.chapter);
                    }}
                    aria-pressed={isBookmarked}
                    aria-label={
                      isBookmarked ? ui.flashcards.shortsSavedButton : ui.flashcards.shortsSaveButton
                    }
                    className="flex flex-col items-center gap-1 group"
                  >
                    <span
                      className={`inline-flex items-center justify-center w-12 h-12 rounded-full backdrop-blur-md border transition-colors ${
                        isBookmarked
                          ? 'bg-white text-[#1a1614] border-white'
                          : 'bg-black/45 border-white/15 text-white group-hover:bg-black/70'
                      }`}
                    >
                      <Bookmark className={`w-5 h-5 ${isBookmarked ? 'fill-current' : ''}`} />
                    </span>
                    <span className="text-[11px] font-medium text-white/90 drop-shadow">
                      {isBookmarked ? ui.flashcards.shortsSavedButton : ui.flashcards.shortsSaveButton}
                    </span>
                  </button>

                  {/* Shuffle Deck */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isShuffled) {
                        setIsShuffled(false);
                      } else {
                        setIsShuffled(true);
                        setShuffleSeed((s) => s + 1);
                      }
                      resetToTop();
                    }}
                    aria-pressed={isShuffled}
                    aria-label={ui.flashcards.shuffleLabel}
                    className="flex flex-col items-center gap-1 group"
                  >
                    <span
                      className={`inline-flex items-center justify-center w-12 h-12 rounded-full backdrop-blur-md border transition-colors ${
                        isShuffled
                          ? 'bg-white text-[#1a1614] border-white'
                          : 'bg-black/45 border-white/15 text-white group-hover:bg-black/70'
                      }`}
                    >
                      <Shuffle className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-medium text-white/90 drop-shadow">
                      {ui.flashcards.shuffleLabel}
                    </span>
                  </button>

                  {/* Deck / Language Sheet */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsFilterSheetOpen(true);
                    }}
                    aria-label={ui.flashcards.shortsDeckButton}
                    className="flex flex-col items-center gap-1 group"
                  >
                    <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-white group-hover:bg-black/70 transition-colors">
                      <SlidersHorizontal className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-medium text-white/90 drop-shadow">
                      {ui.flashcards.shortsDeckButton}
                    </span>
                  </button>

                  {/* Enter Detail Page */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenChapter(card.bookSlug, card.chapter);
                    }}
                    aria-label={ui.flashcards.openChapter}
                    className="flex flex-col items-center gap-1 group"
                  >
                    <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-white text-[#1a1614] border border-white shadow-lg group-hover:scale-105 transition-transform">
                      <ArrowUpRight className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-medium text-white/90 drop-shadow">
                      {ui.flashcards.shortsOpenDetailButton}
                    </span>
                  </button>

                  {/* Step Down (Next) */}
                  <button
                    type="button"
                    disabled={idx >= deck.length - 1}
                    onClick={(e) => {
                      e.stopPropagation();
                      goToIndex(idx + 1);
                    }}
                    aria-label={ui.flashcards.shortsNextAria}
                    className="hidden sm:inline-flex items-center justify-center w-11 h-11 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-white hover:bg-black/70 disabled:opacity-30 transition-colors"
                  >
                    <ChevronDown className="w-5 h-5" />
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Mobile Bottom Sheet / Desktop Modal for Deck, Language & Display */}
      {isFilterSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setIsFilterSheetOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="shorts-filter-title"
            className="relative z-10 w-full sm:max-w-md bg-white dark:bg-[#1c1917] text-bible-900 dark:text-[#f3ece6] rounded-t-3xl sm:rounded-2xl border border-bible-200 dark:border-[#362e29] p-5 sm:p-6 space-y-5 max-h-[85dvh] overflow-y-auto"
          >
            <div className="w-10 h-1.5 bg-bible-200 dark:bg-[#3d342e] rounded-full mx-auto sm:hidden" />

            <div className="flex items-center justify-between gap-3">
              <h2
                id="shorts-filter-title"
                className="font-display text-lg font-semibold text-bible-900 dark:text-[#f3ece6]"
              >
                {ui.flashcards.shortsFilterTitle}
              </h2>
              <button
                type="button"
                onClick={() => setIsFilterSheetOpen(false)}
                aria-label={ui.flashcards.shortsCloseFilterAria}
                className="inline-flex items-center justify-center w-11 h-11 rounded-full text-bible-700 dark:text-[#c7b5a8] hover:bg-bible-100 dark:hover:bg-[#2d2723]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scope */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-bible-500 dark:text-[#9c897c]">
                {ui.flashcards.eyebrow}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'NT', label: ui.flashcards.scopeNew },
                    { id: 'OT', label: ui.flashcards.scopeOld },
                    { id: 'ALL', label: ui.flashcards.scopeAll },
                    { id: 'BOOKMARKED', label: ui.flashcards.scopeBookmarked },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setScope(tab.id);
                      setSelectedBookSlug('ALL');
                      setNtSection('ALL');
                      resetToTop();
                    }}
                    className={`min-h-[44px] px-3 text-xs font-medium rounded-xl border transition-colors ${
                      scope === tab.id
                        ? 'bg-bible-800 border-bible-800 dark:bg-[#7c5c4c] dark:border-[#7c5c4c] text-white'
                        : 'bg-[#FAFAF9] dark:bg-[#241f1c] border-bible-200 dark:border-[#362e29] text-bible-800 dark:text-[#e3d7cd]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* NT Section */}
            {scope === 'NT' && (
              <div className="space-y-2">
                <label className="block text-xs font-medium text-bible-500 dark:text-[#9c897c]">
                  {ui.flashcards.sectionAllNT}
                  <select
                    value={ntSection}
                    onChange={(e) => {
                      setNtSection(e.target.value as NtSectionFilter);
                      setSelectedBookSlug('ALL');
                      resetToTop();
                    }}
                    className="mt-1.5 w-full h-11 px-3 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-[#FAFAF9] dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-xl"
                  >
                    <option value="ALL">{ui.flashcards.sectionAllNT}</option>
                    <option value="GOSPELS">{ui.flashcards.sectionGospels}</option>
                    <option value="ACTS">{ui.flashcards.sectionActs}</option>
                    <option value="PAUL">{ui.flashcards.sectionPaul}</option>
                    <option value="GENERAL">{ui.flashcards.sectionGeneral}</option>
                    <option value="REVELATION">{ui.flashcards.sectionRevelation}</option>
                  </select>
                </label>
              </div>
            )}

            {/* Specific Book */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-bible-500 dark:text-[#9c897c]">
                {ui.galleryAllBooks}
                <select
                  value={selectedBookSlug}
                  onChange={(e) => {
                    setSelectedBookSlug(e.target.value);
                    resetToTop();
                  }}
                  className="mt-1.5 w-full h-11 px-3 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-[#FAFAF9] dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-xl"
                >
                  <option value="ALL">
                    {scope === 'NT' ? ui.flashcards.sectionAllNT : ui.galleryAllBooks}
                  </option>
                  {booksInScope.map((book) => (
                    <option key={book.slug} value={book.slug}>
                      {getBookName(book, lang)} ({book.chapters})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Voice Selector (Shared Studio Voice & Offline Device Voice) */}
            {onVoiceURIChange && (
              <div className="space-y-2 pt-1 border-t border-bible-200/80 dark:border-[#362e29]">
                <label className="block text-xs font-medium text-bible-500 dark:text-[#9c897c]">
                  {ui.voiceLabel}
                  <select
                    value={
                      isStudioVoiceId(selectedVoiceURI) || selectedVoiceURI === OS_AUTO_VOICE_ID
                        ? selectedVoiceURI
                        : DEFAULT_STUDIO_VOICE_ID
                    }
                    onChange={(e) => onVoiceURIChange(e.target.value)}
                    aria-label={ui.voicePickerAria}
                    className="mt-1.5 w-full h-11 px-3 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-[#FAFAF9] dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-xl"
                  >
                    <optgroup label={ui.studioVoiceGroupLabel}>
                      {STUDIO_VOICES.map((name) => (
                        <option key={name} value={`studio:${name}`}>
                          {ui.studioVoiceOptionLabel(name)}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label={ui.deviceVoiceGroupLabel}>
                      <option value={OS_AUTO_VOICE_ID}>{ui.voicePickerAuto}</option>
                    </optgroup>
                  </select>
                </label>
              </div>
            )}

            {/* Language & Theme */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-bible-200/80 dark:border-[#362e29]">
              <label className="block text-xs font-medium text-bible-500 dark:text-[#9c897c]">
                {ui.languageLabel}
                <select
                  value={lang}
                  onChange={(e) => onLangChange(e.target.value as SupportedLang)}
                  className="mt-1.5 w-full h-11 px-3 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-[#FAFAF9] dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-xl"
                >
                  {visibleLanguages.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.nativeLabel}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-bible-500 dark:text-[#9c897c]">
                  {isDarkMode ? ui.themeDarkLabel : ui.themeLightLabel}
                </span>
                <button
                  type="button"
                  onClick={onToggleDarkMode}
                  className="w-full h-11 px-3 inline-flex items-center justify-center gap-2 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-[#FAFAF9] dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-xl"
                >
                  {isDarkMode ? (
                    <>
                      <Sun className="w-4 h-4 text-amber-400" />
                      <span>{ui.themeLightLabel}</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-4 h-4 text-bible-700" />
                      <span>{ui.themeDarkLabel}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
