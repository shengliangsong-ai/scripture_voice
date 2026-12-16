import {
  ArrowRight,
  Book,
  BookOpen,
  BookOpenText,
  Bookmark,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Compass,
  Highlighter,
  Image as ImageIcon,
  Layers,
  Library,
  List,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  Search,
  Square,
  StickyNote,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  BIBLE_BOOKS,
  BIBLE_COVER_ARTWORK,
  getAdjacentChapter,
  getBookBySlug,
  getBookName,
  getLanguageOption,
} from '../data/bibleBooks';
import { getUiStrings } from '../data/uiStrings';
import { LoadedChapterBundle, loadChapterBundle } from '../services/offlineDataService';
import {
  BibleVerse,
  HighlightColor,
  LastSessionState,
  ReaderFontSize,
  SupportedLang,
  VerseHighlight,
  VerseNote,
} from '../types/scripture';
import { useAccessibleDialog } from '../hooks/useAccessibleDialog';
import { useArtworkCaptions } from '../utils/artworkCaptions';
import {
  findFittingPrefixLength,
  getTextSplitBoundaries,
} from '../utils/bookPagination';
import {
  OS_AUTO_VOICE_ID,
  isAutoOsVoice,
  isIosDevice,
  isStandalonePwa,
} from '../utils/speechVoices';
import {
  EXIT_REVEAL_CLICK_GUARD_MS,
  canAttemptFullscreenToggle,
  canRequestElementFullscreen,
  exitDocumentFullscreen,
  getFullscreenElement,
  requestElementFullscreen,
  shouldSyncNativeFullscreenExit,
  shouldUseNativeFullscreen,
} from '../utils/fullscreenState';
import { SearchBar } from './SearchBar';

export type BookPaperTheme = 'parchment' | 'linen' | 'night';

interface BibleBookViewProps {
  bundle: LoadedChapterBundle | null;
  secondaryBundle?: LoadedChapterBundle | null;
  lang: SupportedLang;
  chineseScript: 'zh-CN' | 'zh';
  isBilingual: boolean;
  onToggleBilingual: () => void;
  onTogglePrimaryLang: () => void;
  onToggleChineseScript: () => void;
  activeBookSlug: string;
  activeChapter: number;
  highlightVerse?: number;
  fontSize: ReaderFontSize;
  onFontSizeChange: (size: ReaderFontSize) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  bookmarkedVerses: Set<number>;
  onToggleChapterBookmark: (bookSlug: string, chapter: number) => void;
  onToggleBookmarkVerse: (verse: { verse: number; text: string }) => void;
  verseHighlights: Record<number, VerseHighlight>;
  onSetVerseHighlight: (
    verse: { verse: number; text: string },
    color: HighlightColor | null
  ) => void;
  verseNotes: Record<number, VerseNote>;
  onSaveVerseNote: (verse: { verse: number; text: string }, note: string) => void;
  onDeleteVerseNote: (verseNumber: number) => void;
  activeSpokenVerse?: number;
  isAudioPlaying?: boolean;
  isAudioActive?: boolean;
  onPlayPodcast: (startVerse?: number) => void;
  onTogglePlayAudio: () => void;
  onSelectChapter: (bookSlug: string, chapter: number) => void;
  onJumpToPassage?: (bookSlug: string, chapter: number, verse?: number) => void;
  initialBookPage?: { bookSlug: string; chapter: number; page: number; nonce: number } | null;
  bookResumeNotice?: { bookSlug: string; chapter: number; page: number; reference: string } | null;
  onDismissBookResumeNotice?: () => void;
  resumeCandidate?: LastSessionState | null;
  onResumeSession?: (target: LastSessionState) => void;
  onDismissResumeCandidate?: () => void;
  onBookPageChange?: (bookSlug: string, chapter: number, pageIndex: number) => void;
  osVoices?: SpeechSynthesisVoice[];
  selectedVoiceURI?: string;
  autoVoiceName?: string;
  onVoiceURIChange?: (voiceURI: string) => void;
  onOpenFlashcards: () => void;
  onOpenStudyReader: () => void;
  onOpenIndex: () => void;
  onOpenGallery: () => void;
  onOpenReadingPlans: () => void;
  onOpenHistory: () => void;
  libraryCount?: number;
  isModalOpen?: boolean;
}

interface BookPageVerse extends BibleVerse {
  key: string;
  isContinuation?: boolean;
  hideMetaOnSplit?: boolean;
  primaryHiddenCompOnly?: boolean;
  compTextOverride?: string;
}

interface BookPageData {
  id: string;
  pageNumber: number;
  isOpener: boolean;
  verses: BookPageVerse[];
  hasColophon: boolean;
}

interface FlipAnimationState {
  direction: 'next' | 'prev';
  progress: number; // 0 to 1
  isDragging: boolean;
  fromSpread: number;
  targetSpread: number;
  crossChapter?: 'next' | 'prev' | null;
}

const BOOK_PREFS_KEY = 'scripture_voice_book_prefs_v1';

interface StoredBookPrefs {
  paperTheme?: BookPaperTheme;
  preferSpread?: boolean;
  soundEnabled?: boolean;
}

function readBookPrefs(): StoredBookPrefs {
  try {
    const raw = localStorage.getItem(BOOK_PREFS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as StoredBookPrefs;
  } catch {
    return {};
  }
}

const FONT_SIZE_CLASS_MAP: Record<ReaderFontSize, { en: string; cjk: string; sub: string }> = {
  sm: {
    en: 'text-[14px] leading-[1.68]',
    cjk: 'text-[15px] leading-[1.78]',
    sub: 'text-[12.5px] leading-[1.55]',
  },
  md: {
    en: 'text-[15.5px] leading-[1.72]',
    cjk: 'text-[16.5px] leading-[1.82]',
    sub: 'text-[13.5px] leading-[1.6]',
  },
  lg: {
    en: 'text-[17.5px] leading-[1.78]',
    cjk: 'text-[18.5px] leading-[1.88]',
    sub: 'text-[15px] leading-[1.65]',
  },
};

const PAPER_THEME_STYLES: Record<
  BookPaperTheme,
  {
    deskBg: string;
    pageBg: string;
    pageSecondaryBg: string;
    textMain: string;
    textMuted: string;
    textVerseNum: string;
    hairline: string;
    headerText: string;
    dropCap: string;
    activeVerseBg: string;
    bookmarkFill: string;
  }
> = {
  parchment: {
    deskBg: 'bg-[#ede5d8] dark:bg-[#191512]',
    pageBg: 'bg-[#fbf6ea]',
    pageSecondaryBg: 'bg-[#f6efe0]',
    textMain: 'text-[#2b211a]',
    textMuted: 'text-[#6e5c4d]',
    textVerseNum: 'text-[#925f38]',
    hairline: 'border-[#dfd3be]',
    headerText: 'text-[#877362]',
    dropCap: 'text-[#7c4728]',
    activeVerseBg: 'bg-amber-200/45',
    bookmarkFill: 'bg-[#992b2b]',
  },
  linen: {
    deskBg: 'bg-[#eceae4] dark:bg-[#191512]',
    pageBg: 'bg-[#fffdf9]',
    pageSecondaryBg: 'bg-[#f8f5ee]',
    textMain: 'text-[#1c1917]',
    textMuted: 'text-[#645d56]',
    textVerseNum: 'text-[#8b5733]',
    hairline: 'border-[#e5dfd4]',
    headerText: 'text-[#78716c]',
    dropCap: 'text-[#724227]',
    activeVerseBg: 'bg-amber-100/75',
    bookmarkFill: 'bg-[#a02f2f]',
  },
  night: {
    deskBg: 'bg-[#120e0c]',
    pageBg: 'bg-[#1f1916]',
    pageSecondaryBg: 'bg-[#1a1512]',
    textMain: 'text-[#ede3d7]',
    textMuted: 'text-[#a99889]',
    textVerseNum: 'text-[#d9a679]',
    hairline: 'border-[#382e28]',
    headerText: 'text-[#9c897a]',
    dropCap: 'text-[#e5b586]',
    activeVerseBg: 'bg-amber-500/20',
    bookmarkFill: 'bg-[#b33a3a]',
  },
};

const HIGHLIGHT_INLINE_BG: Record<BookPaperTheme, Record<'amber' | 'sage' | 'sky', string>> = {
  parchment: {
    amber: 'bg-amber-200/55',
    sage: 'bg-emerald-200/45',
    sky: 'bg-sky-200/45',
  },
  linen: {
    amber: 'bg-amber-100/85',
    sage: 'bg-emerald-100/75',
    sky: 'bg-sky-100/75',
  },
  night: {
    amber: 'bg-amber-600/25',
    sage: 'bg-emerald-600/25',
    sky: 'bg-sky-600/25',
  },
};

// Gentle procedural paper-rustle sound via Web Audio API (no external audio assets)
function playPaperFlipSound(audioCtxRef: { current: AudioContext | null }) {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const duration = 0.22;
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Soft pink-ish filtered noise with gentle paper envelope
      lastOut = (lastOut + 0.08 * white) / 1.08;
      const t = i / length;
      const env = Math.sin(Math.PI * t) * Math.pow(1 - t, 0.45);
      data[i] = (lastOut * 2.4 + white * 0.35) * env;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(2500, ctx.currentTime + duration * 0.7);
    filter.Q.value = 0.9;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.055, ctx.currentTime + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  } catch {
    // Ignore audio context restrictions gracefully
  }
}

