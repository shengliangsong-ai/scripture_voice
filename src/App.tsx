import { ArrowRight, CalendarCheck, Image as ImageIcon, X } from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BibleSidebar } from './components/BibleSidebar';
import { Header } from './components/Header';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SearchBar } from './components/SearchBar';

const AudioPlayer = lazy(() =>
  import('./components/AudioPlayer').then((m) => ({ default: m.AudioPlayer }))
);
const BibleBookView = lazy(() =>
  import('./components/BibleBookView').then((m) => ({ default: m.BibleBookView }))
);
const FlashcardFrontPage = lazy(() =>
  import('./components/FlashcardFrontPage').then((m) => ({ default: m.FlashcardFrontPage }))
);
const PassageReader = lazy(() =>
  import('./components/PassageReader').then((m) => ({ default: m.PassageReader }))
);

const ArtworkGalleryModal = lazy(() =>
  import('./components/ArtworkGalleryModal').then((m) => ({ default: m.ArtworkGalleryModal }))
);
const HistoryDrawer = lazy(() =>
  import('./components/HistoryDrawer').then((m) => ({ default: m.HistoryDrawer }))
);
const HowItWorksModal = lazy(() =>
  import('./components/HowItWorksModal').then((m) => ({ default: m.HowItWorksModal }))
);
const ReadingPlansModal = lazy(() =>
  import('./components/ReadingPlansModal').then((m) => ({ default: m.ReadingPlansModal }))
);
import {
  DEFAULT_UI_LANGS,
  DEVOTIONAL_LENGTHS,
  SUPPORTED_LANGUAGES,
  getAdjacentChapter,
  getBookBySlug,
  getBookName,
  getChapterArtwork,
  getLanguageOption,
  getRandomChapter,
} from './data/bibleBooks';
import { getUiStrings } from './data/uiStrings';
import {
  AllBooksCacheStatus,
  LoadedChapterBundle,
  bibleDataService,
  clearContentCaches,
  getAllBooksCacheStatus,
  getAvailableLanguagesFromManifest,
  getCachedChapterBundle,
  loadChapterBundle,
  precacheBookChapters,
  precacheEntireBible,
} from './services/offlineDataService';
import {
  DEFAULT_STREAK_STATE,
  buildStudyMarkdownExport,
  hydrateStudyLibraryFromIndexedDb,
  readLegacyLocalStorageKey,
  recordTodayInStreak,
  saveStudyKey,
} from './services/studyStorageService';
import {
  AudioSegment,
  DevotionalLength,
  HighlightColor,
  LastSessionState,
  ReaderFontSize,
  ReadingHistoryItem,
  ReadingPlanId,
  ReadingPlanProgressState,
  StudyBackupPayload,
  StudyDrawerTab,
  StudyStreakState,
  SupportedLang,
  VerseBookmark,
  VerseHighlight,
  VerseNote,
} from './types/scripture';
import {
  buildChapterShareUrl,
  parseChapterSessionFromUrl,
  syncUrlToChapterSession,
  syncUrlToFrontPage,
} from './utils/deepLink';
import { syncChapterSeoMeta } from './utils/seoMeta';
import { mergeStudyBackup } from './utils/studyBackup';
import {
  allocatePlayRequestId,
  findPositionForVerse,
  resolveDefaultAutoNext,
  startSyncSpeechHandoff,
} from './utils/speechHandoff';
import {
  OS_AUTO_VOICE_ID,
  getNaturalVoicesForLanguage,
  isAutoOsVoice,
  pickNaturalOsVoice,
  readSavedOsVoices,
  saveOsVoiceForLocale,
  useSpeechVoices,
} from './utils/speechVoices';

const PREFS_STORAGE_KEY = 'scripture_voice_prefs_v1';

interface StoredPrefs {
  lang?: SupportedLang;
  chineseScript?: 'zh-CN' | 'zh';
  devotionalLength?: DevotionalLength;
  fontSize?: ReaderFontSize;
  playbackRate?: number;
  isBilingual?: boolean;
  audioMode?: 'full' | 'scripture';
  autoNext?: boolean;
  theme?: 'light' | 'dark';
}

function readStoredPrefs(): StoredPrefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as StoredPrefs;
  } catch {
    return {};
  }
}

const FLAGSHIP_PASSAGES: Array<{ bookSlug: string; chapter: number }> = [
  { bookSlug: 'genesis', chapter: 1 },
  { bookSlug: 'exodus', chapter: 14 },
  { bookSlug: 'exodus', chapter: 20 },
  { bookSlug: 'psalm', chapter: 23 },
  { bookSlug: 'psalm', chapter: 91 },
  { bookSlug: 'proverbs', chapter: 3 },
  { bookSlug: 'isaiah', chapter: 40 },
  { bookSlug: 'matthew', chapter: 5 },
  { bookSlug: 'john', chapter: 3 },
  { bookSlug: 'romans', chapter: 8 },
  { bookSlug: '1corinthians', chapter: 13 },
  { bookSlug: 'philippians', chapter: 4 },
  { bookSlug: 'revelation', chapter: 1 },
];

function readStoredHistory(): ReadingHistoryItem[] {
  const parsed = readLegacyLocalStorageKey<unknown>('history');
  return Array.isArray(parsed) ? (parsed as ReadingHistoryItem[]) : [];
}

function readStoredBookmarks(): VerseBookmark[] {
  const parsed = readLegacyLocalStorageKey<unknown>('bookmarks');
  return Array.isArray(parsed) ? (parsed as VerseBookmark[]) : [];
}

function readStoredHighlights(): VerseHighlight[] {
  const parsed = readLegacyLocalStorageKey<unknown>('highlights');
  return Array.isArray(parsed) ? (parsed as VerseHighlight[]) : [];
}

function readStoredNotes(): VerseNote[] {
  const parsed = readLegacyLocalStorageKey<unknown>('notes');
  return Array.isArray(parsed) ? (parsed as VerseNote[]) : [];
}

const DEFAULT_PLAN_PROGRESS: ReadingPlanProgressState = {
  activePlanId: 'gospels_30',
  completedDayKeys: [],
  startedAt: Date.now(),
};

function readStoredReadingPlanProgress(): ReadingPlanProgressState {
  const parsed = readLegacyLocalStorageKey<Partial<ReadingPlanProgressState>>('readingPlans');
  if (!parsed) return DEFAULT_PLAN_PROGRESS;
  const validIds: ReadingPlanId[] = ['gospels_30', 'psalms_proverbs_31', 'nt_90', 'bible_year'];
  const activePlanId =
    parsed.activePlanId && validIds.includes(parsed.activePlanId)
      ? parsed.activePlanId
      : 'gospels_30';
  const completedDayKeys = Array.isArray(parsed.completedDayKeys)
    ? parsed.completedDayKeys.filter((k): k is string => typeof k === 'string')
    : [];
  return {
    activePlanId,
    completedDayKeys,
    startedAt: typeof parsed.startedAt === 'number' ? parsed.startedAt : Date.now(),
  };
}

function readStoredStreak(): StudyStreakState {
  const parsed = readLegacyLocalStorageKey<Partial<StudyStreakState>>('streak');
  if (!parsed) return DEFAULT_STREAK_STATE;
  return {
    currentStreak: typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
    longestStreak: typeof parsed.longestStreak === 'number' ? parsed.longestStreak : 0,
    lastReadDate: typeof parsed.lastReadDate === 'string' ? parsed.lastReadDate : '',
    activeDates: Array.isArray(parsed.activeDates)
      ? parsed.activeDates.filter((d): d is string => typeof d === 'string')
      : [],
  };
}

function readStoredLastSession(): LastSessionState | null {
  const parsed = readLegacyLocalStorageKey<Partial<LastSessionState>>('lastSession');
  if (!parsed?.bookSlug || typeof parsed.chapter !== 'number') return null;
  return {
    bookSlug: parsed.bookSlug,
    chapter: parsed.chapter,
    verse: typeof parsed.verse === 'number' ? parsed.verse : undefined,
    bookPage: typeof parsed.bookPage === 'number' && parsed.bookPage >= 0 ? parsed.bookPage : undefined,
    lang: parsed.lang ?? 'en',
    reference: parsed.reference ?? `${parsed.bookSlug} ${parsed.chapter}`,
    updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
  };
}

