import {
  ArrowUpRight,
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Moon,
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
import { loadChapterBundle } from '../services/offlineDataService';
import { SupportedLang, VerseBookmark } from '../types/scripture';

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

interface FlashcardFrontPageProps {
  lang: SupportedLang;
  availableLangs?: SupportedLang[];
  onLangChange: (lang: SupportedLang) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  activeOsVoice?: SpeechSynthesisVoice | null;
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

export function FlashcardFrontPage({
  lang,
  availableLangs = DEFAULT_UI_LANGS,
  onLangChange,
  isDarkMode,
  onToggleDarkMode,
  activeOsVoice,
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
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const feedRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const prefetchedUrlsRef = useRef<Set<string>>(new Set());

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

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  useEffect(() => {
    return () => stopSpeech();
  }, [stopSpeech]);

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

  // Stop speech & prefetch upcoming 2 slides whenever active slide changes
  useEffect(() => {
    stopSpeech();
    if (!activeCard) return;

    for (const offset of [1, 2]) {
      const next = deck[(safeIndex + offset) % deck.length];
      if (next?.artworkUrl && !prefetchedUrlsRef.current.has(next.artworkUrl)) {
        prefetchedUrlsRef.current.add(next.artworkUrl);
        const img = new window.Image();
        img.decoding = 'async';
        img.src = next.artworkUrl;
      }
    }
  }, [safeIndex, activeCard, deck, stopSpeech]);

  const goToIndex = useCallback(
    (nextIndex: number) => {
      if (deck.length === 0) return;
      const clamped = Math.max(0, Math.min(deck.length - 1, nextIndex));
      setActiveIndex(clamped);
      slideRefs.current[clamped]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [deck.length]
  );

  const handleToggleAudio = useCallback(async () => {
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    if (
      !activeCard ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      return;
    }

    setIsSpeaking(true);
    try {
      const bundle = await loadChapterBundle(activeCard.bookSlug, activeCard.chapter, lang);
      const book = getBookBySlug(activeCard.bookSlug);
      const bookName = book ? getBookName(book, lang) : activeCard.bookSlug;
      const intro = lang.startsWith('zh')
        ? `${bookName}第${activeCard.chapter}章。`
        : `${bookName}, chapter ${activeCard.chapter}.`;
      const opening = bundle.scripture.verses[0]?.text ?? '';
      const text = `${intro} ${opening}`.trim();

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      if (activeOsVoice) {
        utterance.voice = activeOsVoice;
        utterance.lang = activeOsVoice.lang;
      } else {
        utterance.lang = lang === 'zh' ? 'zh-TW' : lang === 'zh-CN' ? 'zh-CN' : 'en-US';
      }
      utterance.rate = playbackRate;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
    }
  }, [isSpeaking, stopSpeech, activeCard, lang, activeOsVoice, playbackRate]);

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
      {/* Minimal Top-Left Testament Quick Switch (New Bible default vs Old) */}
      <div className="pointer-events-none absolute top-3 left-3 sm:left-6 z-20 flex items-center gap-2">
        <div
          role="group"
          aria-label={ui.flashcards.eyebrow}
          className="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-xl bg-black/45 backdrop-blur-md border border-white/15"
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

                {/* Tap-to-Open Full Detail Page Hit Area */}
                <button
                  type="button"
                  onClick={() => onOpenChapter(card.bookSlug, card.chapter)}
                  aria-label={`${reference} — ${ui.flashcards.openChapter}`}
                  className="group relative z-10 w-full h-full flex items-center justify-center px-0 sm:px-16 lg:px-24 py-14 focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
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
                  </div>
                </button>

                {/* Subtle Bottom Scrim for Minimal Reference Label */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/85 via-black/35 to-transparent z-10"
                />

                {/* Minimal Text Overlay (Image-First, Less Words) */}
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

                  {/* Listen Audio */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleToggleAudio();
                    }}
                    aria-label={ui.flashcards.shortsAudioButton}
                    className="flex flex-col items-center gap-1 group"
                  >
                    <span
                      className={`inline-flex items-center justify-center w-12 h-12 rounded-full backdrop-blur-md border transition-colors ${
                        isSpeaking && idx === safeIndex
                          ? 'bg-white text-[#1a1614] border-white'
                          : 'bg-black/45 border-white/15 text-white group-hover:bg-black/70'
                      }`}
                    >
                      {isSpeaking && idx === safeIndex ? (
                        <Square className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-5 h-5" />
                      )}
                    </span>
                    <span className="text-[11px] font-medium text-white/90 drop-shadow">
                      {ui.flashcards.shortsAudioButton}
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