export function BibleBookView({
  bundle,
  secondaryBundle,
  lang,
  chineseScript,
  isBilingual,
  onToggleBilingual,
  onTogglePrimaryLang,
  onToggleChineseScript,
  activeBookSlug,
  activeChapter,
  highlightVerse,
  fontSize,
  onFontSizeChange,
  isDarkMode,
  onToggleDarkMode,
  bookmarkedVerses,
  onToggleChapterBookmark,
  onToggleBookmarkVerse,
  verseHighlights,
  onSetVerseHighlight,
  verseNotes,
  onSaveVerseNote,
  onDeleteVerseNote,
  activeSpokenVerse,
  isAudioPlaying = false,
  isAudioActive = false,
  onPlayPodcast,
  onTogglePlayAudio,
  onSelectChapter,
  onJumpToPassage,
  initialBookPage,
  bookResumeNotice,
  onDismissBookResumeNotice,
  resumeCandidate,
  onResumeSession,
  onDismissResumeCandidate,
  onBookPageChange,
  osVoices = [],
  selectedVoiceURI = OS_AUTO_VOICE_ID,
  autoVoiceName,
  onVoiceURIChange,
  onOpenFlashcards,
  onOpenStudyReader,
  onOpenIndex,
  onOpenGallery,
  onOpenReadingPlans,
  onOpenHistory,
  libraryCount = 0,
  isModalOpen = false,
}: BibleBookViewProps) {
  const ui = getUiStrings(lang);
  const artworkCaptions = useArtworkCaptions(lang);
  const storedPrefs = useMemo(() => readBookPrefs(), []);

  const [paperTheme, setPaperTheme] = useState<BookPaperTheme>(() => {
    if (isDarkMode) return 'night';
    if (storedPrefs.paperTheme === 'linen' || storedPrefs.paperTheme === 'parchment') {
      return storedPrefs.paperTheme;
    }
    return 'parchment';
  });
  const [preferSpread, setPreferSpread] = useState<boolean>(
    () => storedPrefs.preferSpread ?? true
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    () => storedPrefs.soundEnabled ?? true
  );
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1200
  );
  const [viewportHeight, setViewportHeight] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerHeight : 860
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  // Adjacent chapter preloaded bundles for seamless cross-chapter flipping
  const [prevBundle, setPrevBundle] = useState<LoadedChapterBundle | null>(null);
  const [nextBundle, setNextBundle] = useState<LoadedChapterBundle | null>(null);
  const [prevSecondaryBundle, setPrevSecondaryBundle] = useState<LoadedChapterBundle | null>(null);
  const [nextSecondaryBundle, setNextSecondaryBundle] = useState<LoadedChapterBundle | null>(null);
  const [prevPages, setPrevPages] = useState<BookPageData[]>([]);
  const [nextPages, setNextPages] = useState<BookPageData[]>([]);

  // Active pages for current chapter
  const [pages, setPages] = useState<BookPageData[]>([]);
  const [currentSpreadStart, setCurrentSpreadStart] = useState<number>(0);
  const [flipState, setFlipState] = useState<FlipAnimationState | null>(null);
  const [cornerHoverSide, setCornerHoverSide] = useState<'left' | 'right' | null>(null);
  const [selectedVerseNum, setSelectedVerseNum] = useState<number | null>(null);
  const [isCoverView, setIsCoverView] = useState<boolean>(false);
  const [coverArtError, setCoverArtError] = useState<boolean>(false);
  const [artLoadErrorMap, setArtLoadErrorMap] = useState<Record<string, boolean>>({});
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);
  const [fsExitVisible, setFsExitVisible] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState<boolean>(false);
  const [editingNoteVerse, setEditingNoteVerse] = useState<{ verse: number; text: string } | null>(
    null
  );
  const [noteDraft, setNoteDraft] = useState<string>('');

  // Measurement state
  const bookRootRef = useRef<HTMLDivElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const searchDialogRef = useRef<HTMLDivElement | null>(null);
  const noteDialogRef = useRef<HTMLDivElement | null>(null);
  const enteredNativeFsRef = useRef<boolean>(false);
  const isFullScreenRef = useRef<boolean>(isFullScreen);
  isFullScreenRef.current = isFullScreen;
  const fsTransitionInFlightRef = useRef<boolean>(false);
  const fsTransitionTimerRef = useRef<number | null>(null);
  const lastFsToggleAtRef = useRef<number>(0);
  const fsExitRevealedAtRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);
  const fsHideTimerRef = useRef<number | null>(null);

  useAccessibleDialog(isSearchOpen, () => setIsSearchOpen(false), searchDialogRef);
  useAccessibleDialog(
    Boolean(editingNoteVerse),
    () => setEditingNoteVerse(null),
    noteDialogRef,
    { autoFocus: false }
  );
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pageSlotRef = useRef<HTMLDivElement | null>(null);
  const pageBodySlotRef = useRef<HTMLDivElement | null>(null);
  const measurerRef = useRef<HTMLDivElement | null>(null);
  const prevMeasurerRef = useRef<HTMLDivElement | null>(null);
  const nextMeasurerRef = useRef<HTMLDivElement | null>(null);
  const [slotMetrics, setSlotMetrics] = useState<{ width: number; height: number }>({
    width: 420,
    height: 440,
  });
  const [fontMetricsTick, setFontMetricsTick] = useState<number>(0);

  // Track current pages/spread without adding them to repagination effect deps
  const pagesRef = useRef<BookPageData[]>(pages);
  pagesRef.current = pages;
  const spreadStartRef = useRef<number>(currentSpreadStart);
  spreadStartRef.current = currentSpreadStart;

  // Track landing page when moving across chapters ('start' vs 'end') or resuming a saved bookmark
  const pendingLandingRef = useRef<'start' | 'end'>('start');
  const lastChapterKeyRef = useRef<string>('');
  const consumedPageNonceRef = useRef<number>(0);
  const lastJumpVerseKeyRef = useRef<string>('');
  const animFrameRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  // Pointer drag tracking
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    side: 'next' | 'prev';
    startedFlip: boolean;
    lastX: number;
    lastTime: number;
    velocityX: number;
  } | null>(null);

  // Keep paperTheme synced sensibly when global Dark Mode is toggled
  const prevDarkRef = useRef(isDarkMode);
  useEffect(() => {
    if (prevDarkRef.current !== isDarkMode) {
      prevDarkRef.current = isDarkMode;
      setPaperTheme(isDarkMode ? 'night' : 'parchment');
    }
  }, [isDarkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(
        BOOK_PREFS_KEY,
        JSON.stringify({
          paperTheme,
          preferSpread,
          soundEnabled,
        })
      );
    } catch {
      // Ignore storage failures
    }
  }, [paperTheme, preferSpread, soundEnabled]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId = 0;
    const syncViewport = () => {
      rafId = 0;
      const nextW = window.innerWidth;
      const nextH = window.visualViewport?.height
        ? Math.round(window.visualViewport.height)
        : window.innerHeight;
      setViewportWidth((prev) => (prev === nextW ? prev : nextW));
      setViewportHeight((prev) => (prev === nextH ? prev : nextH));
    };
    const onResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(syncViewport);
    };
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = () => setPrefersReducedMotion(mq.matches);
    mq.addEventListener?.('change', onMq);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      mq.removeEventListener?.('change', onMq);
    };
  }, []);

  const canShowSpread = viewportWidth >= 820;
  const isSpread = canShowSpread && preferSpread;
  const stepSize = isSpread ? 2 : 1;

  // Sync if user exits native desktop fullscreen via Esc/browser controls without fighting transitions
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onFullscreenChange = () => {
      if (
        shouldSyncNativeFullscreenExit({
          currentIsFullScreen: isFullScreenRef.current,
          enteredNativeFs: enteredNativeFsRef.current,
          hasFullscreenElement: Boolean(getFullscreenElement(document)),
          inFlight: fsTransitionInFlightRef.current,
        })
      ) {
        enteredNativeFsRef.current = false;
        setFsExitVisible(false);
        setIsFullScreen(false);
      }
    };
    const onFullscreenError = () => {
      if (fsTransitionTimerRef.current !== null) {
        window.clearTimeout(fsTransitionTimerRef.current);
        fsTransitionTimerRef.current = null;
      }
      fsTransitionInFlightRef.current = false;
      enteredNativeFsRef.current = false;
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    document.addEventListener('fullscreenerror', onFullscreenError);
    document.addEventListener('webkitfullscreenerror', onFullscreenError);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
      document.removeEventListener('fullscreenerror', onFullscreenError);
      document.removeEventListener('webkitfullscreenerror', onFullscreenError);
    };
  }, []);

  // Lock background document scrolling while full-screen overlay is active on iOS / mobile
  useEffect(() => {
    if (!isFullScreen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'contain';
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
    };
  }, [isFullScreen]);

  // Clean up native fullscreen and transition timers if BibleBookView unmounts while active
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (fsTransitionTimerRef.current !== null) {
        window.clearTimeout(fsTransitionTimerRef.current);
        fsTransitionTimerRef.current = null;
      }
      if (enteredNativeFsRef.current && typeof document !== 'undefined') {
        enteredNativeFsRef.current = false;
        void exitDocumentFullscreen(document);
      }
    };
  }, []);

  useEffect(() => {
    if (!isSearchOpen) return;
    const t = window.setTimeout(() => {
      const input = document.querySelector<HTMLInputElement>('[data-search-input="true"]');
      input?.focus();
    }, 40);
    return () => window.clearTimeout(t);
  }, [isSearchOpen]);

  const revealFsExit = useCallback(() => {
    fsExitRevealedAtRef.current =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    setFsExitVisible(true);
    if (fsHideTimerRef.current !== null) {
      window.clearTimeout(fsHideTimerRef.current);
    }
    fsHideTimerRef.current = window.setTimeout(() => {
      setFsExitVisible(false);
      fsHideTimerRef.current = null;
    }, 3800);
  }, []);

  useEffect(() => {
    if (!isFullScreen) {
      setFsExitVisible(false);
      if (fsHideTimerRef.current !== null) {
        window.clearTimeout(fsHideTimerRef.current);
        fsHideTimerRef.current = null;
      }
    }
    return () => {
      if (fsHideTimerRef.current !== null) {
        window.clearTimeout(fsHideTimerRef.current);
        fsHideTimerRef.current = null;
      }
    };
  }, [isFullScreen]);

  const setFullScreenMode = useCallback((next: boolean) => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (
      !canAttemptFullscreenToggle({
        now,
        lastToggleAt: lastFsToggleAtRef.current,
        inFlight: fsTransitionInFlightRef.current,
      })
    ) {
      return;
    }
    if (next === isFullScreenRef.current) {
      return;
    }

    lastFsToggleAtRef.current = now;
    dragRef.current = null;
    isFullScreenRef.current = next;
    setFsExitVisible(false);
    setIsFullScreen(next);

    if (fsTransitionTimerRef.current !== null) {
      window.clearTimeout(fsTransitionTimerRef.current);
      fsTransitionTimerRef.current = null;
    }

    const rootEl = bookRootRef.current;
    const allowNative = shouldUseNativeFullscreen({
      isIos: isIosDevice(),
      isStandalone: isStandalonePwa(),
      hasNativeApi: canRequestElementFullscreen(rootEl),
    });

    if (next) {
      const isTouchViewport =
        isIosDevice() ||
        (typeof window !== 'undefined' &&
          window.matchMedia?.('(pointer: coarse)').matches === true);
      if (isTouchViewport && typeof window !== 'undefined') {
        window.setTimeout(() => {
          if (isMountedRef.current && isFullScreenRef.current) {
            revealFsExit();
          }
        }, 280);
      }
      if (!allowNative || !rootEl) {
        enteredNativeFsRef.current = false;
        return;
      }
      fsTransitionInFlightRef.current = true;
      fsTransitionTimerRef.current = window.setTimeout(() => {
        fsTransitionInFlightRef.current = false;
        fsTransitionTimerRef.current = null;
      }, 900);
      void requestElementFullscreen(rootEl).then((ok) => {
        if (fsTransitionTimerRef.current !== null) {
          window.clearTimeout(fsTransitionTimerRef.current);
          fsTransitionTimerRef.current = null;
        }
        fsTransitionInFlightRef.current = false;
        if (!isMountedRef.current || !isFullScreenRef.current) {
          enteredNativeFsRef.current = false;
          if (ok && typeof document !== 'undefined') {
            void exitDocumentFullscreen(document);
          }
          return;
        }
        enteredNativeFsRef.current = ok;
      });
    } else {
      const hasNativeActive =
        enteredNativeFsRef.current ||
        (typeof document !== 'undefined' && Boolean(getFullscreenElement(document)));
      enteredNativeFsRef.current = false;
      if (hasNativeActive && typeof document !== 'undefined') {
        fsTransitionInFlightRef.current = true;
        fsTransitionTimerRef.current = window.setTimeout(() => {
          fsTransitionInFlightRef.current = false;
          fsTransitionTimerRef.current = null;
        }, 900);
        void exitDocumentFullscreen(document).finally(() => {
          if (fsTransitionTimerRef.current !== null) {
            window.clearTimeout(fsTransitionTimerRef.current);
            fsTransitionTimerRef.current = null;
          }
          fsTransitionInFlightRef.current = false;
        });
      }
    }
  }, [revealFsExit]);

  const toggleFullScreen = useCallback(() => {
    setFullScreenMode(!isFullScreenRef.current);
  }, [setFullScreenMode]);

  // Trigger repagination once custom web fonts (Cinzel / Merriweather / CJK fallback ranges) settle
  useEffect(() => {
    if (typeof document === 'undefined' || !('fonts' in document)) return;
    let cancelled = false;
    const bump = () => {
      if (!cancelled) {
        setFontMetricsTick((t) => t + 1);
      }
    };
    void document.fonts.ready.then(bump);
    document.fonts.addEventListener?.('loadingdone', bump);
    return () => {
      cancelled = true;
      document.fonts.removeEventListener?.('loadingdone', bump);
    };
  }, []);

  // Measure actual inner page body box (between running header and footer line) cleanly via ResizeObserver
  const hasActiveBundle = Boolean(bundle);
  const hasPaginatedPages = pages.length > 0;
  useLayoutEffect(() => {
    const bodyEl = pageBodySlotRef.current;
    const outerEl = pageSlotRef.current;
    if (!bodyEl && !outerEl) return;

    const updateSize = () => {
      const targetBody = pageBodySlotRef.current;
      if (targetBody) {
        const rect = targetBody.getBoundingClientRect();
        const w = Math.floor(rect.width);
        const h = Math.floor(rect.height);
        if (w > 100 && h > 100) {
          setSlotMetrics((prev) =>
            prev.width === w && prev.height === h ? prev : { width: w, height: h }
          );
          return;
        }
      }

      const targetOuter = pageSlotRef.current;
      if (targetOuter && typeof window !== 'undefined') {
        const rect = targetOuter.getBoundingClientRect();
        const cs = window.getComputedStyle(targetOuter);
        const padX =
          (Number.parseFloat(cs.paddingLeft) || 0) + (Number.parseFloat(cs.paddingRight) || 0);
        const padY =
          (Number.parseFloat(cs.paddingTop) || 0) + (Number.parseFloat(cs.paddingBottom) || 0);
        // Header + footer + margins fallback when blank/loading leaf is temporarily shown
        const chromeH = 78;
        const w = Math.floor(rect.width - padX);
        const h = Math.floor(rect.height - padY - chromeH);
        if (w > 100 && h > 100) {
          setSlotMetrics((prev) =>
            prev.width === w && prev.height === h ? prev : { width: w, height: h }
          );
        }
      }
    };

    updateSize();
    let rafId =
      typeof requestAnimationFrame !== 'undefined' ? requestAnimationFrame(updateSize) : 0;
    if (typeof ResizeObserver === 'undefined') {
      return () => {
        if (rafId) cancelAnimationFrame(rafId);
      };
    }
    const scheduleUpdate = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        updateSize();
      });
    };
    const ro = new ResizeObserver(scheduleUpdate);
    if (bodyEl) ro.observe(bodyEl);
    if (outerEl && outerEl !== bodyEl) ro.observe(outerEl);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [
    isSpread,
    isFullScreen,
    viewportWidth,
    viewportHeight,
    hasActiveBundle,
    hasPaginatedPages,
    isBilingual,
    fontSize,
    lang,
    chineseScript,
  ]);

  // Close Views & Tools dropdown when clicking outside
  useEffect(() => {
    if (!isMoreMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setIsMoreMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [isMoreMenuOpen]);

  // Compute responsive book frame height optimized for iPad & desktop reading without scrolling
  const hasResumePill = Boolean(bookResumeNotice || resumeCandidate);
  const bookHeightPx = useMemo(() => {
    const audioOffset = isAudioActive ? 88 : 0;
    if (isFullScreen) {
      const fsPad = viewportWidth >= 640 ? 20 : 16;
      return Math.max(240, viewportHeight - fsPad - audioOffset);
    }
    const resumeOffset = hasResumePill ? 36 : 0;
    const chromeOffset =
      (viewportWidth >= 1024 ? 196 : 210) + audioOffset + resumeOffset;
    const available = viewportHeight - chromeOffset;
    return Math.max(400, Math.min(720, available));
  }, [viewportHeight, viewportWidth, isFullScreen, isAudioActive, hasResumePill]);

  // Prefetch adjacent chapters (previous and next) for instant continuous page flips
  const prevTarget = useMemo(
    () => getAdjacentChapter(activeBookSlug, activeChapter, 'prev'),
    [activeBookSlug, activeChapter]
  );
  const nextTarget = useMemo(
    () => getAdjacentChapter(activeBookSlug, activeChapter, 'next'),
    [activeBookSlug, activeChapter]
  );

  const companionLang: SupportedLang = lang === 'en' ? chineseScript : 'en';

  useEffect(() => {
    let cancelled = false;
    if (!prevTarget) {
      setPrevBundle(null);
      setPrevSecondaryBundle(null);
    } else {
      void loadChapterBundle(prevTarget.bookSlug, prevTarget.chapter, lang)
        .then((b) => {
          if (!cancelled) setPrevBundle(b);
        })
        .catch(() => {
          if (!cancelled) setPrevBundle(null);
        });
      if (isBilingual) {
        void loadChapterBundle(prevTarget.bookSlug, prevTarget.chapter, companionLang)
          .then((b) => {
            if (!cancelled) setPrevSecondaryBundle(b);
          })
          .catch(() => {
            if (!cancelled) setPrevSecondaryBundle(null);
          });
      } else {
        setPrevSecondaryBundle(null);
      }
    }

    if (!nextTarget) {
      setNextBundle(null);
      setNextSecondaryBundle(null);
    } else {
      void loadChapterBundle(nextTarget.bookSlug, nextTarget.chapter, lang)
        .then((b) => {
          if (!cancelled) setNextBundle(b);
        })
        .catch(() => {
          if (!cancelled) setNextBundle(null);
        });
      if (isBilingual) {
        void loadChapterBundle(nextTarget.bookSlug, nextTarget.chapter, companionLang)
          .then((b) => {
            if (!cancelled) setNextSecondaryBundle(b);
          })
          .catch(() => {
            if (!cancelled) setNextSecondaryBundle(null);
          });
      } else {
        setNextSecondaryBundle(null);
      }
    }
    return () => {
      cancelled = true;
    };
  }, [prevTarget, nextTarget, lang, isBilingual, companionLang]);

  const buildCompanionVerseMap = useCallback(
    (
      primary: LoadedChapterBundle | null,
      companion: LoadedChapterBundle | null
    ): Map<number, string> => {
      const map = new Map<number, string>();
      if (!isBilingual || !primary || !companion) {
        return map;
      }
      const expectedCompanionLang: SupportedLang =
        primary.scripture.lang === 'en' ? chineseScript : 'en';
      if (
        companion.scripture.bookSlug !== primary.scripture.bookSlug ||
        companion.scripture.chapter !== primary.scripture.chapter ||
        companion.scripture.lang !== expectedCompanionLang
      ) {
        return map;
      }
      for (const v of companion.scripture.verses) {
        map.set(v.verse, v.text);
      }
      return map;
    },
    [isBilingual, chineseScript]
  );

  const secondaryVerseMap = useMemo(
    () => buildCompanionVerseMap(bundle, secondaryBundle ?? null),
    [buildCompanionVerseMap, bundle, secondaryBundle]
  );
  const prevSecondaryVerseMap = useMemo(
    () => buildCompanionVerseMap(prevBundle, prevSecondaryBundle),
    [buildCompanionVerseMap, prevBundle, prevSecondaryBundle]
  );
  const nextSecondaryVerseMap = useMemo(
    () => buildCompanionVerseMap(nextBundle, nextSecondaryBundle),
    [buildCompanionVerseMap, nextBundle, nextSecondaryBundle]
  );

  // Helper to run exact DOM height pagination inside a hidden measurer matching inner page body
  const computePagesFromMeasurer = useCallback(
    (
      container: HTMLDivElement | null,
      targetBundle: LoadedChapterBundle | null,
      maxHeight: number,
      companionMap?: Map<number, string>
    ): BookPageData[] => {
      if (!targetBundle) return [];
      const verses = targetBundle.scripture.verses;
      if (!container || maxHeight <= 100) {
        return [
          {
            id: `${targetBundle.scripture.bookSlug}_${targetBundle.scripture.chapter}_p0`,
            pageNumber: 1,
            isOpener: true,
            verses: verses.map((v) => ({ ...v, key: String(v.verse) })),
            hasColophon: true,
          },
        ];
      }

      const openerEl = container.querySelector<HTMLElement>('[data-measure="opener"]');
      const colophonEl = container.querySelector<HTMLElement>('[data-measure="colophon"]');
      const verseEls = Array.from(container.querySelectorAll<HTMLElement>('[data-measure="verse"]'));
      const probeEl = container.querySelector<HTMLElement>('[data-measure="split-probe"]');
      const probeDropCapEl = probeEl?.querySelector<HTMLElement>('[data-probe-dropcap="true"]');
      const probePEl = probeEl?.querySelector<HTMLElement>('p');
      const probeSupEl = probeEl?.querySelector<HTMLElement>('[data-probe-sup="true"]');
      const probeTextEl = probeEl?.querySelector<HTMLElement>('[data-probe-text="true"]');
      const probeCompEl = probeEl?.querySelector<HTMLElement>('[data-probe-comp="true"]');
      const probeCompTextEl = probeEl?.querySelector<HTMLElement>('[data-probe-comptext="true"]');

      const openerH = openerEl ? Math.ceil(openerEl.getBoundingClientRect().height) + 12 : 0;
      const colophonH = colophonEl ? Math.ceil(colophonEl.getBoundingClientRect().height) + 16 : 64;
      // Leave an 8px safety cushion so descenders never touch or get clipped by the footer border
      const safeMax = Math.max(120, maxHeight - 8);
      const INTER_VERSE_GAP = 8; // Matches space-y-2
      const isCjkText =
        targetBundle.scripture.lang === 'zh' || targetBundle.scripture.lang === 'zh-CN';

      const measureSplitCandidate = (
        text: string,
        verseNum: number,
        showDropCap: boolean,
        showSup: boolean,
        compText?: string,
        primaryHidden = false
      ): number => {
        if (!probeEl || !probeTextEl) return Number.POSITIVE_INFINITY;
        if (probePEl) {
          probePEl.style.display = primaryHidden ? 'none' : '';
          probePEl.classList.toggle('flow-root', !primaryHidden && showDropCap && text.length > 0);
        }
        if (probeDropCapEl) {
          if (!primaryHidden && showDropCap && text.length > 0) {
            probeDropCapEl.style.display = '';
            probeDropCapEl.textContent = text.charAt(0);
          } else {
            probeDropCapEl.style.display = 'none';
          }
        }
        if (probeSupEl) {
          if (!primaryHidden && !showDropCap && showSup) {
            probeSupEl.style.display = '';
            probeSupEl.textContent = String(verseNum);
          } else {
            probeSupEl.style.display = 'none';
          }
        }
        probeTextEl.textContent = primaryHidden
          ? ''
          : showDropCap
            ? text.slice(1)
            : text;
        if (probeCompEl && probeCompTextEl) {
          if (compText) {
            probeCompEl.style.display = '';
            probeCompEl.classList.toggle('mt-0.5', !primaryHidden);
            probeCompTextEl.textContent = compText;
          } else {
            probeCompEl.style.display = 'none';
            probeCompTextEl.textContent = '';
          }
        }
        return Math.ceil(probeEl.getBoundingClientRect().height);
      };

      const packed: BookPageData[] = [];
      let currentVerses: BookPageVerse[] = [];
      let usedH = openerH;
      let isFirstPage = true;

      const flushPage = (hasColophon: boolean) => {
        packed.push({
          id: `${targetBundle.scripture.bookSlug}_${targetBundle.scripture.chapter}_p${packed.length}`,
          pageNumber: packed.length + 1,
          isOpener: isFirstPage && packed.length === 0,
          verses: currentVerses,
          hasColophon,
        });
        isFirstPage = false;
        currentVerses = [];
        usedH = 0;
      };

      const pushCompanionOverflow = (verseNum: number, fullCompText: string) => {
        const isCompCjk = !isCjkText;
        let remComp = fullCompText;
        let compPart = 0;

        while (remComp.length > 0) {
          const curGap = currentVerses.length > 0 ? INTER_VERSE_GAP : 0;
          const avail = safeMax - usedH - curGap;
          if (avail < 36) {
            flushPage(false);
            continue;
          }

          const remCompH = measureSplitCandidate('', verseNum, false, false, remComp, true);
          if (remCompH <= avail) {
            currentVerses.push({
              verse: verseNum,
              text: '',
              key: `${verseNum}_comp_${compPart}`,
              isContinuation: true,
              hideMetaOnSplit: false,
              primaryHiddenCompOnly: true,
              compTextOverride: remComp,
            });
            usedH += curGap + remCompH;
            remComp = '';
            break;
          }

          const compBoundaries = getTextSplitBoundaries(remComp, isCompCjk);
          let compFitIdx = findFittingPrefixLength(remComp, compBoundaries, avail, (candidate) =>
            measureSplitCandidate('', verseNum, false, false, candidate, true)
          );

          if (compFitIdx <= 0) {
            if (currentVerses.length > 0 || (isFirstPage && usedH > 0)) {
              flushPage(false);
              continue;
            }
            compFitIdx = compBoundaries[0] ?? remComp.length;
          }

          const compHead = remComp.slice(0, compFitIdx).trimEnd();
          const compTail = remComp.slice(compFitIdx).trimStart();
          const compHeadH = measureSplitCandidate('', verseNum, false, false, compHead, true);
          currentVerses.push({
            verse: verseNum,
            text: '',
            key: `${verseNum}_comp_${compPart}`,
            isContinuation: true,
            hideMetaOnSplit: Boolean(compTail),
            primaryHiddenCompOnly: true,
            compTextOverride: compHead,
          });
          usedH += curGap + compHeadH;
          remComp = compTail;
          compPart += 1;
          if (remComp.length > 0) {
            flushPage(false);
          }
        }
      };

      for (let i = 0; i < verses.length; i++) {
        const v = verses[i];
        const vEl = verseEls[i];
        const vH = vEl ? Math.ceil(vEl.getBoundingClientRect().height) : 42;
        const gap = currentVerses.length > 0 ? INTER_VERSE_GAP : 0;

        // Fast path: entire verse (including companion bilingual line) fits cleanly on the current page
        if (usedH + gap + vH <= safeMax) {
          currentVerses.push({ ...v, key: String(v.verse) });
          usedH += gap + vH;
          continue;
        }

        // If verse fits whole on a fresh page (and current page already has verses), move whole verse cleanly
        if (currentVerses.length > 0 && vH <= safeMax) {
          flushPage(false);
          currentVerses.push({ ...v, key: String(v.verse) });
          usedH = vH;
          continue;
        }

        // Opener page edge case: if remaining room below opener is too tight (< 64px) and verse fits on page 2,
        // move verse cleanly to page 2 unless it's still taller than an empty page.
        if (isFirstPage && currentVerses.length === 0 && safeMax - usedH < 64 && vH <= safeMax) {
          flushPage(false);
          currentVerses.push({ ...v, key: String(v.verse) });
          usedH = vH;
          continue;
        }

        // Auto-flow / split oversized or bilingual-overflowing verse across consecutive pages
        const compText = companionMap?.get(v.verse);
        let remainingText = v.text;
        let partIdx = 0;
        let deferredCompanion: string | undefined;

        while (remainingText.length > 0) {
          const curGap = currentVerses.length > 0 ? INTER_VERSE_GAP : 0;
          const avail = safeMax - usedH - curGap;
          const isDropCapPiece = i === 0 && v.verse === 1 && partIdx === 0 && !isCjkText;
          const showSup = partIdx === 0;

          if (avail < 44) {
            flushPage(false);
            continue;
          }

          const remWithCompH = measureSplitCandidate(
            remainingText,
            v.verse,
            isDropCapPiece,
            showSup,
            compText
          );

          if (remWithCompH <= avail) {
            currentVerses.push({
              verse: v.verse,
              text: remainingText,
              key: partIdx === 0 ? String(v.verse) : `${v.verse}_p${partIdx}`,
              isContinuation: partIdx > 0,
              hideMetaOnSplit: false,
            });
            usedH += curGap + remWithCompH;
            remainingText = '';
            break;
          }

          const boundaries = getTextSplitBoundaries(remainingText, isCjkText);
          let fitIdx = findFittingPrefixLength(remainingText, boundaries, avail, (candidate) =>
            measureSplitCandidate(candidate, v.verse, isDropCapPiece, showSup, undefined)
          );

          if (fitIdx <= 0) {
            // Current page can't fit even the first word cleanly
            if (currentVerses.length > 0 || (isFirstPage && usedH > 0)) {
              flushPage(false);
              continue;
            }
            // Defensive guarantee on extremely narrow/short viewport: advance at least one boundary
            fitIdx = boundaries[0] ?? remainingText.length;
          }

          const head = remainingText.slice(0, fitIdx).trimEnd();
          const tail = remainingText.slice(fitIdx).trimStart();

          // Primary text fits in `avail`, ONLY `compText` pushed it past `avail`:
          if (!tail) {
            // If current page already has prior verses, move the whole piece + companion cleanly to the next page
            if (currentVerses.length > 0) {
              flushPage(false);
              continue;
            }
            // Otherwise (empty page or below opener with 0 verses): render primary cleanly without clipping and
            // flow the companion text onto the next page so neither primary nor companion is ever clipped.
            const headNoCompH = measureSplitCandidate(
              head,
              v.verse,
              isDropCapPiece,
              showSup,
              undefined
            );
            currentVerses.push({
              verse: v.verse,
              text: head,
              key: partIdx === 0 ? String(v.verse) : `${v.verse}_p${partIdx}`,
              isContinuation: partIdx > 0,
              hideMetaOnSplit: Boolean(compText),
            });
            usedH += curGap + headNoCompH;
            remainingText = '';
            if (compText) {
              deferredCompanion = compText;
              flushPage(false);
            }
            break;
          }

          const pieceH = measureSplitCandidate(head, v.verse, isDropCapPiece, showSup, undefined);
          currentVerses.push({
            verse: v.verse,
            text: head,
            key: partIdx === 0 ? String(v.verse) : `${v.verse}_p${partIdx}`,
            isContinuation: partIdx > 0,
            hideMetaOnSplit: true,
          });
          usedH += curGap + pieceH;
          remainingText = tail;
          partIdx += 1;
          flushPage(false);
        }

        if (deferredCompanion) {
          pushCompanionOverflow(v.verse, deferredCompanion);
        }
      }

      // Fit colophon on last page if room permits, else give it a clean closing page
      const colophonGap = currentVerses.length > 0 ? INTER_VERSE_GAP : 0;
      if (usedH + colophonGap + colophonH <= safeMax || currentVerses.length === 0) {
        flushPage(true);
      } else {
        flushPage(false);
        packed.push({
          id: `${targetBundle.scripture.bookSlug}_${targetBundle.scripture.chapter}_p${packed.length}`,
          pageNumber: packed.length + 1,
          isOpener: false,
          verses: [],
          hasColophon: true,
        });
      }

      return packed;
    },
    []
  );

  // Repaginate active chapter synchronously after layout/font/dimension measurement changes
  useLayoutEffect(() => {
    const prevAnchorVerse = pagesRef.current[spreadStartRef.current]?.verses[0]?.verse;
    const computed = computePagesFromMeasurer(
      measurerRef.current,
      bundle,
      slotMetrics.height,
      secondaryVerseMap
    );
    setPages(computed);

    const chapterKey = bundle
      ? `${bundle.scripture.bookSlug}_${bundle.scripture.chapter}_${bundle.scripture.lang}`
      : '';
    const changedChapter = chapterKey && chapterKey !== lastChapterKeyRef.current;

    const jumpKey =
      bundle && highlightVerse
        ? `${bundle.scripture.bookSlug}_${bundle.scripture.chapter}_${highlightVerse}`
        : '';
    const shouldJumpVerse = Boolean(jumpKey && jumpKey !== lastJumpVerseKeyRef.current);

    const shouldApplyInitialPage = Boolean(
      bundle &&
        initialBookPage &&
        initialBookPage.bookSlug === bundle.scripture.bookSlug &&
        initialBookPage.chapter === bundle.scripture.chapter &&
        initialBookPage.nonce !== consumedPageNonceRef.current &&
        computed.length > 0
    );

    if (shouldJumpVerse && computed.length > 0) {
      lastChapterKeyRef.current = chapterKey;
      lastJumpVerseKeyRef.current = jumpKey;
      const vIdx = computed.findIndex((p) => p.verses.some((v) => v.verse === highlightVerse));
      const targetStart =
        vIdx >= 0 ? (isSpread ? Math.floor(vIdx / 2) * 2 : vIdx) : 0;
      setCurrentSpreadStart(targetStart);
      pendingLandingRef.current = 'start';
    } else if (shouldApplyInitialPage && initialBookPage) {
      lastChapterKeyRef.current = chapterKey;
      consumedPageNonceRef.current = initialBookPage.nonce;
      const maxStart = isSpread
        ? Math.floor((computed.length - 1) / 2) * 2
        : computed.length - 1;
      const clamped = Math.min(Math.max(0, initialBookPage.page), maxStart);
      setCurrentSpreadStart(isSpread ? Math.floor(clamped / 2) * 2 : clamped);
      pendingLandingRef.current = 'start';
    } else if (changedChapter) {
      lastChapterKeyRef.current = chapterKey;
      if (pendingLandingRef.current === 'end' && computed.length > 0) {
        const lastStart = isSpread
          ? Math.floor((computed.length - 1) / 2) * 2
          : computed.length - 1;
        setCurrentSpreadStart(lastStart);
      } else {
        setCurrentSpreadStart(0);
      }
      pendingLandingRef.current = 'start';
    } else {
      // Preserve the verse currently being read whenever A-/A/A+, bilingual, or screen dimensions change
      setCurrentSpreadStart((prev) => {
        if (computed.length === 0) return 0;
        if (typeof prevAnchorVerse === 'number') {
          const anchorIdx = computed.findIndex((p) =>
            p.verses.some((v) => v.verse === prevAnchorVerse)
          );
          if (anchorIdx >= 0) {
            return isSpread ? Math.floor(anchorIdx / 2) * 2 : anchorIdx;
          }
        }
        const maxStart = isSpread
          ? Math.floor((computed.length - 1) / 2) * 2
          : computed.length - 1;
        const clamped = Math.min(prev, maxStart);
        return isSpread ? Math.floor(clamped / 2) * 2 : clamped;
      });
    }
  }, [
    bundle,
    secondaryVerseMap,
    isBilingual,
    chineseScript,
    fontSize,
    lang,
    slotMetrics,
    isSpread,
    highlightVerse,
    initialBookPage,
    selectedVerseNum,
    artLoadErrorMap,
    fontMetricsTick,
    computePagesFromMeasurer,
  ]);

  // Repaginate preloaded adjacent chapters for seamless cross-chapter 3D page turns
  useLayoutEffect(() => {
    setPrevPages(
      computePagesFromMeasurer(
        prevMeasurerRef.current,
        prevBundle,
        slotMetrics.height,
        prevSecondaryVerseMap
      )
    );
  }, [
    prevBundle,
    prevSecondaryVerseMap,
    isBilingual,
    chineseScript,
    fontSize,
    lang,
    slotMetrics,
    fontMetricsTick,
    computePagesFromMeasurer,
  ]);

  useLayoutEffect(() => {
    setNextPages(
      computePagesFromMeasurer(
        nextMeasurerRef.current,
        nextBundle,
        slotMetrics.height,
        nextSecondaryVerseMap
      )
    );
  }, [
    nextBundle,
    nextSecondaryVerseMap,
    isBilingual,
    chineseScript,
    fontSize,
    lang,
    slotMetrics,
    fontMetricsTick,
    computePagesFromMeasurer,
  ]);

  // Auto-flip to the page containing activeSpokenVerse when audio narration advances
  useEffect(() => {
    if (!activeSpokenVerse || !isAudioPlaying || flipState || pages.length === 0) return;
    const pageIdx = pages.findIndex((p) =>
      p.verses.some((v) => v.verse === activeSpokenVerse)
    );
    if (pageIdx === -1) return;
    const targetStart = isSpread ? Math.floor(pageIdx / 2) * 2 : pageIdx;
    if (targetStart !== currentSpreadStart) {
      const dir = targetStart > currentSpreadStart ? 'next' : 'prev';
      triggerFlipRef.current?.(dir, targetStart);
    }
  }, [activeSpokenVerse, isAudioPlaying, pages, currentSpreadStart, isSpread, flipState]);

  const maxSpreadStart = useMemo(() => {
    if (pages.length === 0) return 0;
    return isSpread ? Math.floor((pages.length - 1) / 2) * 2 : pages.length - 1;
  }, [pages.length, isSpread]);

  const canGoPrev = currentSpreadStart > 0 || Boolean(prevTarget);
  const canGoNext = currentSpreadStart < maxSpreadStart || Boolean(nextTarget);

  const commitFlipCompletion = useCallback(
    (state: FlipAnimationState) => {
      setFlipState(null);
      if (state.crossChapter === 'next' && nextTarget) {
        pendingLandingRef.current = 'start';
        onSelectChapter(nextTarget.bookSlug, nextTarget.chapter);
      } else if (state.crossChapter === 'prev' && prevTarget) {
        pendingLandingRef.current = 'end';
        onSelectChapter(prevTarget.bookSlug, prevTarget.chapter);
      } else {
        setCurrentSpreadStart(state.targetSpread);
        onDismissBookResumeNotice?.();
        onBookPageChange?.(activeBookSlug, activeChapter, state.targetSpread);
      }
    },
    [
      nextTarget,
      prevTarget,
      onSelectChapter,
      onDismissBookResumeNotice,
      onBookPageChange,
      activeBookSlug,
      activeChapter,
    ]
  );

  const animateFlipTo = useCallback(
    (initialState: FlipAnimationState, complete: boolean) => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }

      if (prefersReducedMotion) {
        if (complete) {
          commitFlipCompletion(initialState);
        } else {
          setFlipState(null);
        }
        return;
      }

      const startProgress = initialState.progress;
      const targetProgress = complete ? 1 : 0;
      const distance = Math.abs(targetProgress - startProgress);
      const duration = Math.max(180, Math.min(540, distance * 520));
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const rawT = Math.min(1, elapsed / duration);
        // Smooth physical cubic ease-out settling
        const eased = 1 - Math.pow(1 - rawT, 3);
        const currentProgress = startProgress + (targetProgress - startProgress) * eased;

        if (rawT < 1) {
          setFlipState({
            ...initialState,
            isDragging: false,
            progress: currentProgress,
          });
          animFrameRef.current = requestAnimationFrame(step);
        } else {
          animFrameRef.current = null;
          if (complete) {
            commitFlipCompletion(initialState);
          } else {
            setFlipState(null);
          }
        }
      };

      animFrameRef.current = requestAnimationFrame(step);
    },
    [commitFlipCompletion, prefersReducedMotion]
  );

  useEffect(() => {
    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, []);

  const buildFlipDescriptor = useCallback(
    (direction: 'next' | 'prev', explicitTargetSpread?: number): FlipAnimationState | null => {
      if (direction === 'next') {
        if (!canGoNext) return null;
        if (currentSpreadStart + stepSize <= maxSpreadStart) {
          return {
            direction: 'next',
            progress: 0,
            isDragging: false,
            fromSpread: currentSpreadStart,
            targetSpread: explicitTargetSpread ?? currentSpreadStart + stepSize,
            crossChapter: null,
          };
        }
        if (nextTarget) {
          return {
            direction: 'next',
            progress: 0,
            isDragging: false,
            fromSpread: currentSpreadStart,
            targetSpread: 0,
            crossChapter: 'next',
          };
        }
        return null;
      } else {
        if (!canGoPrev) return null;
        if (currentSpreadStart - stepSize >= 0) {
          return {
            direction: 'prev',
            progress: 0,
            isDragging: false,
            fromSpread: currentSpreadStart,
            targetSpread: explicitTargetSpread ?? currentSpreadStart - stepSize,
            crossChapter: null,
          };
        }
        if (prevTarget) {
          const prevLastStart =
            prevPages.length > 0
              ? isSpread
                ? Math.floor((prevPages.length - 1) / 2) * 2
                : prevPages.length - 1
              : 0;
          return {
            direction: 'prev',
            progress: 0,
            isDragging: false,
            fromSpread: currentSpreadStart,
            targetSpread: prevLastStart,
            crossChapter: 'prev',
          };
        }
        return null;
      }
    },
    [canGoNext, canGoPrev, currentSpreadStart, stepSize, maxSpreadStart, nextTarget, prevTarget, prevPages.length, isSpread]
  );

  const triggerFlip = useCallback(
    (direction: 'next' | 'prev', explicitTargetSpread?: number) => {
      if (flipState) return;
      const descriptor = buildFlipDescriptor(direction, explicitTargetSpread);
      if (!descriptor) return;
      if (soundEnabledRef.current && !prefersReducedMotion) {
        playPaperFlipSound(audioCtxRef);
      }
      setFlipState(descriptor);
      animateFlipTo(descriptor, true);
    },
    [flipState, buildFlipDescriptor, prefersReducedMotion, animateFlipTo]
  );

  const triggerFlipRef = useRef<((dir: 'next' | 'prev', target?: number) => void) | null>(null);
  triggerFlipRef.current = triggerFlip;

  // Keyboard ArrowLeft / ArrowRight / PageUp / PageDown / Search / Esc / F inside Book View
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Escape') {
        if (editingNoteVerse) {
          e.preventDefault();
          setEditingNoteVerse(null);
          return;
        }
        if (isSearchOpen) {
          e.preventDefault();
          setIsSearchOpen(false);
          return;
        }
        if (isMoreMenuOpen) {
          e.preventDefault();
          setIsMoreMenuOpen(false);
          return;
        }
        if (isFullScreen && !isModalOpen) {
          e.preventDefault();
          toggleFullScreen();
        }
        return;
      }

      if (isModalOpen || isSearchOpen || editingNoteVerse !== null) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (isCoverView) {
        if (e.key === 'Enter' || e.key === 'ArrowRight' || e.key === ' ') {
          e.preventDefault();
          setIsCoverView(false);
        }
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        setIsMoreMenuOpen(false);
        setIsSearchOpen(true);
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        triggerFlip('next');
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        triggerFlip('prev');
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullScreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isModalOpen,
    isSearchOpen,
    isMoreMenuOpen,
    editingNoteVerse,
    isCoverView,
    triggerFlip,
    isFullScreen,
    toggleFullScreen,
  ]);

  useEffect(() => {
    setIsCoverView(false);
  }, [activeBookSlug, activeChapter]);

  // Interactive finger / pointer drag-to-flip physics
  const handleStagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (isCoverView || flipState || e.button > 0) return;
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest('button, select, input, a, [data-no-flip="true"]')) {
      return;
    }
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const side: 'next' | 'prev' = relX >= 0.5 ? 'next' : 'prev';

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      side,
      startedFlip: false,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocityX: 0,
    };
    stage.setPointerCapture?.(e.pointerId);
  };

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();

    // Update corner curl hover indicator when not dragging
    if (!dragRef.current) {
      const relX = (e.clientX - rect.left) / rect.width;
      if (relX > 0.84 && canGoNext) {
        setCornerHoverSide('right');
      } else if (relX < 0.16 && canGoPrev) {
        setCornerHoverSide('left');
      } else {
        setCornerHoverSide(null);
      }
      return;
    }

    const drag = dragRef.current;
    if (drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime);
    drag.velocityX = (e.clientX - drag.lastX) / dt;
    drag.lastX = e.clientX;
    drag.lastTime = now;

    // Wait for intentional horizontal drag (> 12px and greater than vertical)
    if (!drag.startedFlip) {
      if (Math.abs(dx) < 12 || Math.abs(dy) > Math.abs(dx) * 1.4) return;
      const inferredDir: 'next' | 'prev' = dx < 0 ? 'next' : 'prev';
      const descriptor = buildFlipDescriptor(inferredDir);
      if (!descriptor) {
        dragRef.current = null;
        return;
      }
      drag.side = inferredDir;
      drag.startedFlip = true;
      if (soundEnabledRef.current && !prefersReducedMotion) {
        playPaperFlipSound(audioCtxRef);
      }
      setFlipState({ ...descriptor, isDragging: true, progress: 0.02 });
    }

    const halfWidth = Math.max(180, isSpread ? rect.width * 0.45 : rect.width * 0.72);
    const rawProgress =
      drag.side === 'next'
        ? Math.max(0.01, Math.min(0.98, -dx / halfWidth))
        : Math.max(0.01, Math.min(0.98, dx / halfWidth));

    setFlipState((prev) =>
      prev ? { ...prev, isDragging: true, progress: rawProgress } : null
    );
  };

  const handleStagePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    stageRef.current?.releasePointerCapture?.(e.pointerId);

    const stage = stageRef.current;
    if (!drag.startedFlip) {
      if (stage && Math.abs(e.clientX - drag.startX) < 10 && Math.abs(e.clientY - drag.startY) < 10) {
        if (isFullScreen && e.clientY <= 52) {
          revealFsExit();
          return;
        }
        const rect = stage.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width;
        if (relX >= 0.78 && canGoNext) {
          triggerFlip('next');
        } else if (relX <= 0.22 && canGoPrev) {
          triggerFlip('prev');
        }
      }
      return;
    }

    setFlipState((current) => {
      if (!current) return null;
      const fastFlick =
        current.direction === 'next' ? drag.velocityX < -0.35 : drag.velocityX > 0.35;
      const shouldComplete = current.progress > 0.26 || fastFlick;
      window.setTimeout(() => {
        animateFlipTo(current, shouldComplete);
      }, 0);
      return current;
    });
  };

  const theme = PAPER_THEME_STYLES[paperTheme];
  const bookMeta = getBookBySlug(activeBookSlug);
  const localizedBookName = bookMeta ? getBookName(bookMeta, lang) : activeBookSlug;
  const langOpt = getLanguageOption(lang);
  const isChapterBookmarked = bookmarkedVerses.size > 0;
  const subFontClass = FONT_SIZE_CLASS_MAP[fontSize].sub;

  // Render an individual physical page leaf
  const renderPageContent = useCallback(
    (
      targetBundle: LoadedChapterBundle | null,
      page: BookPageData | null,
      side: 'left' | 'right' | 'single',
      measureBody = false
    ) => {
      if (!targetBundle) {
        return (
          <div className={`h-full flex items-center justify-center text-sm ${theme.textMuted}`}>
            {ui.loadingBookLabel(localizedBookName)}
          </div>
        );
      }

      const bBookMeta = getBookBySlug(targetBundle.scripture.bookSlug);
      const bBookName = bBookMeta ? getBookName(bBookMeta, lang) : targetBundle.scripture.bookName;
      const bRef = `${bBookName} ${targetBundle.scripture.chapter}`;
      const bNext = getAdjacentChapter(
        targetBundle.scripture.bookSlug,
        targetBundle.scripture.chapter,
        'next'
      );
      const bNextBook = bNext ? getBookBySlug(bNext.bookSlug) : undefined;
      const bNextRef = bNext
        ? `${bNextBook ? getBookName(bNextBook, lang) : bNext.bookSlug} ${bNext.chapter}`
        : undefined;
      const bArtKey = `${targetBundle.scripture.bookSlug}_${targetBundle.scripture.chapter}`;
      const bCaption = artworkCaptions[bArtKey] ?? `${ui.offlinePlateLabel} · ${bRef}`;
      const bIsCurrentChapter =
        targetBundle.scripture.bookSlug === activeBookSlug &&
        targetBundle.scripture.chapter === activeChapter;

      // Blank facing endleaf (when odd number of pages in 2-page spread)
      if (!page) {
        return (
          <div className="h-full flex flex-col justify-between select-none">
            <div className={`flex items-center justify-between text-[11px] uppercase tracking-[0.14em] ${theme.headerText} pb-2 border-b ${theme.hairline}`}>
              <span>{langOpt.translationName}</span>
              <span className="tabular-nums">{bRef}</span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center text-center px-6 space-y-4">
              <div className={`w-12 h-px ${theme.hairline} border-t`} />
              <p className={`font-display text-sm tracking-[0.16em] uppercase ${theme.headerText}`}>
                {bRef}
              </p>
              <p className={`font-serif italic text-xs max-w-xs leading-relaxed ${theme.textMuted}`}>
                {bNextRef ? ui.bookView.chapterColophon(bNextRef) : ui.bookView.endOfBibleNotice}
              </p>
              <div className={`w-12 h-px ${theme.hairline} border-t`} />
            </div>
            <div className={`pt-2 border-t ${theme.hairline} text-center text-[11px] ${theme.headerText}`}>
              <span aria-hidden="true">·</span>
            </div>
          </div>
        );
      }

      const activeDevotional =
        targetBundle.devotional.variants['1'] ??
        targetBundle.devotional.variants['3'] ??
        Object.values(targetBundle.devotional.variants)[0];

      return (
        <div className="h-full flex flex-col justify-between">
          {/* Running Book Header */}
          <div
            onClick={(ev) => {
              if (isFullScreen) {
                ev.stopPropagation();
                revealFsExit();
              }
            }}
            className={`flex items-center justify-between gap-2 text-[10.5px] sm:text-[11px] uppercase tracking-[0.13em] ${theme.headerText} pb-2 mb-3 border-b ${theme.hairline} shrink-0 select-none ${
              isFullScreen ? 'cursor-pointer' : ''
            }`}
          >
            {side === 'right' ? (
              <>
                <span className="truncate">{langOpt.translationName}</span>
                <span className="tabular-nums shrink-0">{bRef}</span>
              </>
            ) : (
              <>
                <span className="truncate font-medium">{bRef}</span>
                <span className="tabular-nums shrink-0">{langOpt.translationName}</span>
              </>
            )}
          </div>

          {/* Page Body (exact region measured by pageBodySlotRef) */}
          <div
            ref={measureBody ? pageBodySlotRef : undefined}
            className="flex-1 min-h-0 overflow-hidden"
          >
            {page.isOpener && (
              <div className="mb-3">
                {targetBundle.artwork?.url && !artLoadErrorMap[bArtKey] && (
                  <figure className={`mb-2.5 overflow-hidden rounded-sm border ${theme.hairline}`}>
                    <div className="relative aspect-[16/9] max-h-[145px] sm:max-h-[168px] w-full overflow-hidden bg-stone-900/10">
                      <img
                        src={targetBundle.artwork.url}
                        alt={bCaption}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setArtLoadErrorMap((prev) => ({ ...prev, [bArtKey]: true }))
                        }
                        className={`w-full h-full object-cover ken-burns-image ${
                          bIsCurrentChapter && isAudioActive && isAudioPlaying
                            ? 'ken-burns-active'
                            : ''
                        }`}
                      />
                    </div>
                  </figure>
                )}

                <div className="flex items-baseline justify-between gap-3 pb-1.5 border-b border-dotted border-current/20">
                  <div>
                    <h2
                      className={`font-display text-lg sm:text-xl font-semibold tracking-wide ${theme.textMain}`}
                    >
                      {bRef}
                    </h2>
                  </div>
                  <span className={`font-display text-xs tracking-widest uppercase ${theme.headerText} tabular-nums`}>
                    {bBookMeta?.testament === 'NT' ? 'NT' : 'OT'} · {targetBundle.scripture.verses.length}{' '}
                    {ui.versesUnit}
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {page.verses.map((v) => {
                const isFirstVerseInChapter = v.verse === 1 && !v.isContinuation;
                const isFinalPieceOfVerse = !v.hideMetaOnSplit;
                const isHighlighted = bIsCurrentChapter ? verseHighlights[v.verse] : undefined;
                const savedNote = bIsCurrentChapter ? verseNotes[v.verse] : undefined;
                const isBookmarked = bIsCurrentChapter && bookmarkedVerses.has(v.verse);
                const isSearchHit =
                  bIsCurrentChapter && highlightVerse === v.verse;
                const isSpoken =
                  bIsCurrentChapter && isAudioActive && activeSpokenVerse === v.verse;
                const isSelected = bIsCurrentChapter && selectedVerseNum === v.verse;
                const activeCompanionMap = bIsCurrentChapter
                  ? secondaryVerseMap
                  : targetBundle === prevBundle
                    ? prevSecondaryVerseMap
                    : targetBundle === nextBundle
                      ? nextSecondaryVerseMap
                      : undefined;
                const compText = v.compTextOverride
                  ? v.compTextOverride
                  : isFinalPieceOfVerse
                    ? activeCompanionMap?.get(v.verse)
                    : undefined;

                const highlightClass = isSpoken
                  ? `${theme.activeVerseBg} ring-1 ring-amber-500/40 rounded px-1 -mx-1`
                  : isHighlighted
                    ? `${HIGHLIGHT_INLINE_BG[paperTheme][isHighlighted.color]} rounded px-1 -mx-1`
                    : isSearchHit
                      ? 'bg-amber-200/35 dark:bg-amber-700/25 ring-1 ring-amber-500/35 rounded px-1 -mx-1'
                      : isSelected
                        ? 'bg-current/[0.045] rounded px-1 -mx-1'
                        : '';

                // Match target bundle language 1:1 with renderMeasureTemplate
                const isCjkText =
                  targetBundle.scripture.lang === 'zh' || targetBundle.scripture.lang === 'zh-CN';
                const verseFontClasses = FONT_SIZE_CLASS_MAP[fontSize][isCjkText ? 'cjk' : 'en'];
                const showDropCap = isFirstVerseInChapter && !isCjkText && !v.primaryHiddenCompOnly;

                return (
                  <div
                    key={v.key}
                    onClick={() => {
                      if (!bIsCurrentChapter) return;
                      setSelectedVerseNum((prev) => (prev === v.verse ? null : v.verse));
                    }}
                    className={`group relative transition-colors ${
                      bIsCurrentChapter ? 'cursor-pointer' : ''
                    } ${highlightClass}`}
                  >
                    {!v.primaryHiddenCompOnly && (
                      <p
                        className={`font-serif ${verseFontClasses} ${theme.textMain} ${
                          showDropCap ? 'flow-root' : ''
                        }`}
                      >
                        {showDropCap ? (
                          <>
                            <span
                              className={`float-left font-display text-[2.45rem] leading-[0.82] font-bold mr-2 mt-1 select-none ${theme.dropCap}`}
                            >
                              {v.text.charAt(0)}
                            </span>
                            <span>{v.text.slice(1)}</span>
                          </>
                        ) : v.isContinuation ? (
                          <span>{v.text}</span>
                        ) : (
                          <>
                            <sup
                              className={`font-sans text-[0.68em] font-semibold mr-1.5 tabular-nums select-none ${theme.textVerseNum}`}
                            >
                              {v.verse}
                            </sup>
                            <span>{v.text}</span>
                          </>
                        )}
                        {isFinalPieceOfVerse && isBookmarked && (
                          <Bookmark
                            className="inline-block w-3 h-3 ml-1.5 text-[#a02f2f] fill-current align-baseline"
                            aria-hidden="true"
                          />
                        )}
                        {isFinalPieceOfVerse && savedNote && (
                          <button
                            type="button"
                            data-no-flip="true"
                            title={savedNote.note}
                            aria-label={ui.noteVerseAria(v.verse, true)}
                            onClick={(ev) => {
                              ev.stopPropagation();
                              setNoteDraft(savedNote.note);
                              setEditingNoteVerse(v);
                            }}
                            className={`inline-flex items-center justify-center ml-1.5 align-baseline ${theme.textVerseNum} hover:opacity-80`}
                          >
                            <StickyNote className="w-3 h-3 fill-current/15" />
                          </button>
                        )}
                      </p>
                    )}

                    {compText && (
                      <p
                        className={`${v.primaryHiddenCompOnly ? '' : 'mt-0.5 '}pl-4 font-serif ${subFontClass} ${theme.textMuted}`}
                      >
                        {compText}
                      </p>
                    )}

                    {/* Inline quiet study actions when a verse is tapped */}
                    {isFinalPieceOfVerse && isSelected && (
                      <div
                        data-no-flip="true"
                        className={`mt-1.5 mb-1 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 py-1.5 px-2.5 rounded-md border ${theme.hairline} ${theme.pageSecondaryBg} text-[11px] font-sans`}
                      >
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            onPlayPodcast(v.verse);
                          }}
                          className={`inline-flex items-center gap-1 font-medium hover:underline ${theme.textMain}`}
                        >
                          <Play className="w-3 h-3" />
                          <span>{ui.bookView.listenButton}</span>
                        </button>

                        <span aria-hidden="true" className={theme.textMuted}>
                          ·
                        </span>

                        {/* Inline 3-color offline highlighter */}
                        <div
                          className="inline-flex items-center gap-1.5"
                          role="group"
                          aria-label={ui.highlightVerseAria(v.verse)}
                        >
                          <Highlighter className={`w-3 h-3 ${theme.textMuted}`} />
                          {(['amber', 'sage', 'sky'] as const).map((color) => {
                            const swatch =
                              color === 'amber'
                                ? 'bg-amber-300 border-amber-500'
                                : color === 'sage'
                                  ? 'bg-emerald-300 border-emerald-500'
                                  : 'bg-sky-300 border-sky-500';
                            const active = isHighlighted?.color === color;
                            return (
                              <button
                                key={color}
                                type="button"
                                aria-label={ui.highlightColors[color]}
                                title={ui.highlightColors[color]}
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  onSetVerseHighlight(v, active ? null : color);
                                }}
                                className={`w-4 h-4 rounded-full border transition-transform hover:scale-110 ${swatch} ${
                                  active ? 'ring-2 ring-bible-800 dark:ring-amber-200 ring-offset-1' : ''
                                }`}
                              />
                            );
                          })}
                          {isHighlighted && (
                            <button
                              type="button"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                onSetVerseHighlight(v, null);
                              }}
                              className={`text-[10.5px] font-medium hover:underline ${theme.textMuted}`}
                            >
                              {ui.clearHighlightLabel}
                            </button>
                          )}
                        </div>

                        <span aria-hidden="true" className={theme.textMuted}>
                          ·
                        </span>

                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setNoteDraft(savedNote?.note ?? '');
                            setEditingNoteVerse(v);
                          }}
                          className={`inline-flex items-center gap-1 font-medium hover:underline ${theme.textMain}`}
                        >
                          <StickyNote className="w-3 h-3" />
                          <span>
                            {savedNote
                              ? ui.bookView.editNoteActionLabel
                              : ui.bookView.noteActionLabel}
                          </span>
                        </button>

                        <span aria-hidden="true" className={theme.textMuted}>
                          ·
                        </span>

                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            onToggleBookmarkVerse(v);
                          }}
                          className={`inline-flex items-center gap-1 font-medium hover:underline ${theme.textMain}`}
                        >
                          <Bookmark className={`w-3 h-3 ${isBookmarked ? 'fill-current text-[#a02f2f]' : ''}`} />
                          <span>
                            {isBookmarked
                              ? ui.flashcards.shortsSavedButton
                              : ui.flashcards.shortsSaveButton}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {page.hasColophon && (
                <div className={`mt-4 pt-3 border-t ${theme.hairline} space-y-1.5 select-none`}>
                  {activeDevotional?.title && (
                    <p className={`font-serif italic text-xs ${theme.textMuted}`}>
                      {activeDevotional.title}
                    </p>
                  )}
                  <p className={`font-sans text-[11px] tracking-wide ${theme.headerText}`}>
                    {ui.bookView.chapterColophon(bNextRef)}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Running Footer Folio Number */}
          <div
            className={`pt-2 mt-2 border-t ${theme.hairline} flex items-center justify-between text-[11px] tabular-nums ${theme.headerText} shrink-0 select-none`}
          >
            {side === 'left' ? (
              <>
                <span>{page.pageNumber}</span>
                <span className="text-[10px] tracking-wider uppercase">{bBookName}</span>
              </>
            ) : side === 'right' ? (
              <>
                <span className="text-[10px] tracking-wider uppercase">
                  {targetBundle.scripture.chapter}
                </span>
                <span>{page.pageNumber}</span>
              </>
            ) : (
              <>
                <span>{bRef}</span>
                <span>{page.pageNumber}</span>
              </>
            )}
          </div>
        </div>
      );
    },
    [
      theme,
      ui,
      localizedBookName,
      lang,
      langOpt.translationName,
      activeBookSlug,
      activeChapter,
      artLoadErrorMap,
      verseHighlights,
      bookmarkedVerses,
      isAudioActive,
      isAudioPlaying,
      activeSpokenVerse,
      selectedVerseNum,
      secondaryVerseMap,
      prevBundle,
      nextBundle,
      prevSecondaryVerseMap,
      nextSecondaryVerseMap,
      paperTheme,
      fontSize,
      subFontClass,
      isFullScreen,
      revealFsExit,
      onPlayPodcast,
      onToggleBookmarkVerse,
    ]
  );

  // Measure template renderer (matches exact page-body width, Drop Cap, border & spacing styles 1:1)
  const renderMeasureTemplate = (
    refObj: { current: HTMLDivElement | null },
    targetBundle: LoadedChapterBundle | null,
    companionMap: Map<number, string>
  ) => {
    if (!targetBundle) return null;
    const bBookMeta = getBookBySlug(targetBundle.scripture.bookSlug);
    const bBookName = bBookMeta ? getBookName(bBookMeta, lang) : targetBundle.scripture.bookName;
    const bRef = `${bBookName} ${targetBundle.scripture.chapter}`;
    const bArtKey = `${targetBundle.scripture.bookSlug}_${targetBundle.scripture.chapter}`;
    const hasArt = Boolean(targetBundle.artwork?.url && !artLoadErrorMap[bArtKey]);
    const isCurrentChapter =
      targetBundle.scripture.bookSlug === activeBookSlug &&
      targetBundle.scripture.chapter === activeChapter;
    const isCjkText =
      targetBundle.scripture.lang === 'zh' || targetBundle.scripture.lang === 'zh-CN';
    const measureFontClasses = FONT_SIZE_CLASS_MAP[fontSize][isCjkText ? 'cjk' : 'en'];
    const activeDevotional =
      targetBundle.devotional.variants['1'] ??
      targetBundle.devotional.variants['3'] ??
      Object.values(targetBundle.devotional.variants)[0];

    return (
      <div
        ref={refObj}
        aria-hidden="true"
        style={{ width: `${slotMetrics.width}px` }}
        className="fixed left-[-9999px] top-0 pointer-events-none opacity-0"
      >
        <div data-measure="opener" className="mb-3">
          {hasArt && (
            <figure className={`mb-2.5 overflow-hidden rounded-sm border ${theme.hairline}`}>
              <div className="aspect-[16/9] max-h-[145px] sm:max-h-[168px] w-full" />
            </figure>
          )}
          <div className="flex items-baseline justify-between gap-3 pb-1.5 border-b border-dotted border-current/20">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-semibold tracking-wide">{bRef}</h2>
            </div>
            <span className="font-display text-xs tracking-widest uppercase tabular-nums">
              {bBookMeta?.testament === 'NT' ? 'NT' : 'OT'} · {targetBundle.scripture.verses.length}{' '}
              {ui.versesUnit}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          {targetBundle.scripture.verses.map((v, vIdx) => {
            const compText = companionMap.get(v.verse);
            const isDropCapFirst = vIdx === 0 && v.verse === 1 && !isCjkText;
            const isSelected = isCurrentChapter && selectedVerseNum === v.verse;
            const isHighlighted = isCurrentChapter ? verseHighlights[v.verse] : undefined;
            const savedNote = isCurrentChapter ? verseNotes[v.verse] : undefined;
            const isBookmarked = isCurrentChapter && bookmarkedVerses.has(v.verse);
            return (
              <div key={v.verse} data-measure="verse">
                <p className={`font-serif ${measureFontClasses} ${isDropCapFirst ? 'flow-root' : ''}`}>
                  {isDropCapFirst ? (
                    <>
                      <span className="float-left font-display text-[2.45rem] leading-[0.82] font-bold mr-2 mt-1">
                        {v.text.charAt(0)}
                      </span>
                      <span>{v.text.slice(1)}</span>
                    </>
                  ) : (
                    <>
                      <sup className="font-sans text-[0.68em] font-semibold mr-1.5 tabular-nums">
                        {v.verse}
                      </sup>
                      <span>{v.text}</span>
                    </>
                  )}
                  {isBookmarked && <span className="inline-block w-3 h-3 ml-1.5 align-baseline" />}
                  {savedNote && <span className="inline-flex w-3 h-3 ml-1.5 align-baseline" />}
                </p>
                {compText && <p className={`mt-0.5 pl-4 font-serif ${subFontClass}`}>{compText}</p>}
                {isSelected && (
                  <div className="mt-1.5 mb-1 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 py-1.5 px-2.5 rounded-md border text-[11px] font-sans">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-3 h-3 inline-block" />
                      <span>{ui.bookView.listenButton}</span>
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 inline-block" />
                      <span className="w-4 h-4 rounded-full border inline-block" />
                      <span className="w-4 h-4 rounded-full border inline-block" />
                      <span className="w-4 h-4 rounded-full border inline-block" />
                      {isHighlighted && <span>{ui.clearHighlightLabel}</span>}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-3 h-3 inline-block" />
                      <span>{savedNote ? ui.bookView.editNoteActionLabel : ui.bookView.noteActionLabel}</span>
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-3 h-3 inline-block" />
                      <span>{isBookmarked ? ui.flashcards.shortsSavedButton : ui.flashcards.shortsSaveButton}</span>
                    </span>
                  </div>
                )}
              </div>
            );
          })}

          {/* Reusable split-verse measurement probe for overflowing/giant verses */}
          <div data-measure="split-probe">
            <p className={`font-serif ${measureFontClasses}`}>
              <span
                data-probe-dropcap="true"
                style={{ display: 'none' }}
                className="float-left font-display text-[2.45rem] leading-[0.82] font-bold mr-2 mt-1"
              />
              <sup
                data-probe-sup="true"
                className="font-sans text-[0.68em] font-semibold mr-1.5 tabular-nums"
              />
              <span data-probe-text="true" />
            </p>
            <p
              data-probe-comp="true"
              style={{ display: 'none' }}
              className={`mt-0.5 pl-4 font-serif ${subFontClass}`}
            >
              <span data-probe-comptext="true" />
            </p>
          </div>
        </div>

        <div data-measure="colophon" className="mt-4 pt-3 border-t space-y-1.5">
          {activeDevotional?.title && <p className="font-serif italic text-xs">{activeDevotional.title}</p>}
          <p className="font-sans text-[11px]">{ui.bookView.chapterColophon(bRef)}</p>
        </div>
      </div>
    );
  };

  // Resolve what sits on Static Left, Static Right, and Flipping Leaf (during animation or drag)
  const visibleState = useMemo(() => {
    const currStart = flipState ? flipState.fromSpread : currentSpreadStart;

    if (!isSpread) {
      // Single-page iPad portrait / phone layout
      const currPage = pages[currStart] ?? null;
      if (!flipState) {
        return {
          singleUnderBundle: bundle,
          singleUnderPage: currPage,
          singleFlipBundle: null as LoadedChapterBundle | null,
          singleFlipPage: null as BookPageData | null,
          singleFlipDeg: 0,
          singleFlipOpacity: 1,
          singleShadowOpacity: 0,
        };
      }

      const p = flipState.progress;
      if (flipState.direction === 'next') {
        const nextB = flipState.crossChapter === 'next' ? nextBundle : bundle;
        const nextP =
          flipState.crossChapter === 'next' ? nextPages[0] ?? null : pages[currStart + 1] ?? null;
        const deg = prefersReducedMotion ? 0 : -125 * p;
        const opacity = prefersReducedMotion ? 1 - p : p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1;
        return {
          singleUnderBundle: nextB,
          singleUnderPage: nextP,
          singleFlipBundle: bundle,
          singleFlipPage: currPage,
          singleFlipDeg: deg,
          singleFlipOpacity: opacity,
          singleShadowOpacity: Math.sin(p * Math.PI) * 0.28,
        };
      } else {
        const prevB = flipState.crossChapter === 'prev' ? prevBundle : bundle;
        const prevIdx =
          flipState.crossChapter === 'prev'
            ? Math.max(0, prevPages.length - 1)
            : Math.max(0, currStart - 1);
        const prevP =
          flipState.crossChapter === 'prev' ? prevPages[prevIdx] ?? null : pages[prevIdx] ?? null;
        const deg = prefersReducedMotion ? 0 : -125 * (1 - p);
        const opacity = prefersReducedMotion ? p : p < 0.25 ? Math.min(1, p / 0.25) : 1;
        return {
          singleUnderBundle: bundle,
          singleUnderPage: currPage,
          singleFlipBundle: prevB,
          singleFlipPage: prevP,
          singleFlipDeg: deg,
          singleFlipOpacity: opacity,
          singleShadowOpacity: Math.sin(p * Math.PI) * 0.28,
        };
      }
    }

    // 2-Page Spread Mode (iPad landscape & desktop)
    const currLeft = pages[currStart] ?? null;
    const currRight = pages[currStart + 1] ?? null;

    if (!flipState) {
      return {
        leftBundle: bundle,
        leftPage: currLeft,
        rightBundle: bundle,
        rightPage: currRight,
        flipLeaf: null as null | {
          origin: 'left center' | 'right center';
          sideClass: 'right' | 'left';
          deg: number;
          frontBundle: LoadedChapterBundle | null;
          frontPage: BookPageData | null;
          backBundle: LoadedChapterBundle | null;
          backPage: BookPageData | null;
          shadowStrength: number;
          sheenStrength: number;
        },
      };
    }

    const p = flipState.progress;
    const shadowStrength = Math.sin(p * Math.PI);
    const sheenStrength = Math.sin(p * Math.PI);

    if (flipState.direction === 'next') {
      const targetB = flipState.crossChapter === 'next' ? nextBundle : bundle;
      const targetArr = flipState.crossChapter === 'next' ? nextPages : pages;
      const targetIdx = flipState.crossChapter === 'next' ? 0 : currStart + 2;
      const nextLeft = targetArr[targetIdx] ?? null;
      const nextRight = targetArr[targetIdx + 1] ?? null;

      return {
        leftBundle: bundle,
        leftPage: currLeft,
        rightBundle: targetB,
        rightPage: nextRight,
        flipLeaf: prefersReducedMotion
          ? null
          : {
              origin: 'left center' as const,
              sideClass: 'right' as const,
              deg: -180 * p,
              frontBundle: bundle,
              frontPage: currRight,
              backBundle: targetB,
              backPage: nextLeft,
              shadowStrength,
              sheenStrength,
            },
      };
    } else {
      const targetB = flipState.crossChapter === 'prev' ? prevBundle : bundle;
      const targetArr = flipState.crossChapter === 'prev' ? prevPages : pages;
      const targetIdx =
        flipState.crossChapter === 'prev'
          ? Math.floor(Math.max(0, prevPages.length - 1) / 2) * 2
          : Math.max(0, currStart - 2);
      const prevLeft = targetArr[targetIdx] ?? null;
      const prevRight = targetArr[targetIdx + 1] ?? null;

      return {
        leftBundle: targetB,
        leftPage: prevLeft,
        rightBundle: bundle,
        rightPage: currRight,
        flipLeaf: prefersReducedMotion
          ? null
          : {
              origin: 'right center' as const,
              sideClass: 'left' as const,
              deg: 180 * p,
              frontBundle: bundle,
              frontPage: currLeft,
              backBundle: targetB,
              backPage: prevRight,
              shadowStrength,
              sheenStrength,
            },
      };
    }
  }, [
    isSpread,
    flipState,
    currentSpreadStart,
    pages,
    bundle,
    nextBundle,
    nextPages,
    prevBundle,
    prevPages,
    prefersReducedMotion,
  ]);

  const totalPages = Math.max(1, pages.length);
  const currentPageDisplay = isSpread
    ? pages[currentSpreadStart + 1]
      ? ui.bookView.spreadOf(currentSpreadStart + 1, currentSpreadStart + 2, totalPages)
      : ui.bookView.pageOf(currentSpreadStart + 1, totalPages)
    : ui.bookView.pageOf(currentSpreadStart + 1, totalPages);

  // Subtle book stack thickness shift across 66 books (OT/NT realistic edge balance)
  const bookProgressRatio = useMemo(() => {
    const idx = BIBLE_BOOKS.findIndex((b) => b.slug === activeBookSlug);
    return idx >= 0 ? idx / Math.max(1, BIBLE_BOOKS.length - 1) : 0.65;
  }, [activeBookSlug]);
  const leftStackWidth = Math.round(6 + bookProgressRatio * 10);
  const rightStackWidth = Math.round(16 - bookProgressRatio * 10);

  const pagePaddingClass = isFullScreen
    ? 'h-full px-4 sm:px-6 lg:px-7 py-2.5 sm:py-3.5'
    : 'h-full px-5 sm:px-7 lg:px-9 py-4 sm:py-6';

  return (
    <div
      ref={bookRootRef}
      onPointerMove={(e) => {
        if (isFullScreen && e.pointerType === 'mouse' && e.clientY <= 44) {
          revealFsExit();
        }
      }}
      className={`${
        isFullScreen
          ? `fixed inset-0 z-[35] h-[100dvh] w-full overflow-hidden px-1.5 sm:px-2.5 lg:px-3.5 pt-[max(0.375rem,env(safe-area-inset-top))] ${
              isAudioActive
                ? 'pb-24 sm:pb-24'
                : 'pb-[max(0.375rem,env(safe-area-inset-bottom))]'
            }`
          : 'min-h-[calc(100vh-56px)] px-3 sm:px-6 lg:px-10 py-3 sm:py-5'
      } ${theme.deskBg} transition-colors duration-200 flex flex-col justify-between select-none`}
    >
      {/* Hidden offscreen measurers for exact pixel-accurate page packing */}
      {renderMeasureTemplate(measurerRef, bundle, secondaryVerseMap)}
      {renderMeasureTemplate(prevMeasurerRef, prevBundle, prevSecondaryVerseMap)}
      {renderMeasureTemplate(nextMeasurerRef, nextBundle, nextSecondaryVerseMap)}

      {/* Full-Screen Floating Exit Control (only shown temporarily on top-edge hover or tap) */}
      {isFullScreen && fsExitVisible && (
        <div
          data-no-flip="true"
          className="fixed top-[max(0.75rem,env(safe-area-inset-top))] right-3 z-40 flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => {
              const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
              if (now - fsExitRevealedAtRef.current < EXIT_REVEAL_CLICK_GUARD_MS) {
                return;
              }
              setFsExitVisible(false);
              setFullScreenMode(false);
            }}
            aria-label={ui.bookView.exitFullScreenAria}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#1d1713]/85 text-[#f6efe4] border border-amber-200/25 shadow-lg backdrop-blur-xs text-xs font-medium hover:bg-[#2c231d] cursor-pointer"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>{ui.bookView.exitFullScreenLabel}</span>
          </button>
        </div>
      )}

      {/* Compact Archival Book Toolbar (hidden in Full Screen to devote all space to scripture) */}
      {!isFullScreen && (
      <div
        className="max-w-[1180px] w-full mx-auto mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
      >
        {/* Left: Book / Chapter Picker + Index */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (isFullScreen && viewportWidth >= 1024) {
                setFullScreenMode(false);
              }
              onOpenIndex();
            }}
            className="inline-flex items-center gap-1.5 h-9 px-3 bg-white/85 dark:bg-[#241f1c] text-bible-900 dark:text-[#f3ece6] border border-bible-200 dark:border-[#3c332d] rounded-lg hover:border-bible-400 dark:hover:border-[#63544b] transition-colors whitespace-nowrap shrink-0 font-medium"
          >
            <List className="w-3.5 h-3.5" />
            <span>{ui.bookView.indexButton}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCoverView((v) => !v)}
            aria-pressed={isCoverView}
            title={ui.bookView.openBookCoverButton}
            className={`inline-flex items-center gap-1.5 h-9 px-2.5 border rounded-lg transition-colors whitespace-nowrap shrink-0 font-medium cursor-pointer ${
              isCoverView
                ? 'bg-bible-800 dark:bg-[#7c5c4c] text-white border-bible-800 dark:border-[#7c5c4c]'
                : 'bg-white/85 dark:bg-[#241f1c] text-bible-900 dark:text-[#f3ece6] border-bible-200 dark:border-[#3c332d] hover:border-bible-400 dark:hover:border-[#63544b]'
            }`}
          >
            <Book className="w-3.5 h-3.5" />
            <span>{ui.bookView.coverButton}</span>
          </button>

          <select
            aria-label={ui.bookView.bookSelectAria}
            value={activeBookSlug}
            onChange={(e) => onSelectChapter(e.target.value, 1)}
            className="h-9 pl-2.5 pr-7 bg-white/85 dark:bg-[#241f1c] text-bible-900 dark:text-[#f3ece6] border border-bible-200 dark:border-[#3c332d] rounded-lg font-display font-semibold text-xs hover:border-bible-400 dark:hover:border-[#63544b] cursor-pointer"
          >
            {BIBLE_BOOKS.map((b) => (
              <option key={b.slug} value={b.slug}>
                {getBookName(b, lang)}
              </option>
            ))}
          </select>

          <select
            aria-label={ui.bookView.chapterSelectAria}
            value={activeChapter}
            onChange={(e) => onSelectChapter(activeBookSlug, Number(e.target.value))}
            className="h-9 pl-2.5 pr-7 bg-white/85 dark:bg-[#241f1c] text-bible-900 dark:text-[#f3ece6] border border-bible-200 dark:border-[#3c332d] rounded-lg font-sans font-semibold text-xs tabular-nums hover:border-bible-400 dark:hover:border-[#63544b] cursor-pointer"
          >
            {Array.from({ length: bookMeta?.chapters ?? 1 }, (_, i) => i + 1).map((ch) => (
              <option key={ch} value={ch}>
                {lang === 'zh' || lang === 'zh-CN' ? `第 ${ch} 章` : `Ch. ${ch}`}
              </option>
            ))}
          </select>

          {/* Language & Script Quick Switch */}
          <div className="inline-flex items-center p-0.5 bg-white/85 dark:bg-[#241f1c] border border-bible-200 dark:border-[#3c332d] rounded-lg">
            <button
              type="button"
              onClick={() => {
                if (lang !== 'en') onTogglePrimaryLang();
              }}
              className={`h-7 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-bible-800 dark:bg-[#7c5c4c] text-white'
                  : 'text-bible-700 dark:text-[#c7b5a8]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => {
                if (lang === 'en') onTogglePrimaryLang();
              }}
              className={`h-7 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                lang !== 'en'
                  ? 'bg-bible-800 dark:bg-[#7c5c4c] text-white'
                  : 'text-bible-700 dark:text-[#c7b5a8]'
              }`}
            >
              中文
            </button>
          </div>

          {lang !== 'en' && (
            <button
              type="button"
              onClick={onToggleChineseScript}
              aria-label={ui.scriptToggleAria(chineseScript === 'zh')}
              className="h-9 px-2.5 bg-white/85 dark:bg-[#241f1c] text-bible-900 dark:text-[#f3ece6] border border-bible-200 dark:border-[#3c332d] rounded-lg text-xs font-medium whitespace-nowrap"
            >
              {chineseScript === 'zh' ? ui.scriptTraditionalShort : ui.scriptSimplifiedShort}
            </button>
          )}
        </div>

        {/* Right: Paper Tone, Typography, Spread Toggle, Audio, Sound & Study Reader */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleBilingual}
            aria-pressed={isBilingual}
            className={`h-9 px-2.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
              isBilingual
                ? 'bg-bible-800 dark:bg-[#7c5c4c] text-white border-bible-800 dark:border-[#7c5c4c]'
                : 'bg-white/85 dark:bg-[#241f1c] text-bible-800 dark:text-[#e3d7cd] border-bible-200 dark:border-[#3c332d]'
            }`}
          >
            {ui.bilingualButton}
          </button>

          {/* Font Size S / M / L */}
          <div
            role="group"
            aria-label={ui.fontSizeAria}
            className="inline-flex items-center p-0.5 bg-white/85 dark:bg-[#241f1c] border border-bible-200 dark:border-[#3c332d] rounded-lg"
          >
            {(['sm', 'md', 'lg'] as ReaderFontSize[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onFontSizeChange(sz)}
                aria-pressed={fontSize === sz}
                className={`h-7 px-2 rounded-md text-xs font-serif font-semibold transition-colors ${
                  fontSize === sz
                    ? 'bg-bible-800 dark:bg-[#7c5c4c] text-white'
                    : 'text-bible-700 dark:text-[#c7b5a8]'
                }`}
              >
                {sz === 'sm' ? 'A-' : sz === 'md' ? 'A' : 'A+'}
              </button>
            ))}
          </div>

          {/* Paper Tone Selector */}
          <div
            role="group"
            aria-label={ui.bookView.paperParchment}
            className="inline-flex items-center p-0.5 bg-white/85 dark:bg-[#241f1c] border border-bible-200 dark:border-[#3c332d] rounded-lg"
          >
            <button
              type="button"
              onClick={() => {
                setPaperTheme('parchment');
                if (isDarkMode) onToggleDarkMode();
              }}
              title={ui.bookView.paperParchment}
              aria-label={ui.bookView.paperParchment}
              aria-pressed={paperTheme === 'parchment'}
              className={`h-7 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                paperTheme === 'parchment'
                  ? 'bg-[#e6d7ba] text-[#2b211a] font-semibold'
                  : 'text-bible-700 dark:text-[#c7b5a8]'
              }`}
            >
              {ui.bookView.paperParchment}
            </button>
            <button
              type="button"
              onClick={() => {
                setPaperTheme('linen');
                if (isDarkMode) onToggleDarkMode();
              }}
              title={ui.bookView.paperLinen}
              aria-label={ui.bookView.paperLinen}
              aria-pressed={paperTheme === 'linen'}
              className={`h-7 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                paperTheme === 'linen'
                  ? 'bg-white text-stone-900 shadow-sm font-semibold'
                  : 'text-bible-700 dark:text-[#c7b5a8]'
              }`}
            >
              <Sun className="w-3.5 h-3.5 inline sm:hidden" />
              <span className="hidden sm:inline">{ui.bookView.paperLinen}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPaperTheme('night');
                if (!isDarkMode) onToggleDarkMode();
              }}
              title={ui.bookView.paperNight}
              aria-label={ui.bookView.paperNight}
              aria-pressed={paperTheme === 'night'}
              className={`h-7 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                paperTheme === 'night'
                  ? 'bg-[#362b25] text-amber-200 font-semibold'
                  : 'text-bible-700 dark:text-[#c7b5a8]'
              }`}
            >
              <Moon className="w-3.5 h-3.5 inline sm:hidden" />
              <span className="hidden sm:inline">{ui.bookView.paperNight}</span>
            </button>
          </div>

          {canShowSpread && (
            <button
              type="button"
              onClick={() => setPreferSpread((v) => !v)}
              title={preferSpread ? ui.bookView.singlePageLabel : ui.bookView.spreadLabel}
              className="inline-flex items-center gap-1.5 h-9 px-2.5 bg-white/85 dark:bg-[#241f1c] text-bible-800 dark:text-[#e3d7cd] border border-bible-200 dark:border-[#3c332d] rounded-lg text-xs font-medium whitespace-nowrap"
            >
              {preferSpread ? (
                <BookOpen className="w-3.5 h-3.5" />
              ) : (
                <Columns2 className="w-3.5 h-3.5" />
              )}
              <span className="hidden xl:inline">
                {preferSpread ? ui.bookView.spreadLabel : ui.bookView.singlePageLabel}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-label={soundEnabled ? ui.bookView.turnSoundOn : ui.bookView.turnSoundOff}
            title={soundEnabled ? ui.bookView.turnSoundOn : ui.bookView.turnSoundOff}
            className="inline-flex items-center justify-center w-9 h-9 bg-white/85 dark:bg-[#241f1c] text-bible-800 dark:text-[#e3d7cd] border border-bible-200 dark:border-[#3c332d] rounded-lg transition-colors shrink-0"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 opacity-60" />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (isAudioActive) {
                onTogglePlayAudio();
              } else {
                onPlayPodcast();
              }
            }}
            className="inline-flex items-center gap-1.5 h-9 px-3 bg-bible-800 hover:bg-bible-900 dark:bg-[#7c5c4c] dark:hover:bg-[#8e6a59] text-white rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            {isAudioActive && isAudioPlaying ? (
              <Pause className="w-3.5 h-3.5" />
            ) : isAudioActive ? (
              <Square className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            <span>
              {isAudioActive && isAudioPlaying
                ? ui.bookView.stopListenButton
                : ui.bookView.listenButton}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsMoreMenuOpen(false);
              setIsSearchOpen(true);
            }}
            aria-label={ui.bookView.searchButton}
            title={`${ui.bookView.searchButton} (/)`}
            className="inline-flex items-center gap-1.5 h-9 px-2.5 bg-white/85 dark:bg-[#241f1c] text-bible-900 dark:text-[#f3ece6] border border-bible-200 dark:border-[#3c332d] hover:border-bible-400 dark:hover:border-[#63544b] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{ui.bookView.searchButton}</span>
          </button>

          {/* Compact Views, Offline Study Tools & Narrator Voice Popover */}
          <div ref={moreMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setIsMoreMenuOpen((v) => !v)}
              aria-expanded={isMoreMenuOpen}
              aria-label={ui.bookView.moreMenuAria}
              title={ui.bookView.moreMenuAria}
              className={`inline-flex items-center gap-1.5 h-9 px-2.5 border rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isMoreMenuOpen
                  ? 'bg-bible-800 dark:bg-[#7c5c4c] text-white border-bible-800 dark:border-[#7c5c4c]'
                  : 'bg-white/85 dark:bg-[#241f1c] text-bible-900 dark:text-[#f3ece6] border-bible-200 dark:border-[#3c332d] hover:border-bible-400 dark:hover:border-[#63544b]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{ui.bookView.moreMenuButton}</span>
            </button>

            {isMoreMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl bg-white dark:bg-[#1f1a17] border border-bible-200 dark:border-[#3c332d] shadow-2xl p-3 z-50 space-y-3 text-xs text-bible-900 dark:text-[#f3ece6]">
                <div className="space-y-1">
                  <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-bible-500 dark:text-[#9c897c]">
                    {ui.bookView.viewsSectionLabel}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreMenuOpen(false);
                      if (isFullScreen) setFullScreenMode(false);
                      onOpenStudyReader();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-bible-50 dark:hover:bg-[#2b2420] text-left font-medium cursor-pointer"
                  >
                    <BookOpenText className="w-4 h-4 text-bible-700 dark:text-[#c7b5a8]" />
                    <span>{ui.bookView.studyViewButton}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreMenuOpen(false);
                      if (isFullScreen) setFullScreenMode(false);
                      onOpenFlashcards();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-bible-50 dark:hover:bg-[#2b2420] text-left font-medium cursor-pointer"
                  >
                    <Layers className="w-4 h-4 text-bible-700 dark:text-[#c7b5a8]" />
                    <span>{ui.nav.flashcards}</span>
                  </button>
                </div>

                <div className="border-t border-bible-100 dark:border-[#302823] pt-2.5 space-y-1">
                  <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-bible-500 dark:text-[#9c897c]">
                    {ui.bookView.toolsSectionLabel}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreMenuOpen(false);
                      onOpenGallery();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-bible-50 dark:hover:bg-[#2b2420] text-left font-medium cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4 text-bible-700 dark:text-[#c7b5a8]" />
                    <span>{ui.nav.gallery}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreMenuOpen(false);
                      onOpenReadingPlans();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-bible-50 dark:hover:bg-[#2b2420] text-left font-medium cursor-pointer"
                  >
                    <CalendarCheck className="w-4 h-4 text-bible-700 dark:text-[#c7b5a8]" />
                    <span>{ui.nav.plans}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreMenuOpen(false);
                      onOpenHistory();
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-bible-50 dark:hover:bg-[#2b2420] text-left font-medium cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Library className="w-4 h-4 text-bible-700 dark:text-[#c7b5a8]" />
                      <span>{ui.nav.library}</span>
                    </span>
                    {libraryCount > 0 && (
                      <span className="text-[11px] tabular-nums text-bible-500 dark:text-[#9c897c]">
                        {libraryCount}
                      </span>
                    )}
                  </button>
                </div>

                {onVoiceURIChange && (
                  <div className="border-t border-bible-100 dark:border-[#302823] pt-2.5 px-1 space-y-1.5">
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-bible-500 dark:text-[#9c897c]">
                      {ui.narratorLabel}
                    </label>
                    <select
                      aria-label={ui.voicePickerAria}
                      value={
                        isAutoOsVoice(selectedVoiceURI) ||
                        osVoices.some((v) => v.voiceURI === selectedVoiceURI)
                          ? isAutoOsVoice(selectedVoiceURI)
                            ? OS_AUTO_VOICE_ID
                            : selectedVoiceURI
                          : OS_AUTO_VOICE_ID
                      }
                      onChange={(e) => onVoiceURIChange(e.target.value)}
                      className="w-full h-8 pl-2 pr-6 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-[#faf7f2] dark:bg-[#2a231f] border border-bible-200 dark:border-[#3c332d] rounded-md truncate cursor-pointer"
                    >
                      <option value={OS_AUTO_VOICE_ID}>
                        {autoVoiceName ? `${ui.voicePickerAuto} · ${autoVoiceName}` : ui.voicePickerAuto}
                      </option>
                      {osVoices.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setFullScreenMode(true)}
            aria-label={isFullScreen ? ui.bookView.exitFullScreenAria : ui.bookView.enterFullScreenAria}
            title={isFullScreen ? ui.bookView.exitFullScreenLabel : ui.bookView.enterFullScreenLabel}
            aria-pressed={isFullScreen}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isFullScreen
                ? 'bg-bible-800 dark:bg-[#7c5c4c] text-white border-bible-800 dark:border-[#7c5c4c]'
                : 'bg-white/85 dark:bg-[#241f1c] text-bible-900 dark:text-[#f3ece6] border-bible-200 dark:border-[#3c332d] hover:border-bible-400'
            }`}
          >
            {isFullScreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
            <span>
              {isFullScreen ? ui.bookView.exitFullScreenLabel : ui.bookView.enterFullScreenLabel}
            </span>
          </button>

          {!isFullScreen && (
            <button
              type="button"
              onClick={onOpenStudyReader}
              className="inline-flex items-center gap-1.5 h-9 px-3 bg-white/85 dark:bg-[#241f1c] text-bible-900 dark:text-[#f3ece6] border border-bible-200 dark:border-[#3c332d] hover:border-bible-400 rounded-lg text-xs font-medium whitespace-nowrap shrink-0"
            >
              <BookOpenText className="w-3.5 h-3.5" />
              <span>{ui.bookView.studyViewButton}</span>
            </button>
          )}
        </div>
      </div>
      )}

      {/* Ribbon Bookmark Resume Pill (Pick Up Where You Left Off) */}
      {!isFullScreen && (resumeCandidate || bookResumeNotice) && (
        <div
          className="max-w-[1140px] w-full mx-auto mb-2 flex items-center justify-center"
        >
          {resumeCandidate && onResumeSession ? (
            <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-lg bg-white/90 dark:bg-[#241f1c]/95 border border-bible-200 dark:border-[#3c332d] shadow-xs text-xs">
              <span className="inline-block w-2 h-3 bg-[#992b2b] rounded-b-[1px]" aria-hidden="true" />
              <span className="text-bible-600 dark:text-[#a99889]">{ui.continueReadingPrefix}</span>
              <span className="font-display font-semibold text-bible-900 dark:text-[#f3ece6]">
                {(() => {
                  const b = getBookBySlug(resumeCandidate.bookSlug);
                  const base = `${b ? getBookName(b, lang) : resumeCandidate.bookSlug} ${resumeCandidate.chapter}`;
                  return typeof resumeCandidate.bookPage === 'number' && resumeCandidate.bookPage > 0
                    ? `${base} · p. ${resumeCandidate.bookPage + 1}`
                    : base;
                })()}
              </span>
              <button
                type="button"
                onClick={() => onResumeSession(resumeCandidate)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-bible-800 hover:bg-bible-900 dark:bg-[#7c5c4c] dark:hover:bg-[#8e6a59] text-white font-medium cursor-pointer"
              >
                <span>{ui.resumeReadingButton}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
              {onDismissResumeCandidate && (
                <button
                  type="button"
                  onClick={onDismissResumeCandidate}
                  aria-label={ui.dismissBannerAria}
                  className="p-0.5 rounded text-bible-500 hover:text-bible-900 dark:hover:text-[#f3ece6] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : bookResumeNotice ? (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-white/90 dark:bg-[#241f1c]/95 border border-bible-200 dark:border-[#3c332d] shadow-xs text-xs text-bible-800 dark:text-[#e3d7cd]">
              <span className="inline-block w-2 h-3 bg-[#992b2b] rounded-b-[1px]" aria-hidden="true" />
              <span className="font-medium">
                {(() => {
                  const b = getBookBySlug(bookResumeNotice.bookSlug);
                  const localRef = `${b ? getBookName(b, lang) : bookResumeNotice.bookSlug} ${bookResumeNotice.chapter}`;
                  return ui.bookView.resumedFromBookmark(localRef, bookResumeNotice.page);
                })()}
              </span>
              {onDismissBookResumeNotice && (
                <button
                  type="button"
                  onClick={onDismissBookResumeNotice}
                  aria-label={ui.dismissBannerAria}
                  className="p-0.5 rounded text-bible-500 hover:text-bible-900 dark:hover:text-[#f3ece6] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* Physical Bound Bible Stage (iPad-scale 2-page spread or 1-page volume) */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center my-auto">
        <div
          ref={stageRef}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          onPointerLeave={() => setCornerHoverSide(null)}
          style={{
            height: `${bookHeightPx}px`,
            maxHeight: isFullScreen ? '100%' : undefined,
          }}
          className={`bible-book-scene relative w-full ${
            isCoverView
              ? isFullScreen
                ? 'max-w-[540px]'
                : 'max-w-[460px]'
              : isSpread
                ? isFullScreen
                  ? 'max-w-none'
                  : 'max-w-[1140px]'
                : isFullScreen
                  ? 'max-w-[920px]'
                  : 'max-w-[580px]'
          } mx-auto touch-pan-y`}
        >
          {isCoverView ? (
            /* Closed Heirloom Leather Holy Bible Front Cover */
            <button
              type="button"
              onClick={() => setIsCoverView(false)}
              aria-label={ui.bookView.openBookCoverButton}
              className={`group bible-book-leather relative w-full h-full rounded-[14px] ${
                isFullScreen ? 'p-2.5 sm:p-3.5' : 'p-2.5 sm:p-3.5'
              } flex items-stretch text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300`}
            >
              {/* Bound Left Spine Hinge */}
              <div
                aria-hidden="true"
                className="w-3 sm:w-4 shrink-0 rounded-l-[8px] border-r border-amber-300/20 bg-gradient-to-r from-black/45 via-amber-900/15 to-black/35"
              />

              {/* Painted Leather Cover Plate */}
              <div className="relative flex-1 min-w-0 rounded-r-[8px] rounded-l-[3px] overflow-hidden border border-[#c5963a]/55 bg-[#241610]">
                {!coverArtError ? (
                  <img
                    src={BIBLE_COVER_ARTWORK.url}
                    alt={ui.bookView.title}
                    referrerPolicy="no-referrer"
                    onError={() => setCoverArtError(true)}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-8 text-center bg-gradient-to-b from-[#3c261c] to-[#1d120d]">
                    <Book className="w-12 h-12 text-amber-300/80" />
                    <span className="font-display text-xl font-semibold tracking-wide text-amber-100">
                      {ui.bookView.title}
                    </span>
                  </div>
                )}

                {/* Bottom Scrim & Embossed Open Prompt */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 pt-16 pb-5 px-5 sm:px-6 bg-gradient-to-t from-black/88 via-black/58 to-transparent space-y-1.5">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-amber-200/90 tabular-nums">
                    {ui.bookView.coverEditionKicker}
                  </p>
                  <h2 className="font-display text-lg sm:text-xl font-semibold text-white tracking-wide">
                    {ui.bookView.title}
                  </h2>
                  <div className="pt-1 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-100 group-hover:text-white">
                      <span>{ui.bookView.openBookCoverButton}</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                  <p className="text-[11px] text-white/75">
                    {ui.bookView.coverOpenHint}
                  </p>
                </div>
              </div>
            </button>
          ) : (
          /* Hardbound Leather Cover Outer Shell */
          <div
            className={`bible-book-leather relative w-full h-full rounded-[14px] ${
              isFullScreen ? 'p-[5px] sm:p-[7px]' : 'p-[8px] sm:p-[11px]'
            } flex items-stretch`}
          >
            {/* Crimson Silk Bookmark Ribbon anchored in center spine / top */}
            {!isFullScreen && (
              <button
                type="button"
                onClick={() => onToggleChapterBookmark(activeBookSlug, activeChapter)}
                aria-label={
                  isChapterBookmarked ? ui.bookView.ribbonSavedAria : ui.bookView.ribbonSaveAria
                }
                title={
                  isChapterBookmarked ? ui.bookView.ribbonSavedAria : ui.bookView.ribbonSaveAria
                }
                className={`book-ribbon-bookmark absolute z-30 ${
                  isSpread ? 'left-1/2 -translate-x-1/2' : 'right-9'
                } -top-1 w-6 transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                  isChapterBookmarked
                    ? `${theme.bookmarkFill} h-14 sm:h-16 shadow-md`
                    : 'bg-[#6b2a2a]/70 hover:bg-[#8a2d2d] h-9 sm:h-10 opacity-80 hover:opacity-100'
                }`}
              >
                <span className="sr-only">
                  {isChapterBookmarked ? ui.bookView.ribbonSavedAria : ui.bookView.ribbonSaveAria}
                </span>
              </button>
            )}

            {/* Left Page Edges Stack */}
            {isSpread && (
              <div
                style={{ width: `${leftStackWidth}px` }}
                className={`block shrink-0 rounded-l-[5px] border-y border-l ${
                  paperTheme === 'night'
                    ? 'border-[#7a5718]/85 book-page-stack-night-left'
                    : 'border-[#9a7022]/85 book-page-stack-left'
                }`}
              />
            )}

            {/* Open Book Paper Leaves Interior */}
            <div className="relative flex-1 min-w-0 flex items-stretch rounded-[5px] overflow-visible">
              {isSpread ? (
                /* 2-PAGE SPREAD (iPad Landscape / Desktop) */
                <>
                  {/* Left Static Page */}
                  <div
                    className={`relative flex-1 min-w-0 ${theme.pageBg} rounded-l-[4px] overflow-hidden border-y border-l ${
                      paperTheme === 'night' ? 'border-[#8a6520]/45' : 'border-[#c5963a]/55'
                    }`}
                  >
                    {/* Inner Gutter Curvature Shadow */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 w-10 z-10"
                      style={{
                        background:
                          paperTheme === 'night'
                            ? 'linear-gradient(to left, rgba(0,0,0,0.52) 0%, rgba(0,0,0,0.16) 40%, transparent 100%)'
                            : 'linear-gradient(to left, rgba(58,38,22,0.17) 0%, rgba(58,38,22,0.05) 42%, transparent 100%)',
                      }}
                    />

                    {/* Cast shadow during backward flip onto static left */}
                    {flipState?.direction === 'prev' && visibleState.flipLeaf && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-20"
                        style={{
                          background: 'rgba(18, 10, 4, 1)',
                          opacity: visibleState.flipLeaf.shadowStrength * 0.24,
                        }}
                      />
                    )}

                    {/* Cast shadow during forward flip landing on left */}
                    {flipState?.direction === 'next' &&
                      visibleState.flipLeaf &&
                      flipState.progress > 0.5 && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 z-20"
                          style={{
                            background:
                              'linear-gradient(to left, rgba(18,10,4,0.22), transparent 55%)',
                            opacity: (1 - (flipState.progress - 0.5) * 2) * 0.85,
                          }}
                        />
                      )}

                    {/* Subtle Corner Curl Invitation on Left Hover */}
                    {cornerHoverSide === 'left' && !flipState && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 left-0 w-10 h-10 z-20 transition-opacity duration-200"
                        style={{
                          background:
                            'linear-gradient(135deg, rgba(0,0,0,0.16) 0%, rgba(255,255,255,0.4) 48%, transparent 52%)',
                        }}
                      />
                    )}

                    {/* Actual Page Inner Box (also drives ResizeObserver measurements) */}
                    <div
                      ref={pageSlotRef}
                      className={pagePaddingClass}
                    >
                      {renderPageContent(
                        visibleState.leftBundle ?? bundle,
                        visibleState.leftPage ?? null,
                        'left',
                        true
                      )}
                    </div>
                  </div>

                  {/* Central Bound Spine Fold */}
                  <div
                    aria-hidden="true"
                    className="w-[3px] shrink-0 z-20"
                    style={{
                      background:
                        paperTheme === 'night'
                          ? 'linear-gradient(to right, #0a0807, #2b221c, #0a0807)'
                          : 'linear-gradient(to right, rgba(66,44,28,0.34), rgba(160,130,104,0.18), rgba(66,44,28,0.36))',
                    }}
                  />

                  {/* Right Static Page */}
                  <div
                    className={`relative flex-1 min-w-0 ${theme.pageBg} rounded-r-[4px] overflow-hidden border-y border-r ${
                      paperTheme === 'night' ? 'border-[#8a6520]/45' : 'border-[#c5963a]/55'
                    }`}
                  >
                    {/* Inner Gutter Curvature Shadow */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-10 z-10"
                      style={{
                        background:
                          paperTheme === 'night'
                            ? 'linear-gradient(to right, rgba(0,0,0,0.56) 0%, rgba(0,0,0,0.18) 42%, transparent 100%)'
                            : 'linear-gradient(to right, rgba(58,38,22,0.19) 0%, rgba(58,38,22,0.06) 44%, transparent 100%)',
                      }}
                    />

                    {/* Cast shadow during forward flip onto static right */}
                    {flipState?.direction === 'next' && visibleState.flipLeaf && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-20"
                        style={{
                          background: 'rgba(18, 10, 4, 1)',
                          opacity: visibleState.flipLeaf.shadowStrength * 0.25,
                        }}
                      />
                    )}

                    {/* Subtle Corner Curl Invitation on Right Hover */}
                    {cornerHoverSide === 'right' && !flipState && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 right-0 w-10 h-10 z-20 transition-opacity duration-200"
                        style={{
                          background:
                            'linear-gradient(225deg, rgba(0,0,0,0.16) 0%, rgba(255,255,255,0.4) 48%, transparent 52%)',
                        }}
                      />
                    )}

                    <div className={pagePaddingClass}>
                      {renderPageContent(
                        visibleState.rightBundle ?? bundle,
                        visibleState.rightPage ?? null,
                        'right'
                      )}
                    </div>
                  </div>

                  {/* 3D Animated Turning Sheet (pivoted cleanly on central spine) */}
                  {visibleState.flipLeaf && (
                    <div
                      aria-hidden="true"
                      style={{
                        transformOrigin: visibleState.flipLeaf.origin,
                        transform: `rotateY(${visibleState.flipLeaf.deg}deg)`,
                      }}
                      className={`book-flip-leaf pointer-events-none absolute inset-y-0 z-30 ${
                        visibleState.flipLeaf.sideClass === 'right'
                          ? 'right-0 w-[calc(50%-1.5px)]'
                          : 'left-0 w-[calc(50%-1.5px)]'
                      }`}
                    >
                      {/* Front Face of Turning Sheet */}
                      <div
                        className={`book-flip-face absolute inset-0 ${theme.pageBg} ${
                          visibleState.flipLeaf.sideClass === 'right'
                            ? 'rounded-r-[4px] border-y border-r'
                            : 'rounded-l-[4px] border-y border-l'
                        } ${theme.hairline} overflow-hidden shadow-xl`}
                      >
                        <div className={pagePaddingClass}>
                          {renderPageContent(
                            visibleState.flipLeaf.frontBundle,
                            visibleState.flipLeaf.frontPage,
                            visibleState.flipLeaf.sideClass
                          )}
                        </div>
                        {/* Dynamic Page Curvature Shading & Specular Paper Glint */}
                        <div
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background:
                              visibleState.flipLeaf.sideClass === 'right'
                                ? 'linear-gradient(to left, rgba(0,0,0,0.22) 0%, rgba(255,255,255,0.16) 32%, rgba(0,0,0,0.14) 100%)'
                                : 'linear-gradient(to right, rgba(0,0,0,0.22) 0%, rgba(255,255,255,0.16) 32%, rgba(0,0,0,0.14) 100%)',
                            opacity: 0.35 + visibleState.flipLeaf.sheenStrength * 0.65,
                          }}
                        />
                      </div>

                      {/* Back Face of Turning Sheet */}
                      <div
                        className={`book-flip-face-back absolute inset-0 ${theme.pageBg} ${
                          visibleState.flipLeaf.sideClass === 'right'
                            ? 'rounded-l-[4px] border-y border-l'
                            : 'rounded-r-[4px] border-y border-r'
                        } ${theme.hairline} overflow-hidden shadow-xl`}
                      >
                        <div className={pagePaddingClass}>
                          {renderPageContent(
                            visibleState.flipLeaf.backBundle,
                            visibleState.flipLeaf.backPage,
                            visibleState.flipLeaf.sideClass === 'right' ? 'left' : 'right'
                          )}
                        </div>
                        <div
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background:
                              visibleState.flipLeaf.sideClass === 'right'
                                ? 'linear-gradient(to right, rgba(0,0,0,0.2) 0%, rgba(255,255,255,0.14) 38%, rgba(0,0,0,0.12) 100%)'
                                : 'linear-gradient(to left, rgba(0,0,0,0.2) 0%, rgba(255,255,255,0.14) 38%, rgba(0,0,0,0.12) 100%)',
                            opacity: 0.35 + visibleState.flipLeaf.sheenStrength * 0.65,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                /* SINGLE-PAGE MODE (iPad Portrait / Phone) */
                <div
                  className={`relative flex-1 min-w-0 ${theme.pageBg} rounded-[4px] overflow-hidden border ${
                    paperTheme === 'night' ? 'border-[#8a6520]/45' : 'border-[#c5963a]/55'
                  }`}
                >
                  {/* Spine Binding Shadow Along Left Edge */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-7 z-10"
                    style={{
                      background:
                        paperTheme === 'night'
                          ? 'linear-gradient(to right, rgba(0,0,0,0.5) 0%, transparent 100%)'
                          : 'linear-gradient(to right, rgba(58,38,22,0.14) 0%, transparent 100%)',
                    }}
                  />

                  <div ref={pageSlotRef} className={pagePaddingClass}>
                    {renderPageContent(
                      visibleState.singleUnderBundle ?? bundle,
                      visibleState.singleUnderPage ?? null,
                      'single',
                      true
                    )}
                  </div>

                  {/* Under-page shadow during turn */}
                  {flipState && (visibleState.singleShadowOpacity ?? 0) > 0 && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-20"
                      style={{
                        background: 'rgba(18, 10, 4, 1)',
                        opacity: visibleState.singleShadowOpacity ?? 0,
                      }}
                    />
                  )}

                  {/* Single-page 3D swinging leaf */}
                  {flipState && visibleState.singleFlipPage && (
                    <div
                      aria-hidden="true"
                      style={{
                        transformOrigin: 'left center',
                        transform: `rotateY(${visibleState.singleFlipDeg}deg)`,
                        opacity: visibleState.singleFlipOpacity,
                      }}
                      className={`book-flip-leaf pointer-events-none absolute inset-0 z-30 ${theme.pageBg} rounded-[4px] border ${theme.hairline} shadow-2xl overflow-hidden`}
                    >
                      <div className={`book-flip-face ${pagePaddingClass}`}>
                        {renderPageContent(
                          visibleState.singleFlipBundle,
                          visibleState.singleFlipPage,
                          'single'
                        )}
                      </div>
                      <div
                        className="book-flip-face-back absolute inset-0"
                        style={{
                          background:
                            paperTheme === 'night'
                              ? 'linear-gradient(to right, #231c18, #1a1411)'
                              : 'linear-gradient(to right, #f3ebda, #e8dcc4)',
                        }}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Page Edges Stack */}
            <div
              style={{ width: `${isSpread ? rightStackWidth : 8}px` }}
              className={`block shrink-0 rounded-r-[5px] border-y border-r ${
                paperTheme === 'night'
                  ? 'border-[#7a5718]/85 book-page-stack-night-right'
                  : 'border-[#9a7022]/85 book-page-stack-right'
              }`}
            />
          </div>
          )}

          {/* Floating Desktop / iPad Prev & Next Side Edge Buttons */}
          {!isFullScreen && !isCoverView && (
            <>
              <button
                type="button"
                disabled={!canGoPrev || Boolean(flipState)}
                onClick={() => triggerFlip('prev')}
                aria-label={ui.bookView.prevPageAria}
                className="hidden md:flex items-center justify-center absolute -left-5 lg:-left-7 top-1/2 -translate-y-1/2 z-30 w-10 h-14 rounded-full bg-white/90 dark:bg-[#241f1c]/95 text-bible-900 dark:text-[#f3ece6] border border-bible-200 dark:border-[#3c332d] shadow-md hover:scale-105 disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <button
                type="button"
                disabled={!canGoNext || Boolean(flipState)}
                onClick={() => triggerFlip('next')}
                aria-label={ui.bookView.nextPageAria}
                className="hidden md:flex items-center justify-center absolute -right-5 lg:-right-7 top-1/2 -translate-y-1/2 z-30 w-10 h-14 rounded-full bg-white/90 dark:bg-[#241f1c]/95 text-bible-900 dark:text-[#f3ece6] border border-bible-200 dark:border-[#3c332d] shadow-md hover:scale-105 disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Bottom Book Scrubber & Tactile Navigation Bar */}
      {!isFullScreen && !isCoverView && (
      <div
        className="max-w-[1140px] w-full mx-auto mt-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
      >
        <button
          type="button"
          disabled={!canGoPrev || Boolean(flipState)}
          onClick={() => triggerFlip('prev')}
          aria-label={ui.bookView.prevPageAria}
          className="inline-flex items-center gap-1.5 h-10 px-3.5 bg-white/85 dark:bg-[#241f1c] text-bible-900 dark:text-[#f3ece6] border border-bible-200 dark:border-[#3c332d] rounded-lg font-medium disabled:opacity-35 transition-colors whitespace-nowrap cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{ui.prevButton}</span>
        </button>

        <div className="flex flex-col items-center gap-1 min-w-[200px]">
          <div className="flex items-center gap-2 text-bible-800 dark:text-[#e3d7cd] font-medium tabular-nums">
            <span>{localizedBookName} {activeChapter}</span>
            <span aria-hidden="true">·</span>
            <span>{currentPageDisplay}</span>
          </div>

          {/* Page Indicator Dots inside Current Chapter */}
          {pages.length > 1 && (
            <div className="flex items-center gap-1.5">
              {Array.from(
                { length: isSpread ? Math.ceil(pages.length / 2) : pages.length },
                (_, idx) => {
                  const target = idx * stepSize;
                  const active = currentSpreadStart === target;
                  return (
                    <button
                      key={idx}
                      type="button"
                      aria-label={ui.bookView.pageOf(target + 1, totalPages)}
                      onClick={() => {
                        if (target === currentSpreadStart || flipState) return;
                        triggerFlip(target > currentSpreadStart ? 'next' : 'prev', target);
                      }}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        active
                          ? 'w-5 bg-bible-800 dark:bg-amber-300'
                          : 'w-1.5 bg-bible-400/55 dark:bg-[#5b4d44] hover:bg-bible-700'
                      }`}
                    />
                  );
                }
              )}
            </div>
          )}

          <p className="hidden sm:block text-[11px] text-bible-500 dark:text-[#9c897c]">
            {ui.bookView.flipHint}
          </p>
        </div>

        <button
          type="button"
          disabled={!canGoNext || Boolean(flipState)}
          onClick={() => triggerFlip('next')}
          aria-label={ui.bookView.nextPageAria}
          className="inline-flex items-center gap-1.5 h-10 px-3.5 bg-white/85 dark:bg-[#241f1c] text-bible-900 dark:text-[#f3ece6] border border-bible-200 dark:border-[#3c332d] rounded-lg font-medium disabled:opacity-35 transition-colors whitespace-nowrap cursor-pointer"
        >
          <span>{ui.nextButton}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      )}

      {/* Offline Bible Search Modal inside Book View */}
      {isSearchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={ui.bookView.searchModalTitle}
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/55 backdrop-blur-xs"
          onClick={() => setIsSearchOpen(false)}
        >
          <div
            ref={searchDialogRef}
            className="w-full max-w-2xl bg-[#fbf8f3] dark:bg-[#1b1714] border border-bible-200 dark:border-[#3c332d] rounded-2xl shadow-2xl p-4 sm:p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-sm font-semibold text-bible-900 dark:text-[#f3ece6]">
                {ui.bookView.searchModalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                aria-label={ui.clearSearchAria}
                className="p-1.5 rounded-lg text-bible-600 dark:text-[#a99889] hover:bg-bible-100 dark:hover:bg-[#2d2622] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <SearchBar
              lang={lang}
              activeBookSlug={activeBookSlug}
              onSelectResult={(slug, ch, verse) => {
                setIsSearchOpen(false);
                if (onJumpToPassage) {
                  onJumpToPassage(slug, ch, verse);
                } else {
                  onSelectChapter(slug, ch);
                }
              }}
            />
          </div>
        </div>
      )}

      {/* Offline Margin Study Note Editor Modal */}
      {editingNoteVerse && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={ui.noteVerseAria(editingNoteVerse.verse, Boolean(verseNotes[editingNoteVerse.verse]))}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
          onClick={() => setEditingNoteVerse(null)}
        >
          <div
            ref={noteDialogRef}
            className={`w-full max-w-md rounded-2xl border ${theme.hairline} ${theme.pageBg} shadow-2xl p-5 space-y-3.5`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <p className={`text-xs font-semibold uppercase tracking-wider ${theme.headerText}`}>
                {ui.personalNoteLabel} · {localizedBookName} {activeChapter}:{editingNoteVerse.verse}
              </p>
              <button
                type="button"
                onClick={() => setEditingNoteVerse(null)}
                aria-label={ui.cancelNoteButton}
                className={`p-1 rounded-md ${theme.textMuted} hover:opacity-80 cursor-pointer`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className={`font-serif italic text-xs leading-relaxed border-l-2 pl-2.5 ${theme.hairline} ${theme.textMuted}`}>
              {editingNoteVerse.text}
            </p>

            <textarea
              autoFocus
              rows={4}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder={ui.notePlaceholder}
              className={`w-full p-3 text-sm font-sans rounded-lg border ${theme.hairline} ${theme.pageSecondaryBg} ${theme.textMain} focus-visible:outline-2 focus-visible:outline-amber-700`}
            />

            <div className="flex items-center justify-between gap-2 pt-1">
              <div>
                {verseNotes[editingNoteVerse.verse] && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteVerseNote(editingNoteVerse.verse);
                      setEditingNoteVerse(null);
                    }}
                    className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{ui.deleteNoteButton}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingNoteVerse(null)}
                  className={`h-8 px-3 rounded-md text-xs font-medium border ${theme.hairline} ${theme.textMain} cursor-pointer`}
                >
                  {ui.cancelNoteButton}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSaveVerseNote(editingNoteVerse, noteDraft);
                    setEditingNoteVerse(null);
                  }}
                  className="h-8 px-3.5 rounded-md text-xs font-semibold bg-bible-800 hover:bg-bible-900 dark:bg-[#7c5c4c] dark:hover:bg-[#8e6a59] text-white cursor-pointer"
                >
                  {ui.saveNoteButton}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