export default function App() {
  const [initialUrlSession] = useState(() => parseChapterSessionFromUrl());
  const [initialSavedSession] = useState<LastSessionState | null>(() => readStoredLastSession());
  const [initialPrefs] = useState<StoredPrefs>(() => readStoredPrefs());
  const [availableLangs, setAvailableLangs] = useState<SupportedLang[]>(DEFAULT_UI_LANGS);
  const [lang, setLang] = useState<SupportedLang>(() => {
    if (initialUrlSession.lang && DEFAULT_UI_LANGS.includes(initialUrlSession.lang)) {
      return initialUrlSession.lang;
    }
    return DEFAULT_UI_LANGS.includes(initialPrefs.lang as SupportedLang) ? initialPrefs.lang! : 'en';
  });
  const [chineseScript, setChineseScript] = useState<'zh-CN' | 'zh'>(() => {
    if (initialUrlSession.lang === 'zh') return 'zh';
    if (initialUrlSession.lang === 'zh-CN') return 'zh-CN';
    if (initialPrefs.lang === 'zh') return 'zh';
    if (initialPrefs.lang === 'zh-CN') return 'zh-CN';
    return initialPrefs.chineseScript === 'zh' ? 'zh' : 'zh-CN';
  });
  const [devotionalLength, setDevotionalLength] = useState<DevotionalLength>(() =>
    DEVOTIONAL_LENGTHS.includes(initialPrefs.devotionalLength as DevotionalLength)
      ? initialPrefs.devotionalLength!
      : 5
  );
  const [fontSize, setFontSize] = useState<ReaderFontSize>(() =>
    initialPrefs.fontSize === 'sm' || initialPrefs.fontSize === 'md' || initialPrefs.fontSize === 'lg'
      ? initialPrefs.fontSize
      : 'md'
  );
  const [playbackRate, setPlaybackRate] = useState<number>(() =>
    typeof initialPrefs.playbackRate === 'number' &&
    [0.85, 1, 1.15, 1.3].includes(initialPrefs.playbackRate)
      ? initialPrefs.playbackRate
      : 1
  );
  const [isBilingual, setIsBilingual] = useState<boolean>(() => Boolean(initialPrefs.isBilingual));
  const [audioMode, setAudioMode] = useState<'full' | 'scripture'>(() =>
    initialPrefs.audioMode === 'scripture' ? 'scripture' : 'full'
  );
  const [autoNext, setAutoNext] = useState<boolean>(() =>
    resolveDefaultAutoNext(initialPrefs.autoNext)
  );
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => initialPrefs.theme === 'dark');
  const { voices: allOsVoices } = useSpeechVoices();
  const [savedVoiceByLocale, setSavedVoiceByLocale] = useState<Record<string, string>>(() =>
    readSavedOsVoices()
  );

  const activeBcp47 = getLanguageOption(lang).bcp47;
  const matchingOsVoices = useMemo(
    () => getNaturalVoicesForLanguage(allOsVoices, activeBcp47),
    [allOsVoices, activeBcp47]
  );
  const rawSavedVoiceURI = savedVoiceByLocale[activeBcp47] ?? OS_AUTO_VOICE_ID;
  const selectedVoiceURI =
    isAutoOsVoice(rawSavedVoiceURI) ||
    matchingOsVoices.some((v) => v.voiceURI === rawSavedVoiceURI)
      ? isAutoOsVoice(rawSavedVoiceURI)
        ? OS_AUTO_VOICE_ID
        : rawSavedVoiceURI
      : OS_AUTO_VOICE_ID;
  const autoOsVoice = useMemo(
    () => pickNaturalOsVoice(allOsVoices, activeBcp47),
    [allOsVoices, activeBcp47]
  );
  const activeOsVoice = useMemo(
    () =>
      pickNaturalOsVoice(
        allOsVoices,
        activeBcp47,
        isAutoOsVoice(selectedVoiceURI) ? '' : selectedVoiceURI
      ),
    [allOsVoices, activeBcp47, selectedVoiceURI]
  );
  const activeVoiceLabel =
    activeOsVoice?.name ?? (lang.startsWith('zh') ? '系统默认' : 'System Default');
  const activeVoiceLabelRef = useRef<string>(activeVoiceLabel);
  activeVoiceLabelRef.current = activeVoiceLabel;

  const handleVoiceURIChange = useCallback(
    (voiceURI: string) => {
      setSavedVoiceByLocale((prev) => saveOsVoiceForLocale(prev, activeBcp47, voiceURI));
    },
    [activeBcp47]
  );

  useEffect(() => {
    let cancelled = false;
    void bibleDataService
      .loadManifest()
      .then((manifest) => {
        if (cancelled) return;
        const manifestLangs = getAvailableLanguagesFromManifest(manifest);
        setAvailableLangs(manifestLangs);
        const preferredLang = initialUrlSession.lang ?? initialPrefs.lang;
        if (
          preferredLang &&
          SUPPORTED_LANGUAGES.some((l) => l.code === preferredLang) &&
          manifestLangs.includes(preferredLang)
        ) {
          setLang(preferredLang);
        } else if (manifestLangs.length > 0 && !manifestLangs.includes(preferredLang ?? 'en')) {
          setLang(manifestLangs[0]);
        }
      })
      .catch(() => {
        // Keep DEFAULT_UI_LANGS
      });
    return () => {
      cancelled = true;
    };
  }, [initialPrefs.lang, initialUrlSession.lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', isDarkMode ? '#131110' : '#fdf8f6');
    }
  }, [isDarkMode]);

  useEffect(() => {
    if (lang === 'zh' || lang === 'zh-CN') {
      setChineseScript(lang);
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify({
          lang,
          chineseScript,
          devotionalLength,
          fontSize,
          playbackRate,
          isBilingual,
          audioMode,
          autoNext,
          theme: isDarkMode ? 'dark' : 'light',
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [lang, chineseScript, devotionalLength, fontSize, playbackRate, isBilingual, audioMode, autoNext, isDarkMode]);

  const mountTimestampRef = useRef<number>(Date.now());
  const [initialRandomChapter] = useState<{ bookSlug: string; chapter: number }>(() =>
    getRandomChapter()
  );

  const shouldAutoRestoreBookSession =
    !initialUrlSession.bookSlug &&
    !initialUrlSession.view &&
    Boolean(initialSavedSession && getBookBySlug(initialSavedSession.bookSlug));

  const [viewMode, setViewMode] = useState<'flashcards' | 'reader' | 'book'>(() => {
    if (initialUrlSession.view === 'flashcards') return 'flashcards';
    if (initialUrlSession.view === 'reader') return 'reader';
    if (initialUrlSession.view === 'book') return 'book';
    return initialUrlSession.bookSlug ? 'reader' : 'book';
  });
  const [activeBookSlug, setActiveBookSlug] = useState<string>(
    () =>
      initialUrlSession.bookSlug ??
      (shouldAutoRestoreBookSession && initialSavedSession
        ? initialSavedSession.bookSlug
        : initialRandomChapter.bookSlug)
  );
  const [activeChapter, setActiveChapter] = useState<number>(
    () =>
      initialUrlSession.chapter ??
      (shouldAutoRestoreBookSession && initialSavedSession
        ? initialSavedSession.chapter
        : initialRandomChapter.chapter)
  );
  const [highlightVerse, setHighlightVerse] = useState<number | undefined>(
    () => initialUrlSession.verse
  );
  const [spokenVerse, setSpokenVerse] = useState<number | undefined>(undefined);
  const [bookTargetPage, setBookTargetPage] = useState<{
    bookSlug: string;
    chapter: number;
    page: number;
    nonce: number;
  } | null>(() =>
    shouldAutoRestoreBookSession && initialSavedSession && (initialSavedSession.bookPage ?? 0) > 0
      ? {
          bookSlug: initialSavedSession.bookSlug,
          chapter: initialSavedSession.chapter,
          page: initialSavedSession.bookPage ?? 0,
          nonce: 1,
        }
      : null
  );
  const [bookResumeNotice, setBookResumeNotice] = useState<{
    bookSlug: string;
    chapter: number;
    page: number;
    reference: string;
  } | null>(() => {
    if (!shouldAutoRestoreBookSession || !initialSavedSession) return null;
    const hasMeaningfulProgress =
      (initialSavedSession.bookPage ?? 0) > 0 || readStoredHistory().length > 1;
    if (!hasMeaningfulProgress) return null;
    return {
      bookSlug: initialSavedSession.bookSlug,
      chapter: initialSavedSession.chapter,
      page: (initialSavedSession.bookPage ?? 0) + 1,
      reference: initialSavedSession.reference,
    };
  });

  const [bundle, setBundle] = useState<LoadedChapterBundle | null>(null);
  const [secondaryBundle, setSecondaryBundle] = useState<LoadedChapterBundle | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCachingBook, setIsCachingBook] = useState<boolean>(false);
  const [isCachingAllBooks, setIsCachingAllBooks] = useState<boolean>(false);
  const [cacheAllProgress, setCacheAllProgress] = useState<{
    completed: number;
    total: number;
  } | null>(null);
  const [allBooksCacheStatus, setAllBooksCacheStatus] = useState<AllBooksCacheStatus>(() =>
    getAllBooksCacheStatus()
  );
  const [loadError, setLoadError] = useState<boolean>(false);
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState<boolean>(() =>
    Boolean(initialUrlSession.bookSlug) &&
    initialUrlSession.view !== 'book' &&
    initialUrlSession.view !== 'flashcards'
  );
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [flashcardJumpRequest, setFlashcardJumpRequest] = useState<{
    bookSlug: string;
    chapter: number;
    nonce: number;
  } | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [studyLibraryTab, setStudyLibraryTab] = useState<StudyDrawerTab>('history');
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState<boolean>(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState<boolean>(false);
  const prefetchedArtUrlsRef = useRef<Set<string>>(new Set());
  const [isReadingPlansOpen, setIsReadingPlansOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return new URLSearchParams(window.location.search).get('view') === 'plans';
    } catch {
      return false;
    }
  });

  const [history, setHistory] = useState<ReadingHistoryItem[]>(() => readStoredHistory());
  const [bookmarks, setBookmarks] = useState<VerseBookmark[]>(() => readStoredBookmarks());
  const [highlights, setHighlights] = useState<VerseHighlight[]>(() => readStoredHighlights());
  const [notes, setNotes] = useState<VerseNote[]>(() => readStoredNotes());
  const [readingPlanProgress, setReadingPlanProgress] = useState<ReadingPlanProgressState>(() =>
    readStoredReadingPlanProgress()
  );
  const [streak, setStreak] = useState<StudyStreakState>(() => readStoredStreak());
  const [resumeCandidate, setResumeCandidate] = useState<LastSessionState | null>(() => {
    if (initialUrlSession.bookSlug || shouldAutoRestoreBookSession) return null;
    const saved = initialSavedSession;
    if (!saved) return null;
    return saved;
  });

  const [activeAudio, setActiveAudio] = useState<{
    chapterKey: string;
    title: string;
    segments: AudioSegment[];
    startVerse?: number;
    playRequestId: number;
  } | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  // Hydrate and auto-migrate personal study library from IndexedDB on mount
  useEffect(() => {
    let cancelled = false;
    void hydrateStudyLibraryFromIndexedDb().then((hydrated) => {
      if (cancelled) return;
      if (hydrated.history) setHistory(hydrated.history);
      if (hydrated.bookmarks) setBookmarks(hydrated.bookmarks);
      if (hydrated.highlights) setHighlights(hydrated.highlights);
      if (hydrated.notes) setNotes(hydrated.notes);
      if (hydrated.readingPlans) setReadingPlanProgress(hydrated.readingPlans);
      if (hydrated.streak) setStreak(hydrated.streak);
      if (
        !initialUrlSession.bookSlug &&
        !shouldAutoRestoreBookSession &&
        hydrated.lastSession &&
        hydrated.lastSession.updatedAt < mountTimestampRef.current
      ) {
        setResumeCandidate((prev) => prev ?? hydrated.lastSession ?? null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [initialUrlSession.bookSlug, shouldAutoRestoreBookSession]);

  const recordHistory = useCallback(
    (bookSlug: string, chapter: number, activeLang: SupportedLang, verse?: number) => {
      const book = getBookBySlug(bookSlug);
      const ref = `${book ? getBookName(book, activeLang) : bookSlug} ${chapter}`;
      const id = `${bookSlug}_${chapter}_${activeLang}`;

      setHistory((prev) => {
        const filtered = prev.filter((item) => item.id !== id);
        const next: ReadingHistoryItem[] = [
          {
            id,
            bookSlug,
            chapter,
            reference: ref,
            lang: activeLang,
            visitedAt: Date.now(),
          },
          ...filtered,
        ].slice(0, 50);

        void saveStudyKey('history', next);
        return next;
      });

      setStreak((prev) => {
        const next = recordTodayInStreak(prev);
        if (next !== prev) {
          void saveStudyKey('streak', next);
        }
        return next;
      });

      const existingLast = readStoredLastSession();
      const preservedBookPage =
        existingLast &&
        existingLast.bookSlug === bookSlug &&
        existingLast.chapter === chapter
          ? existingLast.bookPage
          : undefined;

      void saveStudyKey<LastSessionState>('lastSession', {
        bookSlug,
        chapter,
        verse,
        bookPage: preservedBookPage,
        lang: activeLang,
        reference: ref,
        updatedAt: Date.now(),
      });
    },
    []
  );

  const handleBookPageChange = useCallback(
    (bookSlug: string, chapter: number, pageIndex: number) => {
      const book = getBookBySlug(bookSlug);
      const ref = `${book ? getBookName(book, lang) : bookSlug} ${chapter}`;
      void saveStudyKey<LastSessionState>('lastSession', {
        bookSlug,
        chapter,
        bookPage: Math.max(0, pageIndex),
        lang,
        reference: ref,
        updatedAt: Date.now(),
      });
    },
    [lang]
  );

  useEffect(() => {
    const cached = getCachedChapterBundle(activeBookSlug, activeChapter, lang);
    if (cached) {
      setBundle(cached);
      setIsLoading(false);
      setLoadError(false);
      setAudioNotice(null);
      recordHistory(activeBookSlug, activeChapter, lang, highlightVerse);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setLoadError(false);
    setAudioNotice(null);

    // Never leave stale content from a different book visible while loading
    setBundle((prev) =>
      prev && prev.scripture.bookSlug !== activeBookSlug ? null : prev
    );

    loadChapterBundle(activeBookSlug, activeChapter, lang)
      .then((loaded) => {
        if (cancelled) return;
        setBundle(loaded);
        setIsLoading(false);
        recordHistory(activeBookSlug, activeChapter, lang, highlightVerse);
      })
      .catch(() => {
        if (cancelled) return;
        setLoadError(true);
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeBookSlug, activeChapter, lang, highlightVerse, reloadNonce, recordHistory]);

  // Silently prefetch adjacent chapter artwork and bundles for zero-gap audiobook & page transitions
  useEffect(() => {
    const next1 = getAdjacentChapter(activeBookSlug, activeChapter, 'next');
    const next2 = next1 ? getAdjacentChapter(next1.bookSlug, next1.chapter, 'next') : null;
    const prev1 = getAdjacentChapter(activeBookSlug, activeChapter, 'prev');

    for (const target of [next1, prev1]) {
      if (!target) continue;
      const art = getChapterArtwork(target.bookSlug, target.chapter);
      if (art?.url && !prefetchedArtUrlsRef.current.has(art.url)) {
        prefetchedArtUrlsRef.current.add(art.url);
        const img = new window.Image();
        img.decoding = 'async';
        img.src = art.url;
      }
      void loadChapterBundle(target.bookSlug, target.chapter, lang).catch(() => undefined);
    }

    if (activeAudio && next2) {
      void loadChapterBundle(next2.bookSlug, next2.chapter, lang).catch(() => undefined);
    }
  }, [activeBookSlug, activeChapter, lang, activeAudio]);

  // Idle-warm AudioPlayer chunk so iOS standalone Play taps mount synchronously without lag
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const warm = () => {
      void import('./components/AudioPlayer');
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback && w.cancelIdleCallback) {
      const id = w.requestIdleCallback(warm, { timeout: 2500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(warm, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  const handleToggleChineseScript = useCallback(() => {
    const nextScript: 'zh-CN' | 'zh' = chineseScript === 'zh-CN' ? 'zh' : 'zh-CN';
    setChineseScript(nextScript);
    if (lang === 'zh-CN' || lang === 'zh' || !isBilingual) {
      setLang(nextScript);
    }
  }, [chineseScript, lang, isBilingual]);

  const handleTogglePrimaryLanguage = useCallback(() => {
    setLang((prev) => (prev === 'en' ? chineseScript : 'en'));
  }, [chineseScript]);

  const companionLang: SupportedLang = lang === 'en' ? chineseScript : 'en';

  useEffect(() => {
    if (!isBilingual) {
      setSecondaryBundle(null);
      return;
    }
    let cancelled = false;
    loadChapterBundle(activeBookSlug, activeChapter, companionLang)
      .then((loaded) => {
        if (!cancelled) setSecondaryBundle(loaded);
      })
      .catch(() => {
        if (!cancelled) setSecondaryBundle(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isBilingual, activeBookSlug, activeChapter, companionLang, reloadNonce]);

  const buildLiveSegments = useCallback(
    (
      loadedBundle: LoadedChapterBundle,
      activeLang: SupportedLang,
      voiceLabel: string,
      len: DevotionalLength,
      mode: 'full' | 'scripture'
    ): AudioSegment[] => {
      const langOpt = getLanguageOption(activeLang);
      const verses = loadedBundle.scripture.verses;
      const dev =
        loadedBundle.devotional.variants[String(len)] ??
        loadedBundle.devotional.variants['5'] ??
        Object.values(loadedBundle.devotional.variants)[0];

      const splitSentences = (text: string): string[] =>
        text
          .split(/(?<=[。！？.!?])\s+|\n+/)
          .map((s) => s.trim())
          .filter(Boolean);

      const mid = Math.max(1, Math.ceil(verses.length / 2));
      const intro =
        activeLang === 'zh' || activeLang === 'zh-CN'
          ? `${loadedBundle.scripture.bookName}第${loadedBundle.scripture.chapter}章。`
          : `${loadedBundle.scripture.bookName}, chapter ${loadedBundle.scripture.chapter}.`;

      const p1 = [intro, ...verses.slice(0, mid).map((v) => v.text)];
      const p1Verses: Array<number | undefined> = [
        undefined,
        ...verses.slice(0, mid).map((v) => v.verse),
      ];
      const p2 = verses.slice(mid).map((v) => v.text);
      const p2Verses: Array<number | undefined> = verses.slice(mid).map((v) => v.verse);
      const ui = getUiStrings(activeLang);
      const hasP2 = p2.length > 0;

      const linesByPart: string[][] = [p1];
      const verseNumsByPart: Array<Array<number | undefined> | undefined> = [p1Verses];
      const roles: Array<'scripture' | 'devotional'> = ['scripture'];
      const labels: string[] = [ui.scripturePartLabel(1, voiceLabel)];

      if (hasP2) {
        linesByPart.push(p2);
        verseNumsByPart.push(p2Verses);
        roles.push('scripture');
        labels.push(ui.scripturePartLabel(2, voiceLabel));
      }

      if (mode === 'full') {
        const p3 = [
          dev.title,
          ...splitSentences(dev.historicalBackground),
          ...splitSentences(dev.theologicalContext),
        ];
        const p4 = [
          ...splitSentences(dev.practicalApplication),
          ...splitSentences(dev.reflectionPrayer),
        ];
        linesByPart.push(p3, p4);
        verseNumsByPart.push(undefined, undefined);
        roles.push('devotional', 'devotional');
        labels.push(
          ui.devotionalPartLabel(voiceLabel, false),
          ui.devotionalPartLabel(voiceLabel, true)
        );
      }

      const totalParts = linesByPart.length;

      return linesByPart.map((lines, idx) => {
        const isCjk =
          activeLang === 'zh' ||
          activeLang === 'zh-CN' ||
          activeLang === 'ja' ||
          activeLang === 'ko';
        const estSec = Math.max(4, Math.round(lines.join('').length / (isCjk ? 4.2 : 13.5)));
        return {
          part: idx + 1,
          totalParts,
          role: roles[idx],
          voice: voiceLabel,
          label: labels[idx],
          durationSec: estSec,
          bcp47: langOpt.bcp47,
          lang: activeLang,
          spokenLines: lines,
          spokenVerseNumbers: verseNumsByPart[idx],
        };
      });
    },
    []
  );

  // If language, devotional length, audio mode, or chapter changes while audio is open, refresh segments cleanly
  useEffect(() => {
    if (!activeAudio || !bundle) return;
    if (
      bundle.scripture.bookSlug !== activeBookSlug ||
      bundle.scripture.chapter !== activeChapter ||
      bundle.scripture.lang !== lang
    ) {
      return;
    }

    const isLyricsMode = activeAudio.segments.length === 1 && activeAudio.segments[0]?.role === 'lyrics';
    const langOpt = getLanguageOption(lang);
    const ui = getUiStrings(lang);
    const ref = `${bundle.scripture.bookName} ${bundle.scripture.chapter}`;
    const currentVoiceLabel = activeVoiceLabelRef.current;
    const nextChapterKey = `${activeBookSlug}_${activeChapter}_${isLyricsMode ? 'lyrics' : 'podcast'}`;

    if (isLyricsMode) {
      const lyr = bundle.lyrics;
      const spokenLines = [lyr.title, ...lyr.verse1, ...lyr.chorus, ...lyr.verse2, ...lyr.bridge];
      setActiveAudio((prev) => {
        if (!prev) return null;
        if (
          prev.chapterKey === nextChapterKey &&
          prev.segments[0]?.lang === lang &&
          prev.segments[0]?.spokenLines.length === spokenLines.length &&
          prev.segments[0]?.spokenLines[0] === spokenLines[0]
        ) {
          return prev;
        }
        return {
          ...prev,
          chapterKey: nextChapterKey,
          title: `${ref} · ${ui.lyricsModeLabel}`,
          startVerse: undefined,
          segments: [
            {
              ...prev.segments[0],
              voice: currentVoiceLabel,
              label: ui.lyricsReadingLabel(currentVoiceLabel),
              bcp47: langOpt.bcp47,
              lang,
              spokenLines,
            },
          ],
        };
      });
    } else {
      const nextSegments = buildLiveSegments(bundle, lang, currentVoiceLabel, devotionalLength, audioMode);
      setActiveAudio((prev) => {
        if (!prev) return null;
        if (
          prev.chapterKey === nextChapterKey &&
          prev.segments.length === nextSegments.length &&
          prev.segments.every(
            (seg, idx) =>
              seg.role === nextSegments[idx]?.role &&
              seg.lang === nextSegments[idx]?.lang &&
              seg.spokenLines.length === nextSegments[idx]?.spokenLines.length &&
              seg.spokenLines[0] === nextSegments[idx]?.spokenLines[0]
          )
        ) {
          return prev;
        }
        return {
          ...prev,
          chapterKey: nextChapterKey,
          title: `${ref} · ${ui.podcastLabel}`,
          segments: nextSegments,
        };
      });
    }
  }, [lang, devotionalLength, audioMode, bundle, activeBookSlug, activeChapter, buildLiveSegments]);

  useEffect(() => {
    const uiStrings = getUiStrings(lang);
    const langOpt = getLanguageOption(lang);
    if (viewMode === 'flashcards') {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
      const basePath = pathname.endsWith('/index.html') ? '/' : pathname || '/';
      const frontUrl = `${origin}${basePath}?view=flashcards${lang !== 'en' ? `&lang=${lang}` : ''}`;
      syncChapterSeoMeta({
        title: `${uiStrings.appName} — ${uiStrings.flashcards.headingNT}`,
        description: uiStrings.flashcards.subtitle,
        canonicalUrl: frontUrl,
      });
      syncUrlToFrontPage(lang, 'replace');
      return;
    }

    const book = getBookBySlug(activeBookSlug);
    const ref = `${book ? getBookName(book, lang) : activeBookSlug} ${activeChapter}`;
    const shareUrl = buildChapterShareUrl({
      bookSlug: activeBookSlug,
      chapter: activeChapter,
      verse: highlightVerse,
      lang,
      view: viewMode === 'book' ? 'book' : undefined,
    });
    syncChapterSeoMeta({
      title: `${ref} — ${uiStrings.appName}`,
      description: uiStrings.seoChapterDescription(ref, langOpt.translationName),
      canonicalUrl: shareUrl,
    });
    syncUrlToChapterSession(
      {
        bookSlug: activeBookSlug,
        chapter: activeChapter,
        verse: highlightVerse,
        lang,
        view: viewMode === 'book' ? 'book' : undefined,
      },
      'replace'
    );
  }, [viewMode, activeBookSlug, activeChapter, highlightVerse, lang]);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseChapterSessionFromUrl();
      if (parsed.view === 'flashcards') {
        setViewMode('flashcards');
      } else if (parsed.view === 'book') {
        setViewMode('book');
        if (parsed.bookSlug) setActiveBookSlug(parsed.bookSlug);
        if (parsed.chapter) setActiveChapter(parsed.chapter);
        setHighlightVerse(parsed.verse);
        setSpokenVerse(undefined);
      } else if (parsed.view === 'reader' || parsed.bookSlug) {
        setViewMode('reader');
        if (parsed.bookSlug) setActiveBookSlug(parsed.bookSlug);
        setActiveChapter(parsed.chapter ?? 1);
        setHighlightVerse(parsed.verse);
        setSpokenVerse(undefined);
      } else {
        setViewMode('book');
      }
      if (parsed.lang) {
        setLang(parsed.lang);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openFlashcardsFrontPage = useCallback(() => {
    setViewMode('flashcards');
    syncUrlToFrontPage(lang, 'push');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [lang]);

  const openReaderView = useCallback(() => {
    setViewMode('reader');
    syncUrlToChapterSession(
      { bookSlug: activeBookSlug, chapter: activeChapter, verse: highlightVerse, lang },
      'push'
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeBookSlug, activeChapter, highlightVerse, lang]);

  const openBookView = useCallback(() => {
    setViewMode('book');
    setIsDesktopSidebarOpen(false);
    setIsMobileSidebarOpen(false);
    syncUrlToChapterSession(
      {
        bookSlug: activeBookSlug,
        chapter: activeChapter,
        verse: highlightVerse,
        lang,
        view: 'book',
      },
      'push'
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeBookSlug, activeChapter, highlightVerse, lang]);

  const handleToggleIndexFromFlashcards = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsMobileSidebarOpen((v) => !v);
    } else {
      setIsDesktopSidebarOpen((v) => !v);
    }
  }, []);

  const handleOpenIndexFromFlashcards = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsMobileSidebarOpen(true);
    } else {
      setIsDesktopSidebarOpen(true);
    }
  }, []);

  const handleActiveFlashcardChange = useCallback((bookSlug: string, chapter: number) => {
    setActiveBookSlug(bookSlug);
    setActiveChapter(chapter);
  }, []);

  const navigateToChapter = useCallback(
    (bookSlug: string, chapter: number, verse?: number, targetView?: 'reader' | 'book') => {
      const nextView = targetView ?? (viewMode === 'book' ? 'book' : 'reader');
      setViewMode(nextView);
      setActiveBookSlug(bookSlug);
      setActiveChapter(chapter);
      setHighlightVerse(verse);
      setSpokenVerse(undefined);
      syncUrlToChapterSession(
        {
          bookSlug,
          chapter,
          verse,
          lang,
          view: nextView === 'book' ? 'book' : undefined,
        },
        'push'
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [lang, viewMode]
  );

  const buildAudioPlaylistForBundle = useCallback(
    (
      loadedBundle: LoadedChapterBundle,
      targetBookSlug: string,
      targetChapter: number,
      isLyricsMode: boolean
    ): { chapterKey: string; title: string; segments: AudioSegment[] } => {
      const uiStrings = getUiStrings(lang);
      const langOpt = getLanguageOption(lang);
      const bookMeta = getBookBySlug(targetBookSlug);
      const ref = `${bookMeta ? getBookName(bookMeta, lang) : loadedBundle.scripture.bookName} ${targetChapter}`;
      const voiceLabel = activeVoiceLabelRef.current;

      if (isLyricsMode) {
        const lyr = loadedBundle.lyrics;
        const spokenLines = [lyr.title, ...lyr.verse1, ...lyr.chorus, ...lyr.verse2, ...lyr.bridge];
        return {
          chapterKey: `${targetBookSlug}_${targetChapter}_lyrics`,
          title: `${ref} · ${uiStrings.lyricsModeLabel}`,
          segments: [
            {
              part: 1,
              totalParts: 1,
              role: 'lyrics',
              voice: voiceLabel,
              label: uiStrings.lyricsReadingLabel(voiceLabel),
              durationSec: Math.max(4, Math.round(spokenLines.join('').length / 10)),
              bcp47: langOpt.bcp47,
              lang,
              spokenLines,
            },
          ],
        };
      }

      return {
        chapterKey: `${targetBookSlug}_${targetChapter}_podcast`,
        title: `${ref} · ${uiStrings.podcastLabel}`,
        segments: buildLiveSegments(loadedBundle, lang, voiceLabel, devotionalLength, audioMode),
      };
    },
    [lang, devotionalLength, audioMode, buildLiveSegments]
  );

  const switchChapterForAudio = useCallback(
    (direction: 'next' | 'prev'): boolean => {
      const target = getAdjacentChapter(activeBookSlug, activeChapter, direction);
      if (!target) return false;

      if (activeAudio) {
        const cachedNext = getCachedChapterBundle(target.bookSlug, target.chapter, lang);
        if (cachedNext) {
          const isLyricsMode =
            activeAudio.segments.length === 1 && activeAudio.segments[0]?.role === 'lyrics';
          const playlist = buildAudioPlaylistForBundle(
            cachedNext,
            target.bookSlug,
            target.chapter,
            isLyricsMode
          );
          const requestId = allocatePlayRequestId();
          startSyncSpeechHandoff({
            requestId,
            segments: playlist.segments,
            segIndex: 0,
            chunkIndex: 0,
            selectedVoiceURI,
            playbackRate,
            availableVoices: allOsVoices,
          });
          setBundle(cachedNext);
          setActiveAudio({
            chapterKey: playlist.chapterKey,
            title: playlist.title,
            segments: playlist.segments,
            startVerse: undefined,
            playRequestId: requestId,
          });
        }
      }

      navigateToChapter(target.bookSlug, target.chapter);
      return true;
    },
    [
      activeBookSlug,
      activeChapter,
      activeAudio,
      lang,
      buildAudioPlaylistForBundle,
      selectedVoiceURI,
      playbackRate,
      allOsVoices,
      navigateToChapter,
    ]
  );

  const handleChapterFinishedNext = useCallback(
    () => switchChapterForAudio('next'),
    [switchChapterForAudio]
  );

  const handleSkipPrevChapter = useCallback(() => {
    void switchChapterForAudio('prev');
  }, [switchChapterForAudio]);

  const handleSkipNextChapter = useCallback(() => {
    void switchChapterForAudio('next');
  }, [switchChapterForAudio]);

  const hasPrevAdjacentChapter = Boolean(getAdjacentChapter(activeBookSlug, activeChapter, 'prev'));
  const hasNextAdjacentChapter = Boolean(getAdjacentChapter(activeBookSlug, activeChapter, 'next'));

  const handlePlayPodcast = (startVerse?: number) => {
    setAudioNotice(null);
    if (!bundle) return;
    const ui = getUiStrings(lang);
    const book = getBookBySlug(activeBookSlug);
    const ref = `${book ? getBookName(book, lang) : activeBookSlug} ${activeChapter}`;
    const segments = buildLiveSegments(
      bundle,
      lang,
      activeVoiceLabel,
      devotionalLength,
      audioMode
    );
    const requestId = allocatePlayRequestId();
    const pos = findPositionForVerse(segments, startVerse);
    startSyncSpeechHandoff({
      requestId,
      segments,
      segIndex: pos.segIndex,
      chunkIndex: pos.chunkIndex,
      selectedVoiceURI,
      playbackRate,
      availableVoices: allOsVoices,
    });
    setActiveAudio({
      chapterKey: `${activeBookSlug}_${activeChapter}_podcast`,
      title: `${ref} · ${ui.podcastLabel}`,
      segments,
      startVerse,
      playRequestId: requestId,
    });
  };

  const handlePlayLyrics = () => {
    setAudioNotice(null);
    if (!bundle) return;
    const ui = getUiStrings(lang);
    const langOpt = getLanguageOption(lang);
    const book = getBookBySlug(activeBookSlug);
    const ref = `${book ? getBookName(book, lang) : activeBookSlug} ${activeChapter}`;
    const lyr = bundle.lyrics;
    const spokenLines = [lyr.title, ...lyr.verse1, ...lyr.chorus, ...lyr.verse2, ...lyr.bridge];
    const segments: AudioSegment[] = [
      {
        part: 1,
        totalParts: 1,
        role: 'lyrics',
        voice: activeVoiceLabel,
        label: ui.lyricsReadingLabel(activeVoiceLabel),
        durationSec: Math.max(4, Math.round(spokenLines.join('').length / 10)),
        bcp47: langOpt.bcp47,
        lang,
        spokenLines,
      },
    ];
    const requestId = allocatePlayRequestId();
    startSyncSpeechHandoff({
      requestId,
      segments,
      segIndex: 0,
      chunkIndex: 0,
      selectedVoiceURI,
      playbackRate,
      availableVoices: allOsVoices,
    });

    setActiveAudio({
      chapterKey: `${activeBookSlug}_${activeChapter}_lyrics`,
      title: `${ref} · ${ui.lyricsModeLabel}`,
      playRequestId: requestId,
      segments,
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    void saveStudyKey('history', []);
  };

  const persistBookmarks = useCallback((next: VerseBookmark[]) => {
    setBookmarks(next);
    void saveStudyKey('bookmarks', next);
  }, []);

  const handleToggleBookmarkVerse = useCallback(
    (v: { verse: number; text: string }) => {
      const id = `${activeBookSlug}_${activeChapter}_${v.verse}_${lang}`;
      const existing = bookmarks.some((b) => b.id === id);
      if (existing) {
        persistBookmarks(bookmarks.filter((b) => b.id !== id));
        return;
      }
      const book = getBookBySlug(activeBookSlug);
      const ref = `${book ? getBookName(book, lang) : activeBookSlug} ${activeChapter}:${v.verse}`;
      const item: VerseBookmark = {
        id,
        bookSlug: activeBookSlug,
        chapter: activeChapter,
        verse: v.verse,
        reference: ref,
        text: v.text,
        lang,
        savedAt: Date.now(),
      };
      persistBookmarks([item, ...bookmarks].slice(0, 300));
    },
    [activeBookSlug, activeChapter, lang, bookmarks, persistBookmarks]
  );

  const handleToggleChapterBookmark = useCallback(
    async (targetBookSlug: string, targetChapter: number) => {
      const hasExisting = bookmarks.some(
        (b) => b.bookSlug === targetBookSlug && b.chapter === targetChapter
      );
      if (hasExisting) {
        setBookmarks((prev) => {
          const next = prev.filter(
            (b) => !(b.bookSlug === targetBookSlug && b.chapter === targetChapter)
          );
          void saveStudyKey('bookmarks', next);
          return next;
        });
        return;
      }

      const book = getBookBySlug(targetBookSlug);
      const bookName = book ? getBookName(book, lang) : targetBookSlug;
      let verseText = '';
      try {
        const loaded = await loadChapterBundle(targetBookSlug, targetChapter, lang);
        verseText = loaded.scripture.verses[0]?.text ?? '';
      } catch {
        // Save bookmark reference even if offline verse text isn't cached yet
      }

      const item: VerseBookmark = {
        id: `${targetBookSlug}_${targetChapter}_1_${lang}`,
        bookSlug: targetBookSlug,
        chapter: targetChapter,
        verse: 1,
        reference: `${bookName} ${targetChapter}:1`,
        text: verseText,
        lang,
        savedAt: Date.now(),
      };

      setBookmarks((prev) => {
        if (prev.some((b) => b.bookSlug === targetBookSlug && b.chapter === targetChapter)) {
          return prev;
        }
        const next = [item, ...prev].slice(0, 300);
        void saveStudyKey('bookmarks', next);
        return next;
      });
    },
    [bookmarks, lang]
  );

  const handleRemoveBookmark = (id: string) => {
    persistBookmarks(bookmarks.filter((b) => b.id !== id));
  };

  const handleClearBookmarks = () => {
    persistBookmarks([]);
  };

  const persistHighlights = (next: VerseHighlight[]) => {
    setHighlights(next);
    void saveStudyKey('highlights', next);
  };

  const handleSetVerseHighlight = (
    v: { verse: number; text: string },
    color: HighlightColor | null
  ) => {
    const id = `${activeBookSlug}_${activeChapter}_${v.verse}_${lang}`;
    if (!color) {
      persistHighlights(highlights.filter((h) => h.id !== id));
      return;
    }
    const book = getBookBySlug(activeBookSlug);
    const ref = `${book ? getBookName(book, lang) : activeBookSlug} ${activeChapter}:${v.verse}`;
    const item: VerseHighlight = {
      id,
      bookSlug: activeBookSlug,
      chapter: activeChapter,
      verse: v.verse,
      reference: ref,
      text: v.text,
      color,
      lang,
      updatedAt: Date.now(),
    };
    persistHighlights([item, ...highlights.filter((h) => h.id !== id)].slice(0, 500));
  };

  const handleRemoveHighlight = (id: string) => {
    persistHighlights(highlights.filter((h) => h.id !== id));
  };

  const handleClearHighlights = () => {
    persistHighlights([]);
  };

  const persistNotes = (next: VerseNote[]) => {
    setNotes(next);
    void saveStudyKey('notes', next);
  };

  const handleSaveVerseNote = (v: { verse: number; text: string }, rawNote: string) => {
    const trimmed = rawNote.trim();
    const id = `${activeBookSlug}_${activeChapter}_${v.verse}_${lang}`;
    if (!trimmed) {
      persistNotes(notes.filter((n) => n.id !== id));
      return;
    }
    const book = getBookBySlug(activeBookSlug);
    const ref = `${book ? getBookName(book, lang) : activeBookSlug} ${activeChapter}:${v.verse}`;
    const nextItem: VerseNote = {
      id,
      bookSlug: activeBookSlug,
      chapter: activeChapter,
      verse: v.verse,
      reference: ref,
      note: trimmed,
      lang,
      updatedAt: Date.now(),
    };
    persistNotes([nextItem, ...notes.filter((n) => n.id !== id)].slice(0, 1000));
  };

  const handleDeleteVerseNote = (verseNumber: number) => {
    const id = `${activeBookSlug}_${activeChapter}_${verseNumber}_${lang}`;
    persistNotes(notes.filter((n) => n.id !== id));
  };

  const handleRemoveNoteById = (id: string) => {
    persistNotes(notes.filter((n) => n.id !== id));
  };

  const handleClearNotes = () => {
    persistNotes([]);
  };

  const persistReadingPlanProgress = (next: ReadingPlanProgressState) => {
    setReadingPlanProgress(next);
    void saveStudyKey('readingPlans', next);
  };

  const handleSelectReadingPlan = (planId: ReadingPlanId) => {
    persistReadingPlanProgress({
      ...readingPlanProgress,
      activePlanId: planId,
    });
  };

  const handleTogglePlanDayCompleted = (planId: ReadingPlanId, day: number) => {
    const key = `${planId}:${day}`;
    const exists = readingPlanProgress.completedDayKeys.includes(key);
    const completedDayKeys = exists
      ? readingPlanProgress.completedDayKeys.filter((k) => k !== key)
      : [...readingPlanProgress.completedDayKeys, key];
    persistReadingPlanProgress({
      ...readingPlanProgress,
      completedDayKeys,
    });
    if (!exists) {
      setStreak((prev) => {
        const next = recordTodayInStreak(prev);
        if (next !== prev) void saveStudyKey('streak', next);
        return next;
      });
    }
  };

  const handleExportStudyBackup = () => {
    const payload: StudyBackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      history,
      bookmarks,
      highlights,
      notes,
      readingPlans: readingPlanProgress,
      streak,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scripture_voice_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportStudyMarkdown = () => {
    const markdown = buildStudyMarkdownExport({ lang, notes, bookmarks, highlights });
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scripture_voice_notes_${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportStudyBackup = (jsonText: string): { ok: boolean; count: number } => {
    const merged = mergeStudyBackup(jsonText, {
      history,
      bookmarks,
      highlights,
      notes,
      readingPlans: readingPlanProgress,
      streak,
    });
    if (!merged.ok) return { ok: false, count: 0 };

    if (merged.nextHistory) {
      setHistory(merged.nextHistory);
      void saveStudyKey('history', merged.nextHistory);
    }
    if (merged.nextBookmarks) {
      persistBookmarks(merged.nextBookmarks);
    }
    if (merged.nextHighlights) {
      persistHighlights(merged.nextHighlights);
    }
    if (merged.nextNotes) {
      persistNotes(merged.nextNotes);
    }
    if (merged.nextReadingPlans) {
      persistReadingPlanProgress(merged.nextReadingPlans);
    }
    if (merged.nextStreak) {
      setStreak(merged.nextStreak);
      void saveStudyKey('streak', merged.nextStreak);
    }
    return { ok: true, count: merged.count };
  };

  const handleCacheBookOffline = async () => {
    if (isCachingBook) return;
    setIsCachingBook(true);
    setAudioNotice(null);
    try {
      const cachedCount = await precacheBookChapters(activeBookSlug, lang);
      const book = getBookBySlug(activeBookSlug);
      const bookName = book ? getBookName(book, lang) : activeBookSlug;
      setAudioNotice(getUiStrings(lang).bookCachedNotice(bookName, cachedCount));
    } finally {
      setIsCachingBook(false);
    }
  };

  const handleCacheAllBooks = async (includeArtwork = true) => {
    if (isCachingAllBooks) return;
    setIsCachingAllBooks(true);
    setAudioNotice(null);
    setCacheAllProgress({ completed: 0, total: 1 });
    try {
      const result = await precacheEntireBible(
        availableLangs,
        (completed, total) => {
          setCacheAllProgress({ completed, total });
        },
        { includeArtwork }
      );
      if (result.cachedFiles > 0) {
        setAllBooksCacheStatus((prev) => ({
          cached: true,
          includeArtwork: prev.includeArtwork || result.includeArtwork,
          cachedFiles: result.cachedFiles,
        }));
        setAudioNotice(getUiStrings(lang).allBooksCachedNotice(result.cachedFiles));
      }
    } finally {
      setIsCachingAllBooks(false);
    }
  };

  const bookmarkedChapterKeys = useMemo(
    () => new Set(bookmarks.map((b) => `${b.bookSlug}_${b.chapter}`)),
    [bookmarks]
  );

  const savedChapterKeys = useMemo(() => {
    const merged = new Set<string>();
    for (const b of bookmarks) merged.add(`${b.bookSlug}_${b.chapter}`);
    for (const h of highlights) merged.add(`${h.bookSlug}_${h.chapter}`);
    for (const n of notes) merged.add(`${n.bookSlug}_${n.chapter}`);
    return merged;
  }, [bookmarks, highlights, notes]);

  const activeBookmarkedVerses = new Set(
    bookmarks
      .filter((b) => b.bookSlug === activeBookSlug && b.chapter === activeChapter && b.lang === lang)
      .map((b) => b.verse)
  );

  const activeVerseNotes = useMemo(() => {
    const map: Record<number, VerseNote> = {};
    for (const n of notes) {
      if (n.bookSlug === activeBookSlug && n.chapter === activeChapter && n.lang === lang) {
        map[n.verse] = n;
      }
    }
    return map;
  }, [notes, activeBookSlug, activeChapter, lang]);

  const activeVerseHighlights = useMemo(() => {
    const map: Record<number, VerseHighlight> = {};
    for (const h of highlights) {
      if (h.bookSlug === activeBookSlug && h.chapter === activeChapter && h.lang === lang) {
        map[h.verse] = h;
      }
    }
    return map;
  }, [highlights, activeBookSlug, activeChapter, lang]);

  // Global desktop keyboard shortcuts: Left/Right chapter nav, Space play/pause, / search, B bookmark
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isHistoryOpen || isReadingPlansOpen || isHowItWorksOpen || isGalleryOpen) return;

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

      if (e.key === '/') {
        const searchInput = document.querySelector<HTMLInputElement>('[data-search-input="true"]');
        if (searchInput) {
          e.preventDefault();
          searchInput.focus();
          searchInput.select();
        }
        return;
      }

      if (viewMode !== 'reader') return;

      if (e.key === 'ArrowLeft') {
        const prev = getAdjacentChapter(activeBookSlug, activeChapter, 'prev');
        if (prev) {
          e.preventDefault();
          navigateToChapter(prev.bookSlug, prev.chapter);
        }
      } else if (e.key === 'ArrowRight') {
        const next = getAdjacentChapter(activeBookSlug, activeChapter, 'next');
        if (next) {
          e.preventDefault();
          navigateToChapter(next.bookSlug, next.chapter);
        }
      } else if (e.key === ' ') {
        if (tag === 'BUTTON' || tag === 'A') return;
        e.preventDefault();
        if (activeAudio) {
          window.dispatchEvent(new CustomEvent('scripture-voice:toggle-play'));
        } else if (bundle) {
          handlePlayPodcast();
        }
      } else if ((e.key === 'b' || e.key === 'B') && bundle) {
        const targetVerseNum = spokenVerse ?? highlightVerse ?? bundle.scripture.verses[0]?.verse;
        const verseObj = bundle.scripture.verses.find((v) => v.verse === targetVerseNum);
        if (verseObj) {
          e.preventDefault();
          handleToggleBookmarkVerse(verseObj);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const ui = getUiStrings(lang);

  return (
    <div id="top" className="min-h-screen flex flex-col">
      <Header
        lang={lang}
        chineseScript={chineseScript}
        availableLangs={availableLangs}
        onLangChange={setLang}
        onToggleChineseScript={handleToggleChineseScript}
        onTogglePrimaryLang={handleTogglePrimaryLanguage}
        devotionalLength={devotionalLength}
        onLengthChange={setDevotionalLength}
        osVoices={matchingOsVoices}
        selectedVoiceURI={selectedVoiceURI}
        autoVoiceName={autoOsVoice?.name}
        onVoiceURIChange={handleVoiceURIChange}
        viewMode={viewMode}
        onOpenFlashcards={openFlashcardsFrontPage}
        onOpenReader={openReaderView}
        onOpenBookView={openBookView}
        onOpenGallery={() => setIsGalleryOpen(true)}
        onOpenReadingPlans={() => setIsReadingPlansOpen(true)}
        isSidebarOpen={isDesktopSidebarOpen}
        onToggleDesktopSidebar={() => setIsDesktopSidebarOpen((v) => !v)}
        onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode((v) => !v)}
        onOpenHistory={() => {
          setStudyLibraryTab(bookmarks.length > 0 && history.length === 0 ? 'bookmarks' : 'history');
          setIsHistoryOpen(true);
        }}
        onOpenHowItWorks={() => setIsHowItWorksOpen(true)}
        libraryCount={bookmarks.length + notes.length}
      />

      <div
        className={
          viewMode === 'flashcards' || viewMode === 'book'
            ? 'flex-1 w-full flex'
            : 'flex-1 max-w-[1440px] w-full mx-auto flex'
        }
      >
        <BibleSidebar
          lang={lang}
          mode={viewMode}
          activeBookSlug={activeBookSlug}
          activeChapter={activeChapter}
          onSelectChapter={(slug, ch) => {
            if (viewMode === 'flashcards') {
              setActiveBookSlug(slug);
              setActiveChapter(ch);
              setHighlightVerse(undefined);
              setSpokenVerse(undefined);
              setFlashcardJumpRequest({ bookSlug: slug, chapter: ch, nonce: Date.now() });
            } else if (viewMode === 'book') {
              navigateToChapter(slug, ch, undefined, 'book');
            } else {
              navigateToChapter(slug, ch, undefined, 'reader');
            }
          }}
          isDesktopOpen={isDesktopSidebarOpen}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          onOpenGallery={() => setIsGalleryOpen(true)}
          savedChapterKeys={savedChapterKeys}
          onCacheAllBooks={handleCacheAllBooks}
          isCachingAllBooks={isCachingAllBooks}
          cacheAllProgress={cacheAllProgress}
          allBooksCacheStatus={allBooksCacheStatus}
        />

        {viewMode === 'flashcards' ? (
          <main className="flex-1 min-w-0 overflow-hidden">
            <Suspense
              fallback={
                <div className="h-[calc(100dvh-5.75rem)] md:h-[calc(100dvh-3.5rem)] flex items-center justify-center bg-[#100e0d] text-sm text-white/75">
                  {ui.loadingArchive}
                </div>
              }
            >
              <FlashcardFrontPage
                lang={lang}
                chineseScript={chineseScript}
                availableLangs={availableLangs}
                onLangChange={setLang}
                onToggleChineseScript={handleToggleChineseScript}
                onTogglePrimaryLang={handleTogglePrimaryLanguage}
                isBilingual={isBilingual}
                onToggleBilingual={() => setIsBilingual((v) => !v)}
                isDarkMode={isDarkMode}
                onToggleDarkMode={() => setIsDarkMode((v) => !v)}
                activeOsVoice={activeOsVoice}
                selectedVoiceURI={selectedVoiceURI}
                onVoiceURIChange={handleVoiceURIChange}
                playbackRate={playbackRate}
                autoNext={autoNext}
                bookmarks={bookmarks}
                isModalOpen={isHistoryOpen || isReadingPlansOpen || isHowItWorksOpen || isGalleryOpen}
                jumpRequest={flashcardJumpRequest}
                isIndexOpen={isDesktopSidebarOpen || isMobileSidebarOpen}
                onToggleIndex={handleToggleIndexFromFlashcards}
                onOpenIndex={handleOpenIndexFromFlashcards}
                onActiveCardChange={handleActiveFlashcardChange}
                onToggleChapterBookmark={(slug, ch) => void handleToggleChapterBookmark(slug, ch)}
                onOpenChapter={(slug, ch, verse) => navigateToChapter(slug, ch, verse, 'reader')}
              />
            </Suspense>
          </main>
        ) : viewMode === 'book' ? (
          <main className={`flex-1 min-w-0 ${activeAudio ? 'pb-24' : ''}`}>
            <Suspense
              fallback={
                <div className="min-h-[70vh] flex items-center justify-center text-sm text-bible-600 dark:text-[#b8a597]">
                  {ui.loadingArchive}
                </div>
              }
            >
              <BibleBookView
                bundle={bundle}
                secondaryBundle={secondaryBundle}
                lang={lang}
                chineseScript={chineseScript}
                isBilingual={isBilingual}
                onToggleBilingual={() => setIsBilingual((v) => !v)}
                onTogglePrimaryLang={handleTogglePrimaryLanguage}
                onToggleChineseScript={handleToggleChineseScript}
                activeBookSlug={activeBookSlug}
                activeChapter={activeChapter}
                highlightVerse={highlightVerse}
                fontSize={fontSize}
                onFontSizeChange={setFontSize}
                isDarkMode={isDarkMode}
                onToggleDarkMode={() => setIsDarkMode((v) => !v)}
                bookmarkedVerses={activeBookmarkedVerses}
                onToggleChapterBookmark={(slug, ch) => void handleToggleChapterBookmark(slug, ch)}
                onToggleBookmarkVerse={handleToggleBookmarkVerse}
                verseHighlights={activeVerseHighlights}
                onSetVerseHighlight={handleSetVerseHighlight}
                verseNotes={activeVerseNotes}
                onSaveVerseNote={handleSaveVerseNote}
                onDeleteVerseNote={handleDeleteVerseNote}
                activeSpokenVerse={spokenVerse}
                isAudioPlaying={Boolean(activeAudio) && isAudioPlaying}
                isAudioActive={Boolean(activeAudio)}
                onPlayPodcast={(startVerse) => void handlePlayPodcast(startVerse)}
                onTogglePlayAudio={() =>
                  window.dispatchEvent(new CustomEvent('scripture-voice:toggle-play'))
                }
                onSelectChapter={(slug, ch) => {
                  setBookResumeNotice(null);
                  navigateToChapter(slug, ch, undefined, 'book');
                }}
                onJumpToPassage={(slug, ch, verse) => {
                  setBookResumeNotice(null);
                  navigateToChapter(slug, ch, verse, 'book');
                }}
                initialBookPage={bookTargetPage}
                bookResumeNotice={bookResumeNotice}
                onDismissBookResumeNotice={() => setBookResumeNotice(null)}
                resumeCandidate={resumeCandidate}
                onResumeSession={(target) => {
                  setResumeCandidate(null);
                  setBookResumeNotice(null);
                  setLang(target.lang);
                  if (typeof target.bookPage === 'number' && target.bookPage > 0) {
                    setBookTargetPage({
                      bookSlug: target.bookSlug,
                      chapter: target.chapter,
                      page: target.bookPage,
                      nonce: Date.now(),
                    });
                  }
                  navigateToChapter(target.bookSlug, target.chapter, target.verse, 'book');
                }}
                onDismissResumeCandidate={() => setResumeCandidate(null)}
                onBookPageChange={handleBookPageChange}
                osVoices={matchingOsVoices.length > 0 ? matchingOsVoices : allOsVoices}
                selectedVoiceURI={selectedVoiceURI}
                autoVoiceName={autoOsVoice?.name}
                onVoiceURIChange={handleVoiceURIChange}
                onOpenFlashcards={openFlashcardsFrontPage}
                onOpenStudyReader={openReaderView}
                onOpenIndex={handleOpenIndexFromFlashcards}
                onOpenGallery={() => setIsGalleryOpen(true)}
                onOpenReadingPlans={() => setIsReadingPlansOpen(true)}
                onOpenHistory={() => {
                  setStudyLibraryTab(bookmarks.length > 0 && history.length === 0 ? 'bookmarks' : 'history');
                  setIsHistoryOpen(true);
                }}
                libraryCount={bookmarks.length + notes.length}
                isModalOpen={isHistoryOpen || isReadingPlansOpen || isHowItWorksOpen || isGalleryOpen}
              />
            </Suspense>
          </main>
        ) : (
          <main
            className={`flex-1 min-w-0 px-4 sm:px-8 lg:px-10 py-6 sm:py-8 space-y-6 ${
              activeAudio ? 'pb-28' : 'pb-12'
            }`}
          >
            <SearchBar
              lang={lang}
              activeBookSlug={activeBookSlug}
              onSelectResult={(slug, ch, verse) => navigateToChapter(slug, ch, verse)}
            />

            {resumeCandidate && (
              <div className="no-print max-w-4xl mx-auto px-4 py-2.5 bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 text-bible-800 dark:text-[#e3d7cd]">
                  <span className="text-bible-500 dark:text-[#9c897c]">{ui.continueReadingPrefix}</span>
                  <span className="font-display font-semibold text-bible-900 dark:text-[#f3ece6]">
                    {(() => {
                      const b = getBookBySlug(resumeCandidate.bookSlug);
                      return `${b ? getBookName(b, lang) : resumeCandidate.bookSlug} ${resumeCandidate.chapter}${
                        resumeCandidate.verse ? `:${resumeCandidate.verse}` : ''
                      }`;
                    })()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = resumeCandidate;
                      setResumeCandidate(null);
                      setLang(target.lang);
                      navigateToChapter(target.bookSlug, target.chapter, target.verse);
                    }}
                    className="inline-flex items-center gap-1 h-7 px-2.5 text-xs font-medium text-white bg-bible-800 hover:bg-bible-900 dark:bg-[#7c5c4c] dark:hover:bg-[#8e6a59] rounded-md transition-colors whitespace-nowrap"
                  >
                    <span>{ui.resumeReadingButton}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setResumeCandidate(null)}
                    aria-label={ui.dismissBannerAria}
                    className="inline-flex items-center justify-center w-7 h-7 rounded-md text-bible-500 dark:text-[#9c897c] hover:text-bible-900 dark:hover:text-[#f3ece6] hover:bg-bible-100 dark:hover:bg-[#2d2723] transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {audioNotice && (
              <div
                role="status"
                className="no-print max-w-4xl mx-auto px-4 py-3 bg-bible-50 dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-lg text-xs text-bible-800 dark:text-[#e3d7cd]"
              >
                {audioNotice}
              </div>
            )}

            <>
              {/* Quick Flagship Editions Strip */}
              <div className="no-print max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-bible-500 dark:text-[#9c897c] border-b border-bible-200/80 dark:border-[#362e29] pb-3">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span>{ui.featuredEditionsLabel}</span>
                  {FLAGSHIP_PASSAGES.map((item, idx) => {
                    const isSelected =
                      activeBookSlug === item.bookSlug && activeChapter === item.chapter;
                    const bookMeta = getBookBySlug(item.bookSlug);
                    const localizedLabel = `${bookMeta ? getBookName(bookMeta, lang) : item.bookSlug} ${item.chapter}`;
                    return (
                      <span key={`${item.bookSlug}_${item.chapter}`} className="inline-flex items-center gap-2.5">
                        {idx > 0 && <span aria-hidden="true">·</span>}
                        <button
                          type="button"
                          onClick={() => navigateToChapter(item.bookSlug, item.chapter)}
                          className={`transition-colors whitespace-nowrap ${
                            isSelected
                              ? 'font-semibold text-bible-900 dark:text-[#f3ece6] underline decoration-bible-700 dark:decoration-[#c7b5a8] underline-offset-4'
                              : 'text-bible-700 dark:text-[#c7b5a8] hover:text-bible-900 dark:hover:text-[#f3ece6]'
                          }`}
                        >
                          {localizedLabel}
                        </button>
                      </span>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsGalleryOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-bible-800 dark:text-[#e3d7cd] hover:text-bible-900 dark:hover:text-[#f3ece6] underline decoration-bible-400 dark:decoration-[#63544b] underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8]" />
                    <span>{ui.galleryButton}</span>
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setIsReadingPlansOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-bible-800 dark:text-[#e3d7cd] hover:text-bible-900 dark:hover:text-[#f3ece6] underline decoration-bible-400 dark:decoration-[#63544b] underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    <CalendarCheck className="w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8]" />
                    <span>{ui.readingPlansButton}</span>
                  </button>
                </div>
              </div>

              <div className="max-w-4xl mx-auto">
                {loadError ? (
                  <div className="bg-white dark:bg-[#1c1917] border border-red-200 dark:border-red-800/60 rounded-xl p-10 text-center space-y-3">
                    <p className="text-sm text-red-800 dark:text-red-200">
                      {ui.bookLoadError(
                        (() => {
                          const b = getBookBySlug(activeBookSlug);
                          return b ? getBookName(b, lang) : activeBookSlug;
                        })()
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        clearContentCaches();
                        setReloadNonce((n) => n + 1);
                      }}
                      className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-medium bg-bible-800 hover:bg-bible-900 dark:bg-[#7c5c4c] dark:hover:bg-[#8e6a59] text-white rounded-md transition-colors"
                    >
                      {ui.retryButton}
                    </button>
                  </div>
                ) : bundle && bundle.scripture.bookSlug === activeBookSlug ? (
                  <Suspense
                    fallback={
                      <div className="bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] rounded-xl p-12 text-center text-sm text-bible-500 dark:text-[#9c897c]">
                        {ui.loadingArchive}
                      </div>
                    }
                  >
                    <PassageReader
                      bundle={bundle}
                      secondaryBundle={secondaryBundle}
                      chineseScript={chineseScript}
                      isBilingual={isBilingual}
                      onToggleBilingual={() => setIsBilingual((v) => !v)}
                      isLoading={isLoading}
                      devotionalLength={devotionalLength}
                      voice={activeVoiceLabel}
                      highlightVerse={highlightVerse}
                      activeSpokenVerse={spokenVerse}
                      isPodcastPlaying={Boolean(activeAudio) && isAudioPlaying}
                      selectedVoiceURI={selectedVoiceURI}
                      playbackRate={playbackRate}
                      fontSize={fontSize}
                      onFontSizeChange={setFontSize}
                      bookmarkedVerses={activeBookmarkedVerses}
                      onToggleBookmarkVerse={handleToggleBookmarkVerse}
                      verseHighlights={activeVerseHighlights}
                      onSetVerseHighlight={handleSetVerseHighlight}
                      verseNotes={activeVerseNotes}
                      onSaveVerseNote={handleSaveVerseNote}
                      onDeleteVerseNote={handleDeleteVerseNote}
                      onCacheBookOffline={handleCacheBookOffline}
                      isCachingBook={isCachingBook}
                      onNavigateChapter={(slug, ch) => navigateToChapter(slug, ch)}
                      onPlayPodcast={(startVerse) => void handlePlayPodcast(startVerse)}
                      onPlayLyrics={() => void handlePlayLyrics()}
                    />
                  </Suspense>
                ) : (
                  <div className="bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] rounded-xl p-12 text-center text-sm text-bible-500 dark:text-[#9c897c]">
                    {ui.loadingBookLabel(
                      (() => {
                        const b = getBookBySlug(activeBookSlug);
                        return b ? getBookName(b, lang) : activeBookSlug;
                      })()
                    )}
                  </div>
                )}
              </div>
            </>
          </main>
        )}
      </div>

      <Suspense fallback={null}>
        {activeAudio && (
          <AudioPlayer
            lang={lang}
            chapterKey={activeAudio.chapterKey}
            title={activeAudio.title}
            artworkUrl={bundle?.artwork?.url}
            segments={activeAudio.segments}
            startVerse={activeAudio.startVerse}
            playRequestId={activeAudio.playRequestId}
            playbackRate={playbackRate}
            onPlaybackRateChange={setPlaybackRate}
            audioMode={audioMode}
            onAudioModeChange={setAudioMode}
            autoNext={autoNext}
            onAutoNextChange={setAutoNext}
            hasPrevChapter={hasPrevAdjacentChapter}
            hasNextChapter={hasNextAdjacentChapter}
            onSkipPrevChapter={handleSkipPrevChapter}
            onSkipNextChapter={handleSkipNextChapter}
            onChapterFinishedNext={handleChapterFinishedNext}
            selectedVoiceURI={selectedVoiceURI}
            onVoiceURIChange={handleVoiceURIChange}
            onClose={() => {
              setActiveAudio(null);
              setIsAudioPlaying(false);
              setSpokenVerse(undefined);
            }}
            onActiveVerseChange={setSpokenVerse}
            onPlayingChange={setIsAudioPlaying}
          />
        )}

        {isHistoryOpen && (
          <HistoryDrawer
            lang={lang}
            isOpen={isHistoryOpen}
            activeTab={studyLibraryTab}
            onTabChange={setStudyLibraryTab}
            items={history}
            bookmarks={bookmarks}
            highlights={highlights}
            notes={notes}
            onClose={() => setIsHistoryOpen(false)}
            onSelect={(item) => {
              setLang(item.lang);
              navigateToChapter(item.bookSlug, item.chapter);
            }}
            onSelectBookmark={(bm) => {
              setLang(bm.lang);
              navigateToChapter(bm.bookSlug, bm.chapter, bm.verse);
            }}
            onSelectHighlight={(hl) => {
              setLang(hl.lang);
              navigateToChapter(hl.bookSlug, hl.chapter, hl.verse);
            }}
            onSelectNote={(n) => {
              setLang(n.lang);
              navigateToChapter(n.bookSlug, n.chapter, n.verse);
            }}
            onRemoveBookmark={handleRemoveBookmark}
            onRemoveHighlight={handleRemoveHighlight}
            onRemoveNote={handleRemoveNoteById}
            onClear={handleClearHistory}
            onClearBookmarks={handleClearBookmarks}
            onClearHighlights={handleClearHighlights}
            onClearNotes={handleClearNotes}
            onExportBackup={handleExportStudyBackup}
            onExportMarkdown={handleExportStudyMarkdown}
            onImportBackup={handleImportStudyBackup}
          />
        )}

        {isReadingPlansOpen && (
          <ReadingPlansModal
            lang={lang}
            isOpen={isReadingPlansOpen}
            progress={readingPlanProgress}
            streak={streak}
            onSelectPlan={handleSelectReadingPlan}
            onToggleDayCompleted={handleTogglePlanDayCompleted}
            onOpenPassage={(slug, ch) => navigateToChapter(slug, ch)}
            onClose={() => setIsReadingPlansOpen(false)}
          />
        )}

        {isHowItWorksOpen && (
          <HowItWorksModal
            lang={lang}
            isOpen={isHowItWorksOpen}
            onClose={() => setIsHowItWorksOpen(false)}
          />
        )}

        {isGalleryOpen && (
          <ArtworkGalleryModal
            lang={lang}
            isOpen={isGalleryOpen}
            activeBookSlug={activeBookSlug}
            activeChapter={activeChapter}
            bookmarkedKeys={bookmarkedChapterKeys}
            onSelectChapter={(slug, ch) => navigateToChapter(slug, ch, undefined, 'reader')}
            onOpenInBook={(slug, ch) => navigateToChapter(slug, ch, undefined, 'book')}
            onToggleBookmark={(slug, ch) => void handleToggleChapterBookmark(slug, ch)}
            onClose={() => setIsGalleryOpen(false)}
          />
        )}
      </Suspense>

      <OfflineIndicator lang={lang} />
    </div>
  );
}
