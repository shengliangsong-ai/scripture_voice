import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BibleSidebar } from './components/BibleSidebar';
import { Header } from './components/Header';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PassageReader } from './components/PassageReader';
import { SearchBar } from './components/SearchBar';

const AudioPlayer = lazy(() =>
  import('./components/AudioPlayer').then((m) => ({ default: m.AudioPlayer }))
);
const HistoryDrawer = lazy(() =>
  import('./components/HistoryDrawer').then((m) => ({ default: m.HistoryDrawer }))
);
const HowItWorksModal = lazy(() =>
  import('./components/HowItWorksModal').then((m) => ({ default: m.HowItWorksModal }))
);
import {
  DEFAULT_UI_LANGS,
  DEVOTIONAL_LENGTHS,
  SUPPORTED_LANGUAGES,
  getAdjacentChapter,
  getBookBySlug,
  getBookName,
  getLanguageOption,
} from './data/bibleBooks';
import { getUiStrings } from './data/uiStrings';
import {
  LoadedChapterBundle,
  bibleDataService,
  clearContentCaches,
  getAvailableLanguagesFromManifest,
  hasAllBooksCachedForCurrentVersion,
  loadChapterBundle,
  precacheBookChapters,
  precacheEntireBible,
} from './services/offlineDataService';
import {
  AudioSegment,
  DevotionalLength,
  ReaderFontSize,
  ReadingHistoryItem,
  SupportedLang,
  VerseBookmark,
} from './types/scripture';
import {
  parseChapterSessionFromUrl,
  syncUrlToChapterSession,
} from './utils/deepLink';
import {
  getNaturalVoicesForLanguage,
  pickNaturalOsVoice,
  readSavedOsVoices,
  saveOsVoiceForLocale,
  useSpeechVoices,
} from './utils/speechVoices';

const HISTORY_STORAGE_KEY = 'scripture_voice_history_v1';
const BOOKMARKS_STORAGE_KEY = 'scripture_voice_bookmarks_v1';
const PREFS_STORAGE_KEY = 'scripture_voice_prefs_v1';

interface StoredPrefs {
  lang?: SupportedLang;
  devotionalLength?: DevotionalLength;
  fontSize?: ReaderFontSize;
  playbackRate?: number;
  isBilingual?: boolean;
  audioMode?: 'full' | 'scripture';
  autoNext?: boolean;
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
  { bookSlug: 'exodus', chapter: 1 },
  { bookSlug: 'ezra', chapter: 2 },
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
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readStoredBookmarks(): VerseBookmark[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [initialUrlSession] = useState(() => parseChapterSessionFromUrl());
  const [initialPrefs] = useState<StoredPrefs>(() => readStoredPrefs());
  const [availableLangs, setAvailableLangs] = useState<SupportedLang[]>(DEFAULT_UI_LANGS);
  const [lang, setLang] = useState<SupportedLang>(() => {
    if (initialUrlSession.lang && DEFAULT_UI_LANGS.includes(initialUrlSession.lang)) {
      return initialUrlSession.lang;
    }
    return DEFAULT_UI_LANGS.includes(initialPrefs.lang as SupportedLang) ? initialPrefs.lang! : 'en';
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
  const [autoNext, setAutoNext] = useState<boolean>(() => Boolean(initialPrefs.autoNext));
  const { voices: allOsVoices } = useSpeechVoices();
  const [savedVoiceByLocale, setSavedVoiceByLocale] = useState<Record<string, string>>(() =>
    readSavedOsVoices()
  );

  const activeBcp47 = getLanguageOption(lang).bcp47;
  const matchingOsVoices = useMemo(
    () => getNaturalVoicesForLanguage(allOsVoices, activeBcp47),
    [allOsVoices, activeBcp47]
  );
  const rawSavedVoiceURI = savedVoiceByLocale[activeBcp47] ?? '';
  const selectedVoiceURI = matchingOsVoices.some((v) => v.voiceURI === rawSavedVoiceURI)
    ? rawSavedVoiceURI
    : '';
  const autoOsVoice = useMemo(
    () => pickNaturalOsVoice(allOsVoices, activeBcp47),
    [allOsVoices, activeBcp47]
  );
  const activeOsVoice = useMemo(
    () => pickNaturalOsVoice(allOsVoices, activeBcp47, selectedVoiceURI),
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
    try {
      localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify({
          lang,
          devotionalLength,
          fontSize,
          playbackRate,
          isBilingual,
          audioMode,
          autoNext,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [lang, devotionalLength, fontSize, playbackRate, isBilingual, audioMode, autoNext]);

  const [activeBookSlug, setActiveBookSlug] = useState<string>(
    () => initialUrlSession.bookSlug ?? 'john'
  );
  const [activeChapter, setActiveChapter] = useState<number>(
    () => initialUrlSession.chapter ?? 3
  );
  const [highlightVerse, setHighlightVerse] = useState<number | undefined>(
    () => initialUrlSession.verse
  );
  const [spokenVerse, setSpokenVerse] = useState<number | undefined>(undefined);

  const [bundle, setBundle] = useState<LoadedChapterBundle | null>(null);
  const [secondaryBundle, setSecondaryBundle] = useState<LoadedChapterBundle | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCachingBook, setIsCachingBook] = useState<boolean>(false);
  const [isCachingAllBooks, setIsCachingAllBooks] = useState<boolean>(false);
  const [cacheAllProgress, setCacheAllProgress] = useState<{
    completed: number;
    total: number;
  } | null>(null);
  const [allBooksCached, setAllBooksCached] = useState<boolean>(() =>
    hasAllBooksCachedForCurrentVersion()
  );
  const [loadError, setLoadError] = useState<boolean>(false);
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState<boolean>(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState<boolean>(false);

  const [history, setHistory] = useState<ReadingHistoryItem[]>(() => readStoredHistory());
  const [bookmarks, setBookmarks] = useState<VerseBookmark[]>(() => readStoredBookmarks());

  const [activeAudio, setActiveAudio] = useState<{
    chapterKey: string;
    title: string;
    segments: AudioSegment[];
    startVerse?: number;
    playRequestId: number;
  } | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  const recordHistory = useCallback(
    (bookSlug: string, chapter: number, activeLang: SupportedLang) => {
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
        ].slice(0, 30);

        try {
          localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    []
  );

  useEffect(() => {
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
        recordHistory(activeBookSlug, activeChapter, lang);
      })
      .catch(() => {
        if (cancelled) return;
        setLoadError(true);
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeBookSlug, activeChapter, lang, reloadNonce, recordHistory]);

  const companionLang: SupportedLang = lang === 'en' ? 'zh-CN' : 'en';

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
      setActiveAudio((prev) =>
        prev
          ? {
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
            }
          : null
      );
    } else {
      setActiveAudio((prev) =>
        prev
          ? {
              ...prev,
              chapterKey: nextChapterKey,
              title: `${ref} · ${ui.podcastLabel}`,
              segments: buildLiveSegments(bundle, lang, currentVoiceLabel, devotionalLength, audioMode),
            }
          : null
      );
    }
  }, [lang, devotionalLength, audioMode, bundle, activeBookSlug, activeChapter, buildLiveSegments]);

  useEffect(() => {
    const book = getBookBySlug(activeBookSlug);
    const uiStrings = getUiStrings(lang);
    const ref = `${book ? getBookName(book, lang) : activeBookSlug} ${activeChapter}`;
    document.title = `${ref} — ${uiStrings.appName}`;
    syncUrlToChapterSession(
      { bookSlug: activeBookSlug, chapter: activeChapter, verse: highlightVerse, lang },
      'replace'
    );
  }, [activeBookSlug, activeChapter, highlightVerse, lang]);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseChapterSessionFromUrl();
      if (parsed.bookSlug) {
        setActiveBookSlug(parsed.bookSlug);
        setActiveChapter(parsed.chapter ?? 1);
        setHighlightVerse(parsed.verse);
        setSpokenVerse(undefined);
      }
      if (parsed.lang) {
        setLang(parsed.lang);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateToChapter = useCallback(
    (bookSlug: string, chapter: number, verse?: number) => {
      setActiveBookSlug(bookSlug);
      setActiveChapter(chapter);
      setHighlightVerse(verse);
      setSpokenVerse(undefined);
      syncUrlToChapterSession({ bookSlug, chapter, verse, lang }, 'push');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [lang]
  );

  const handleChapterFinishedNext = useCallback(() => {
    const next = getAdjacentChapter(activeBookSlug, activeChapter, 'next');
    if (!next) return;
    navigateToChapter(next.bookSlug, next.chapter);
  }, [activeBookSlug, activeChapter, navigateToChapter]);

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
    setActiveAudio({
      chapterKey: `${activeBookSlug}_${activeChapter}_podcast`,
      title: `${ref} · ${ui.podcastLabel}`,
      segments,
      startVerse,
      playRequestId: Date.now(),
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

    setActiveAudio({
      chapterKey: `${activeBookSlug}_${activeChapter}_lyrics`,
      title: `${ref} · ${ui.lyricsModeLabel}`,
      playRequestId: Date.now(),
      segments: [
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
      ],
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const persistBookmarks = (next: VerseBookmark[]) => {
    setBookmarks(next);
    try {
      localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const handleToggleBookmarkVerse = (v: { verse: number; text: string }) => {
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
    persistBookmarks([item, ...bookmarks].slice(0, 100));
  };

  const handleRemoveBookmark = (id: string) => {
    persistBookmarks(bookmarks.filter((b) => b.id !== id));
  };

  const handleClearBookmarks = () => {
    persistBookmarks([]);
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

  const handleCacheAllBooks = async () => {
    if (isCachingAllBooks) return;
    setIsCachingAllBooks(true);
    setAudioNotice(null);
    setCacheAllProgress({ completed: 0, total: 1 });
    try {
      const result = await precacheEntireBible(availableLangs, (completed, total) => {
        setCacheAllProgress({ completed, total });
      });
      if (result.cachedFiles > 0) {
        setAllBooksCached(true);
        setAudioNotice(getUiStrings(lang).allBooksCachedNotice(result.cachedFiles));
      }
    } finally {
      setIsCachingAllBooks(false);
    }
  };

  const activeBookmarkedVerses = new Set(
    bookmarks
      .filter((b) => b.bookSlug === activeBookSlug && b.chapter === activeChapter && b.lang === lang)
      .map((b) => b.verse)
  );

  const ui = getUiStrings(lang);

  return (
    <div id="top" className="min-h-screen flex flex-col">
      <Header
        lang={lang}
        availableLangs={availableLangs}
        onLangChange={setLang}
        devotionalLength={devotionalLength}
        onLengthChange={setDevotionalLength}
        osVoices={matchingOsVoices}
        selectedVoiceURI={selectedVoiceURI}
        autoVoiceName={autoOsVoice?.name}
        onVoiceURIChange={handleVoiceURIChange}
        isSidebarOpen={isDesktopSidebarOpen}
        onToggleDesktopSidebar={() => setIsDesktopSidebarOpen((v) => !v)}
        onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenHowItWorks={() => setIsHowItWorksOpen(true)}
        historyCount={history.length}
      />

      <div className="flex-1 max-w-[1440px] w-full mx-auto flex">
        <BibleSidebar
          lang={lang}
          activeBookSlug={activeBookSlug}
          activeChapter={activeChapter}
          onSelectChapter={(slug, ch) => navigateToChapter(slug, ch)}
          isDesktopOpen={isDesktopSidebarOpen}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          onCacheAllBooks={handleCacheAllBooks}
          isCachingAllBooks={isCachingAllBooks}
          cacheAllProgress={cacheAllProgress}
          allBooksCached={allBooksCached}
        />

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

          {/* Quick Flagship Editions Strip */}
          <div className="no-print max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-bible-500 border-b border-bible-200/80 pb-3">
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
                          ? 'font-semibold text-bible-900 underline decoration-bible-700 underline-offset-4'
                          : 'text-bible-700 hover:text-bible-900'
                      }`}
                    >
                      {localizedLabel}
                    </button>
                  </span>
                );
              })}
            </div>
            <span className="text-[11px] text-bible-500 tabular-nums">
              {ui.offlineArchiveBadge} · v{__APP_VERSION__} ({__BUILD_TIME__})
            </span>
          </div>

          {audioNotice && (
            <div
              role="status"
              className="no-print max-w-4xl mx-auto px-4 py-3 bg-bible-50 border border-bible-200 rounded-lg text-xs text-bible-800"
            >
              {audioNotice}
            </div>
          )}

          <div className="max-w-4xl mx-auto">
            {loadError ? (
              <div className="bg-white border border-red-200 rounded-xl p-10 text-center space-y-3">
                <p className="text-sm text-red-800">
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
                  className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-medium bg-bible-800 text-white rounded-md hover:bg-bible-900 transition-colors"
                >
                  {ui.retryButton}
                </button>
              </div>
            ) : bundle && bundle.scripture.bookSlug === activeBookSlug ? (
              <PassageReader
                bundle={bundle}
                secondaryBundle={secondaryBundle}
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
                onCacheBookOffline={handleCacheBookOffline}
                isCachingBook={isCachingBook}
                onNavigateChapter={(slug, ch) => navigateToChapter(slug, ch)}
                onPlayPodcast={(startVerse) => void handlePlayPodcast(startVerse)}
                onPlayLyrics={() => void handlePlayLyrics()}
              />
            ) : (
              <div className="bg-white border border-bible-200 rounded-xl p-12 text-center text-sm text-bible-500">
                {ui.loadingBookLabel(
                  (() => {
                    const b = getBookBySlug(activeBookSlug);
                    return b ? getBookName(b, lang) : activeBookSlug;
                  })()
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      <Suspense fallback={null}>
        {activeAudio && (
          <AudioPlayer
            lang={lang}
            chapterKey={activeAudio.chapterKey}
            title={activeAudio.title}
            segments={activeAudio.segments}
            startVerse={activeAudio.startVerse}
            playRequestId={activeAudio.playRequestId}
            playbackRate={playbackRate}
            onPlaybackRateChange={setPlaybackRate}
            audioMode={audioMode}
            onAudioModeChange={setAudioMode}
            autoNext={autoNext}
            onAutoNextChange={setAutoNext}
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
            items={history}
            bookmarks={bookmarks}
            onClose={() => setIsHistoryOpen(false)}
            onSelect={(item) => {
              setLang(item.lang);
              navigateToChapter(item.bookSlug, item.chapter);
            }}
            onSelectBookmark={(bm) => {
              setLang(bm.lang);
              navigateToChapter(bm.bookSlug, bm.chapter, bm.verse);
            }}
            onRemoveBookmark={handleRemoveBookmark}
            onClear={handleClearHistory}
            onClearBookmarks={handleClearBookmarks}
          />
        )}

        {isHowItWorksOpen && (
          <HowItWorksModal
            lang={lang}
            isOpen={isHowItWorksOpen}
            onClose={() => setIsHowItWorksOpen(false)}
          />
        )}
      </Suspense>

      <OfflineIndicator lang={lang} />
    </div>
  );
}
