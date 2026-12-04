import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Languages,
  RotateCcw,
  Shuffle,
  Square,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BIBLE_BOOKS,
  CHAPTER_ARTWORK_MAP,
  getBookBySlug,
  getBookName,
  getChapterArtwork,
} from '../data/bibleBooks';
import { getUiStrings } from '../data/uiStrings';
import { LoadedChapterBundle, loadChapterBundle } from '../services/offlineDataService';
import { DevotionalLength, SupportedLang, VerseBookmark } from '../types/scripture';

type DeckScope = 'NT' | 'OT' | 'ALL' | 'BOOKMARKED';
type NtSectionFilter = 'ALL' | 'GOSPELS' | 'ACTS' | 'PAUL' | 'GENERAL' | 'REVELATION';
type CardStudyMode = 'study' | 'quiz';

export interface FlashcardItem {
  key: string;
  bookId: number;
  bookSlug: string;
  chapter: number;
  chaptersInBook: number;
  testament: 'OT' | 'NT';
  artworkUrl?: string;
  defaultCaption?: string;
}

interface FlashcardFrontPageProps {
  lang: SupportedLang;
  devotionalLength: DevotionalLength;
  activeOsVoice?: SpeechSynthesisVoice | null;
  playbackRate: number;
  bookmarks: VerseBookmark[];
  isModalOpen: boolean;
  onOpenChapter: (bookSlug: string, chapter: number, verse?: number) => void;
}

const MASTERED_STORAGE_KEY = 'scripture_voice_mastered_cards_v1';

const KEY_VERSE_BY_CHAPTER: Record<string, number> = {
  genesis_1: 1,
  exodus_14: 14,
  exodus_20: 2,
  psalm_23: 1,
  psalm_91: 1,
  proverbs_3: 5,
  isaiah_40: 31,
  matthew_1: 23,
  matthew_5: 3,
  matthew_6: 33,
  matthew_11: 28,
  matthew_28: 19,
  mark_10: 45,
  luke_2: 11,
  luke_15: 20,
  john_1: 1,
  john_3: 16,
  john_14: 6,
  john_15: 5,
  acts_1: 8,
  romans_5: 8,
  romans_8: 28,
  romans_12: 1,
  '1corinthians_13': 4,
  '2corinthians_5': 17,
  galatians_2: 20,
  galatians_5: 22,
  ephesians_2: 8,
  philippians_4: 13,
  colossians_3: 23,
  '1thessalonians_5': 16,
  '2timothy_3': 16,
  hebrews_11: 1,
  hebrews_12: 1,
  james_1: 5,
  '1peter_5': 7,
  '1john_4': 8,
  revelation_1: 8,
  revelation_21: 4,
};

function readMasteredKeys(): string[] {
  try {
    const raw = localStorage.getItem(MASTERED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function getNtSection(bookId: number): Exclude<NtSectionFilter, 'ALL'> {
  if (bookId <= 43) return 'GOSPELS';
  if (bookId === 44) return 'ACTS';
  if (bookId <= 57) return 'PAUL';
  if (bookId <= 65) return 'GENERAL';
  return 'REVELATION';
}

function stripEditorialPrefix(caption: string): string {
  return caption
    .replace(/^Classical Study\s*[—–-]\s*/i, '')
    .replace(/^古典油[畫画]研[經经][圖图]版\s*[—–-]\s*/u, '')
    .replace(/\s*\([^()]+\)\s*$/u, '')
    .replace(/\s*（[^（）]+）\s*$/u, '')
    .trim();
}

function conciseProse(text: string, maxChars: number): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxChars) return cleaned;
  const sentences = cleaned.split(/(?<=[.!?。！？])\s*/).filter(Boolean);
  let acc = '';
  for (const s of sentences) {
    if ((acc + (acc ? ' ' : '') + s).length > maxChars && acc.length > 60) break;
    acc = acc ? `${acc} ${s}` : s;
  }
  if (acc && acc.length <= maxChars) return acc;
  return `${cleaned.slice(0, maxChars - 1).trimEnd()}…`;
}

export function FlashcardFrontPage({
  lang,
  devotionalLength,
  activeOsVoice,
  playbackRate,
  bookmarks,
  isModalOpen,
  onOpenChapter,
}: FlashcardFrontPageProps) {
  const ui = getUiStrings(lang);

  const [scope, setScope] = useState<DeckScope>('NT');
  const [ntSection, setNtSection] = useState<NtSectionFilter>('ALL');
  const [selectedBookSlug, setSelectedBookSlug] = useState<string>('ALL');
  const [studyMode, setStudyMode] = useState<CardStudyMode>('study');
  const [isShuffled, setIsShuffled] = useState<boolean>(false);
  const [shuffleSeed, setShuffleSeed] = useState<number>(1);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [showBilingualOnCard, setShowBilingualOnCard] = useState<boolean>(false);

  const [masteredKeys, setMasteredKeys] = useState<string[]>(() => readMasteredKeys());
  const [activeBundle, setActiveBundle] = useState<LoadedChapterBundle | null>(null);
  const [secondaryBundle, setSecondaryBundle] = useState<LoadedChapterBundle | null>(null);
  const [isCardLoading, setIsCardLoading] = useState<boolean>(true);
  const [failedArtKeys, setFailedArtKeys] = useState<Record<string, boolean>>({});
  const [isSpeakingCard, setIsSpeakingCard] = useState<boolean>(false);

  const stageTopRef = useRef<HTMLDivElement | null>(null);
  const prefetchedUrlsRef = useRef<Set<string>>(new Set());

  const masteredSet = useMemo(() => new Set(masteredKeys), [masteredKeys]);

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
      // BOOKMARKED
      for (let ch = 1; ch <= b.chapters; ch++) {
        if (bookmarkedChapterKeys.has(`${b.slug}_${ch}`)) return true;
      }
      return false;
    });
  }, [scope, ntSection, illustratedOtBookSlugs, bookmarkedChapterKeys]);

  const orderedDeck = useMemo<FlashcardItem[]>(() => {
    const cards: FlashcardItem[] = [];
    for (const book of booksInScope) {
      if (selectedBookSlug !== 'ALL' && book.slug !== selectedBookSlug) continue;
      for (let ch = 1; ch <= book.chapters; ch++) {
        const key = `${book.slug}_${ch}`;
        const art = getChapterArtwork(book.slug, ch);

        if (scope === 'BOOKMARKED') {
          if (!bookmarkedChapterKeys.has(key)) continue;
        } else if (scope === 'OT' || scope === 'ALL') {
          if (!art) continue;
        }

        cards.push({
          key,
          bookId: book.id,
          bookSlug: book.slug,
          chapter: ch,
          chaptersInBook: book.chapters,
          testament: book.testament,
          artworkUrl: art?.url,
          defaultCaption: art?.caption,
        });
      }
    }
    return cards;
  }, [booksInScope, selectedBookSlug, scope, bookmarkedChapterKeys]);

  const deck = useMemo<FlashcardItem[]>(() => {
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

  const safeIndex = deck.length > 0 ? Math.min(currentIndex, deck.length - 1) : 0;
  const activeCard = deck[safeIndex] ?? null;

  useEffect(() => {
    if (currentIndex >= deck.length && deck.length > 0) {
      setCurrentIndex(0);
    }
  }, [deck.length, currentIndex]);

  const stopCardSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeakingCard(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCardSpeech();
    };
  }, [stopCardSpeech]);

  useEffect(() => {
    if (!activeCard) {
      setActiveBundle(null);
      setSecondaryBundle(null);
      setIsCardLoading(false);
      return;
    }

    let cancelled = false;
    setIsCardLoading(true);
    stopCardSpeech();

    loadChapterBundle(activeCard.bookSlug, activeCard.chapter, lang)
      .then((loaded) => {
        if (cancelled) return;
        setActiveBundle(loaded);
        setIsCardLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setIsCardLoading(false);
      });

    // Silently prefetch next 2 cards in deck (data + artwork)
    for (const offset of [1, 2]) {
      const nextCard = deck[(safeIndex + offset) % deck.length];
      if (!nextCard || nextCard.key === activeCard.key) continue;
      void loadChapterBundle(nextCard.bookSlug, nextCard.chapter, lang).catch(() => {});
      if (nextCard.artworkUrl && !prefetchedUrlsRef.current.has(nextCard.artworkUrl)) {
        prefetchedUrlsRef.current.add(nextCard.artworkUrl);
        const img = new window.Image();
        img.decoding = 'async';
        img.src = nextCard.artworkUrl;
      }
    }

    return () => {
      cancelled = true;
    };
  }, [activeCard, lang, deck, safeIndex, stopCardSpeech]);

  const companionLang: SupportedLang = lang === 'en' ? 'zh-CN' : 'en';

  useEffect(() => {
    if (!showBilingualOnCard || !activeCard) {
      setSecondaryBundle(null);
      return;
    }
    let cancelled = false;
    loadChapterBundle(activeCard.bookSlug, activeCard.chapter, companionLang)
      .then((loaded) => {
        if (!cancelled) setSecondaryBundle(loaded);
      })
      .catch(() => {
        if (!cancelled) setSecondaryBundle(null);
      });
    return () => {
      cancelled = true;
    };
  }, [showBilingualOnCard, activeCard, companionLang]);

  const persistMastered = useCallback((next: string[]) => {
    setMasteredKeys(next);
    try {
      localStorage.setItem(MASTERED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const stepCard = useCallback(
    (delta: number) => {
      if (deck.length === 0) return;
      stopCardSpeech();
      setIsFlipped(false);
      setCurrentIndex((prev) => (prev + delta + deck.length) % deck.length);
    },
    [deck.length, stopCardSpeech]
  );

  const handleMarkMastered = useCallback(
    (cardKey: string, mastered: boolean, advance: boolean) => {
      const next = mastered
        ? masteredKeys.includes(cardKey)
          ? masteredKeys
          : [...masteredKeys, cardKey]
        : masteredKeys.filter((k) => k !== cardKey);
      persistMastered(next);
      if (advance && deck.length > 1) {
        stepCard(1);
      }
    },
    [masteredKeys, persistMastered, deck.length, stepCard]
  );

  const activeBookMeta = activeCard ? getBookBySlug(activeCard.bookSlug) : undefined;
  const activeBookName = activeBookMeta
    ? getBookName(activeBookMeta, lang)
    : activeCard?.bookSlug ?? '';
  const activeReference = activeCard ? `${activeBookName} ${activeCard.chapter}` : '';

  const keyVerseObj = useMemo(() => {
    if (!activeBundle || activeBundle.scripture.verses.length === 0 || !activeCard) return null;
    const preferredVerseNum = KEY_VERSE_BY_CHAPTER[activeCard.key];
    if (preferredVerseNum) {
      const match = activeBundle.scripture.verses.find((v) => v.verse === preferredVerseNum);
      if (match) return match;
    }
    return activeBundle.scripture.verses[0];
  }, [activeBundle, activeCard]);

  const companionKeyVerseText = useMemo(() => {
    if (!showBilingualOnCard || !secondaryBundle || !keyVerseObj) return null;
    return (
      secondaryBundle.scripture.verses.find((v) => v.verse === keyVerseObj.verse)?.text ?? null
    );
  }, [showBilingualOnCard, secondaryBundle, keyVerseObj]);

  const activeDevotional = useMemo(() => {
    if (!activeBundle) return null;
    return (
      activeBundle.devotional.variants[String(devotionalLength)] ??
      activeBundle.devotional.variants['5'] ??
      Object.values(activeBundle.devotional.variants)[0] ??
      null
    );
  }, [activeBundle, devotionalLength]);

  const handleToggleSpeakCard = useCallback(() => {
    if (isSpeakingCard) {
      stopCardSpeech();
      return;
    }
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined' ||
      !activeCard
    ) {
      return;
    }

    const parts: string[] = [];
    if (!isFlipped && studyMode === 'quiz') {
      if (keyVerseObj) {
        parts.push(keyVerseObj.text);
      }
    } else if (!isFlipped) {
      parts.push(
        lang.startsWith('zh')
          ? `${activeBookName}第${activeCard.chapter}章。`
          : `${activeBookName}, chapter ${activeCard.chapter}.`
      );
      if (keyVerseObj) {
        parts.push(keyVerseObj.text);
      }
    } else {
      parts.push(
        lang.startsWith('zh')
          ? `${activeBookName}第${activeCard.chapter}章。`
          : `${activeBookName}, chapter ${activeCard.chapter}.`
      );
      if (keyVerseObj) parts.push(keyVerseObj.text);
      if (activeDevotional) {
        parts.push(conciseProse(activeDevotional.practicalApplication, 240));
        parts.push(conciseProse(activeDevotional.reflectionPrayer, 180));
      }
    }

    const text = parts.filter(Boolean).join(' ');
    if (!text) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    if (activeOsVoice) {
      utterance.voice = activeOsVoice;
      utterance.lang = activeOsVoice.lang;
    } else {
      utterance.lang = lang === 'zh' ? 'zh-TW' : lang === 'zh-CN' ? 'zh-CN' : 'en-US';
    }
    utterance.rate = playbackRate;
    utterance.onend = () => setIsSpeakingCard(false);
    utterance.onerror = () => setIsSpeakingCard(false);

    setIsSpeakingCard(true);
    window.speechSynthesis.speak(utterance);
  }, [
    isSpeakingCard,
    stopCardSpeech,
    activeCard,
    isFlipped,
    studyMode,
    keyVerseObj,
    lang,
    activeBookName,
    activeDevotional,
    activeOsVoice,
    playbackRate,
  ]);

  useEffect(() => {
    if (isModalOpen) return;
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

      if (e.key === ' ') {
        if (tag === 'BUTTON' || tag === 'A') return;
        e.preventDefault();
        setIsFlipped((v) => !v);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepCard(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepCard(-1);
      } else if (e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        handleToggleSpeakCard();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen, stepCard, handleToggleSpeakCard]);

  const masteredInDeckCount = useMemo(
    () => deck.filter((card) => masteredSet.has(card.key)).length,
    [deck, masteredSet]
  );

  const deckHeading =
    scope === 'NT'
      ? ui.flashcards.headingNT
      : scope === 'OT'
      ? ui.flashcards.headingOT
      : scope === 'BOOKMARKED'
      ? ui.flashcards.headingBookmarked
      : ui.flashcards.headingAll;

  const upNextCards = useMemo(() => {
    if (deck.length <= 1) return [];
    const count = Math.min(6, deck.length - 1);
    const items: Array<{ card: FlashcardItem; deckIdx: number }> = [];
    for (let i = 1; i <= count; i++) {
      const idx = (safeIndex + i) % deck.length;
      items.push({ card: deck[idx], deckIdx: idx });
    }
    return items;
  }, [deck, safeIndex]);

  const activeCaptionRaw = activeCard
    ? ui.artworkCaptions[activeCard.key] ?? activeCard.defaultCaption ?? ''
    : '';
  const activeSceneSummary = stripEditorialPrefix(activeCaptionRaw);
  const isActiveMastered = activeCard ? masteredSet.has(activeCard.key) : false;

  const handleSelectScope = (nextScope: DeckScope) => {
    setScope(nextScope);
    setSelectedBookSlug('ALL');
    setNtSection('ALL');
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleSelectBookFromGrid = (bookSlug: string) => {
    setSelectedBookSlug(bookSlug);
    if (scope === 'NT') setNtSection('ALL');
    setCurrentIndex(0);
    setIsFlipped(false);
    stageTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div ref={stageTopRef} className="max-w-6xl mx-auto space-y-8">
      {/* Editorial Deck Header & Controls */}
      <section className="space-y-4 border-b border-bible-200/80 dark:border-[#362e29] pb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-bible-500 dark:text-[#9c897c]">
              {ui.flashcards.eyebrow}
              <span aria-hidden="true" className="mx-2">·</span>
              <span className="tabular-nums">
                {booksInScope.length} {ui.booksCountLabel}
              </span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span className="tabular-nums">
                {deck.length} {ui.flashcards.cardsUnit}
              </span>
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-bible-900 dark:text-[#f3ece6] text-balance">
              {deckHeading}
            </h1>
            <p className="text-sm text-bible-700 dark:text-[#c7b5a8] leading-relaxed">
              {ui.flashcards.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-4 shrink-0 text-xs text-bible-700 dark:text-[#c7b5a8] tabular-nums">
            <div className="text-right space-y-1">
              <div className="font-medium text-bible-900 dark:text-[#f3ece6]">
                {ui.flashcards.masteredFraction(masteredInDeckCount, deck.length)}
              </div>
              <div className="w-40 h-1 bg-bible-200 dark:bg-[#2d2723] rounded-full overflow-hidden ml-auto">
                <div
                  className="h-full bg-bible-800 dark:bg-[#c7b5a8] transition-all duration-200"
                  style={{
                    width: `${
                      deck.length > 0
                        ? Math.round((masteredInDeckCount / deck.length) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
            {masteredInDeckCount > 0 && (
              <button
                type="button"
                onClick={() => persistMastered([])}
                className="inline-flex items-center gap-1 h-9 px-3 text-xs font-medium text-bible-700 dark:text-[#c7b5a8] hover:text-bible-900 dark:hover:text-[#f3ece6] border border-bible-200 dark:border-[#362e29] rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.flashcards.resetMastery}</span>
              </button>
            )}
          </div>
        </div>

        {/* Deck Filters Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Testament / Deck Scope Segmented Control */}
            <div
              role="group"
              aria-label={ui.flashcards.eyebrow}
              className="inline-flex items-center gap-1 p-1 bg-[#F5F5F4] dark:bg-[#241f1c] rounded-lg border border-bible-200/70 dark:border-[#362e29]"
            >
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
                  onClick={() => handleSelectScope(tab.id)}
                  className={`h-8 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    scope === tab.id
                      ? 'bg-white dark:bg-[#161412] text-bible-900 dark:text-[#f3ece6] shadow-xs'
                      : 'text-bible-700 dark:text-[#c7b5a8] hover:text-bible-900 dark:hover:text-[#f3ece6]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* NT Section Select */}
            {scope === 'NT' && (
              <select
                aria-label={ui.flashcards.sectionAllNT}
                value={ntSection}
                onChange={(e) => {
                  setNtSection(e.target.value as NtSectionFilter);
                  setSelectedBookSlug('ALL');
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className="h-10 pl-3 pr-8 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] rounded-lg hover:border-bible-400 dark:hover:border-[#63544b] cursor-pointer"
              >
                <option value="ALL">{ui.flashcards.sectionAllNT}</option>
                <option value="GOSPELS">{ui.flashcards.sectionGospels}</option>
                <option value="ACTS">{ui.flashcards.sectionActs}</option>
                <option value="PAUL">{ui.flashcards.sectionPaul}</option>
                <option value="GENERAL">{ui.flashcards.sectionGeneral}</option>
                <option value="REVELATION">{ui.flashcards.sectionRevelation}</option>
              </select>
            )}

            {/* Specific Book Filter */}
            <select
              aria-label={ui.galleryAllBooks}
              value={selectedBookSlug}
              onChange={(e) => {
                setSelectedBookSlug(e.target.value);
                setCurrentIndex(0);
                setIsFlipped(false);
              }}
              className="h-10 pl-3 pr-8 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] rounded-lg hover:border-bible-400 dark:hover:border-[#63544b] cursor-pointer"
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
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Study vs Recall Quiz Toggle */}
            <div className="inline-flex items-center gap-1 p-1 bg-[#F5F5F4] dark:bg-[#241f1c] rounded-lg border border-bible-200/70 dark:border-[#362e29]">
              {(
                [
                  { id: 'study', label: ui.flashcards.studyMode },
                  { id: 'quiz', label: ui.flashcards.quizMode },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    setStudyMode(mode.id);
                    setIsFlipped(false);
                  }}
                  className={`h-8 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    studyMode === mode.id
                      ? 'bg-white dark:bg-[#161412] text-bible-900 dark:text-[#f3ece6] shadow-xs'
                      : 'text-bible-700 dark:text-[#c7b5a8] hover:text-bible-900 dark:hover:text-[#f3ece6]'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                if (isShuffled) {
                  setIsShuffled(false);
                } else {
                  setIsShuffled(true);
                  setShuffleSeed((s) => s + 1);
                }
                setCurrentIndex(0);
                setIsFlipped(false);
              }}
              aria-pressed={isShuffled}
              className={`inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                isShuffled
                  ? 'bg-bible-800 border-bible-800 dark:bg-[#7c5c4c] dark:border-[#7c5c4c] text-white'
                  : 'bg-white dark:bg-[#1c1917] border-bible-200 dark:border-[#362e29] text-bible-800 dark:text-[#e3d7cd] hover:border-bible-400 dark:hover:border-[#63544b]'
              }`}
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>{ui.flashcards.shuffleLabel}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Focal Stage: 2-Column 1440px Balanced Grid */}
      {!activeCard ? (
        <section className="bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] rounded-xl p-12 text-center space-y-4">
          <BookOpen className="w-8 h-8 mx-auto text-bible-500 dark:text-[#9c897c]" />
          <div className="space-y-1.5">
            <h2 className="font-display text-lg font-semibold text-bible-900 dark:text-[#f3ece6]">
              {ui.flashcards.emptyDeckTitle}
            </h2>
            <p className="text-sm text-bible-600 dark:text-[#b8a597] max-w-md mx-auto">
              {ui.flashcards.emptyDeckHint}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleSelectScope('NT')}
            className="inline-flex items-center gap-2 h-10 px-5 text-xs font-medium bg-bible-800 hover:bg-bible-900 dark:bg-[#7c5c4c] dark:hover:bg-[#8e6a59] text-white rounded-lg transition-colors"
          >
            {ui.flashcards.resetFiltersButton}
          </button>
        </section>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Primary Stage: Interactive 3D Flash Card (8 cols) */}
          <div className="lg:col-span-8 flex flex-col justify-between gap-4">
            <div className="flashcard-scene flex-1">
              <div className={`flashcard-inner h-full ${isFlipped ? 'is-flipped' : ''}`}>
                {/* FRONT FACE */}
                <article className="flashcard-face bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] rounded-xl overflow-hidden flex flex-col">
                  {/* Clickable Visual Plate */}
                  <div
                    onClick={() => setIsFlipped(true)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setIsFlipped(true);
                    }}
                    aria-label={`${activeReference} — ${ui.flashcards.flipCard}`}
                    className="group relative aspect-[16/9] w-full overflow-hidden bg-[#F2EDE8] dark:bg-[#141210] cursor-pointer focus-visible:outline-2 focus-visible:outline-bible-700"
                  >
                    {activeCard.artworkUrl && !failedArtKeys[activeCard.key] ? (
                      <img
                        src={activeCard.artworkUrl}
                        alt={
                          studyMode === 'quiz'
                            ? activeSceneSummary || ui.offlinePlateLabel
                            : `${activeReference} — ${activeSceneSummary}`
                        }
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedArtKeys((prev) => ({ ...prev, [activeCard.key]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-center bg-gradient-to-br from-[#F7F3EE] to-[#EAE1D8] dark:from-[#1f1b18] dark:to-[#151210]">
                        <BookOpen className="w-8 h-8 text-bible-500 dark:text-[#9c897c]" />
                        <span className="font-display text-lg font-semibold text-bible-900 dark:text-[#f3ece6]">
                          {studyMode === 'quiz' ? ui.flashcards.quizPromptTitle : activeReference}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-4">
                      {/* Quiet 1-line unboxed metadata */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-bible-500 dark:text-[#9c897c] tabular-nums">
                        <div className="flex flex-wrap items-center gap-2">
                          <span>
                            {activeCard.testament === 'NT' ? ui.unseeded.ntLabel : ui.unseeded.otLabel}
                          </span>
                          {studyMode !== 'quiz' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>
                                {ui.flashcards.cardOfTotal(safeIndex + 1, deck.length)}
                              </span>
                            </>
                          )}
                          {activeBundle && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>
                                {activeBundle.scripture.verses.length} {ui.versesUnit}
                              </span>
                            </>
                          )}
                        </div>
                        {isActiveMastered && (
                          <span className="inline-flex items-center gap-1 font-medium text-bible-800 dark:text-[#e3d7cd]">
                            <Check className="w-3.5 h-3.5" />
                            <span>{ui.flashcards.masteredLabel}</span>
                          </span>
                        )}
                      </div>

                      {/* Title or Quiz Prompt */}
                      {studyMode === 'quiz' ? (
                        <div className="space-y-1">
                          <h2 className="font-display text-2xl sm:text-[28px] font-semibold text-bible-900 dark:text-[#f3ece6] text-balance">
                            {ui.flashcards.quizPromptTitle}
                          </h2>
                          <p className="text-xs text-bible-600 dark:text-[#b8a597]">
                            {ui.flashcards.quizPromptHint}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <h2 className="font-display text-2xl sm:text-[28px] font-semibold text-bible-900 dark:text-[#f3ece6] text-balance">
                            {activeReference}
                          </h2>
                          {activeSceneSummary && (
                            <p className="text-sm font-serif italic text-bible-700 dark:text-[#c7b5a8]">
                              {activeSceneSummary}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Key Verse Excerpt */}
                      <div className="border-y border-bible-200/80 dark:border-[#362e29] py-4 space-y-1.5">
                        <p className="text-[11px] font-medium tracking-wider uppercase text-bible-500 dark:text-[#9c897c]">
                          {ui.flashcards.keyVerseLabel}
                          {studyMode !== 'quiz' && keyVerseObj ? ` · v.${keyVerseObj.verse}` : ''}
                        </p>
                        {isCardLoading && !keyVerseObj ? (
                          <p className="text-sm text-bible-500 dark:text-[#9c897c]">
                            {ui.flashcards.loadingCardText}
                          </p>
                        ) : keyVerseObj ? (
                          <blockquote className="font-serif text-[16px] sm:text-[17px] leading-[1.75] text-bible-900 dark:text-[#f3ece6]">
                            “{keyVerseObj.text}”
                          </blockquote>
                        ) : null}
                      </div>
                    </div>

                    {/* Front Footer Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsFlipped(true)}
                          className="inline-flex items-center gap-2 h-10 px-5 text-xs font-semibold bg-bible-800 hover:bg-bible-900 dark:bg-[#7c5c4c] dark:hover:bg-[#8e6a59] text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>{ui.flashcards.flipCard}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleToggleSpeakCard}
                          className="inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-medium text-bible-800 dark:text-[#e3d7cd] bg-[#FAFAF9] dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] hover:border-bible-400 dark:hover:border-[#63544b] rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          {isSpeakingCard ? (
                            <>
                              <Square className="w-3.5 h-3.5" />
                              <span>{ui.flashcards.stopAudio}</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>{ui.flashcards.listenCard}</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleMarkMastered(activeCard.key, !isActiveMastered, !isActiveMastered)
                          }
                          aria-pressed={isActiveMastered}
                          className={`inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                            isActiveMastered
                              ? 'bg-bible-100 dark:bg-[#2d2723] border-bible-400 dark:border-[#63544b] text-bible-900 dark:text-[#f3ece6]'
                              : 'bg-white dark:bg-[#1c1917] border-bible-200 dark:border-[#362e29] text-bible-800 dark:text-[#e3d7cd] hover:border-bible-400 dark:hover:border-[#63544b]'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>
                            {isActiveMastered ? ui.flashcards.masteredLabel : ui.flashcards.markMastered}
                          </span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenChapter(activeCard.bookSlug, activeCard.chapter)}
                        className="inline-flex items-center gap-1.5 h-10 px-3 text-xs font-medium text-bible-800 dark:text-[#e3d7cd] hover:text-bible-900 dark:hover:text-[#f3ece6] underline decoration-bible-400 dark:decoration-[#63544b] underline-offset-4 whitespace-nowrap shrink-0"
                      >
                        <span>{ui.flashcards.openChapter}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>

                {/* BACK FACE */}
                <article className="flashcard-face flashcard-face-back bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
                  <div className="space-y-5">
                    {/* Back Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-bible-200/80 dark:border-[#362e29] pb-4">
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs text-bible-500 dark:text-[#9c897c] tabular-nums">
                          {activeCard.testament === 'NT' ? ui.unseeded.ntLabel : ui.unseeded.otLabel}
                          <span aria-hidden="true" className="mx-2">·</span>
                          <span>{ui.flashcards.cardOfTotal(safeIndex + 1, deck.length)}</span>
                        </p>
                        <h2 className="font-display text-2xl font-semibold text-bible-900 dark:text-[#f3ece6]">
                          {activeReference}
                        </h2>
                        {activeSceneSummary && (
                          <p className="text-xs font-serif italic text-bible-700 dark:text-[#c7b5a8]">
                            {activeSceneSummary}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowBilingualOnCard((v) => !v)}
                          aria-pressed={showBilingualOnCard}
                          className={`inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                            showBilingualOnCard
                              ? 'bg-bible-800 border-bible-800 dark:bg-[#7c5c4c] dark:border-[#7c5c4c] text-white'
                              : 'bg-[#FAFAF9] dark:bg-[#241f1c] border-bible-200 dark:border-[#362e29] text-bible-800 dark:text-[#e3d7cd] hover:border-bible-400'
                          }`}
                        >
                          <Languages className="w-3.5 h-3.5" />
                          <span>{ui.flashcards.bilingualToggle}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsFlipped(false)}
                          className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-bible-800 dark:text-[#e3d7cd] bg-[#FAFAF9] dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] hover:border-bible-400 dark:hover:border-[#63544b] rounded-md transition-colors whitespace-nowrap"
                        >
                          <span>{ui.flashcards.showFront}</span>
                        </button>
                      </div>
                    </div>

                    {/* Key Verse & Optional Bilingual Line */}
                    {keyVerseObj && (
                      <div className="space-y-2">
                        <p className="text-[11px] font-medium tracking-wider uppercase text-bible-500 dark:text-[#9c897c]">
                          {activeReference}:{keyVerseObj.verse}
                        </p>
                        <blockquote className="font-serif text-[16px] leading-[1.75] text-bible-900 dark:text-[#f3ece6]">
                          “{keyVerseObj.text}”
                        </blockquote>
                        {showBilingualOnCard && companionKeyVerseText && (
                          <p className="text-sm font-serif text-bible-700 dark:text-[#c7b5a8] leading-relaxed pt-1">
                            “{companionKeyVerseText}”
                          </p>
                        )}
                      </div>
                    )}

                    {/* Devotional Synthesis */}
                    {activeDevotional ? (
                      <div className="space-y-4 border-t border-bible-200/80 dark:border-[#362e29] pt-4">
                        <div className="space-y-1">
                          <h3 className="text-xs font-semibold tracking-wider uppercase text-bible-500 dark:text-[#9c897c]">
                            {ui.flashcards.takeawayLabel}
                          </h3>
                          <p className="text-sm text-bible-900 dark:text-[#f3ece6] leading-relaxed">
                            {conciseProse(activeDevotional.practicalApplication, 280)}
                          </p>
                        </div>

                        <div className="space-y-1">
                          <h3 className="text-xs font-semibold tracking-wider uppercase text-bible-500 dark:text-[#9c897c]">
                            {ui.flashcards.contextLabel}
                          </h3>
                          <p className="text-sm text-bible-700 dark:text-[#c7b5a8] leading-relaxed">
                            {conciseProse(activeDevotional.historicalBackground, 240)}
                          </p>
                        </div>

                        <div className="border-t border-bible-200/60 dark:border-[#2e2723] pt-3 space-y-1">
                          <h3 className="text-xs font-semibold tracking-wider uppercase text-bible-500 dark:text-[#9c897c]">
                            {ui.flashcards.prayerLabel}
                          </h3>
                          <p className="text-sm font-serif italic text-bible-800 dark:text-[#e3d7cd] leading-relaxed">
                            {conciseProse(activeDevotional.reflectionPrayer, 200)}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-bible-500 dark:text-[#9c897c]">
                        {ui.flashcards.loadingCardText}
                      </p>
                    )}
                  </div>

                  {/* Back Footer Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-bible-200/80 dark:border-[#362e29] pt-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleMarkMastered(activeCard.key, false, true)}
                        className="inline-flex items-center gap-1.5 h-10 px-4 text-xs font-medium text-bible-800 dark:text-[#e3d7cd] bg-[#FAFAF9] dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] hover:border-bible-400 dark:hover:border-[#63544b] rounded-lg transition-colors whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{ui.flashcards.reviewAgain}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleMarkMastered(activeCard.key, true, true)}
                        className="inline-flex items-center gap-1.5 h-10 px-4 text-xs font-semibold bg-bible-800 hover:bg-bible-900 dark:bg-[#7c5c4c] dark:hover:bg-[#8e6a59] text-white rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{ui.flashcards.markMastered}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={handleToggleSpeakCard}
                        className="inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-medium text-bible-800 dark:text-[#e3d7cd] bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] hover:border-bible-400 rounded-lg transition-colors whitespace-nowrap"
                      >
                        {isSpeakingCard ? (
                          <>
                            <Square className="w-3.5 h-3.5" />
                            <span>{ui.flashcards.stopAudio}</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>{ui.flashcards.listenCard}</span>
                          </>
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onOpenChapter(activeCard.bookSlug, activeCard.chapter, keyVerseObj?.verse)
                      }
                      className="inline-flex items-center gap-1.5 h-10 px-3 text-xs font-medium text-bible-800 dark:text-[#e3d7cd] hover:text-bible-900 dark:hover:text-[#f3ece6] underline decoration-bible-400 dark:decoration-[#63544b] underline-offset-4 whitespace-nowrap"
                    >
                      <span>{ui.flashcards.openChapter}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              </div>
            </div>

            {/* Deck Step Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => stepCard(-1)}
                  className="inline-flex items-center gap-1.5 h-10 px-4 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] hover:border-bible-400 dark:hover:border-[#63544b] rounded-lg transition-colors whitespace-nowrap"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{ui.prevButton}</span>
                </button>
                <span className="px-2 text-xs font-medium text-bible-700 dark:text-[#c7b5a8] tabular-nums whitespace-nowrap">
                  {safeIndex + 1} / {deck.length}
                </span>
                <button
                  type="button"
                  onClick={() => stepCard(1)}
                  className="inline-flex items-center gap-1.5 h-10 px-4 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] hover:border-bible-400 dark:hover:border-[#63544b] rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>{ui.nextButton}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <p className="hidden sm:block text-xs text-bible-500 dark:text-[#9c897c]">
                {ui.flashcards.keyboardHint}
              </p>
            </div>
          </div>

          {/* Right Rail: Up Next Queue & Reader Bridge (4 cols) */}
          <aside className="lg:col-span-4 bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] rounded-xl p-5 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-bible-200/80 dark:border-[#362e29] pb-3">
                <h2 className="font-display text-sm font-semibold tracking-wide text-bible-900 dark:text-[#f3ece6]">
                  {ui.flashcards.upNextHeading}
                </h2>
                <span className="text-xs text-bible-500 dark:text-[#9c897c] tabular-nums">
                  {deck.length} {ui.flashcards.cardsUnit}
                </span>
              </div>

              <div className="divide-y divide-bible-200/70 dark:divide-[#2e2723]">
                {upNextCards.map(({ card, deckIdx }) => {
                  const b = getBookBySlug(card.bookSlug);
                  const bName = b ? getBookName(b, lang) : card.bookSlug;
                  const ref = `${bName} ${card.chapter}`;
                  const caption = stripEditorialPrefix(
                    ui.artworkCaptions[card.key] ?? card.defaultCaption ?? ''
                  );
                  const isDone = masteredSet.has(card.key);

                  return (
                    <button
                      key={`${card.key}_${deckIdx}`}
                      type="button"
                      onClick={() => {
                        stopCardSpeech();
                        setIsFlipped(false);
                        setCurrentIndex(deckIdx);
                      }}
                      className="w-full py-3 first:pt-1 last:pb-1 flex items-center gap-3 text-left hover:opacity-80 transition-opacity focus-visible:outline-2 focus-visible:outline-bible-700 rounded"
                    >
                      <div className="w-20 aspect-[16/9] rounded overflow-hidden bg-[#F2EDE8] dark:bg-[#141210] shrink-0">
                        {card.artworkUrl && !failedArtKeys[card.key] ? (
                          <img
                            src={card.artworkUrl}
                            alt={ref}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedArtKeys((prev) => ({ ...prev, [card.key]: true }))
                            }
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <BookOpen className="w-3.5 h-3.5 text-bible-400" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-xs font-semibold text-bible-900 dark:text-[#f3ece6] truncate tabular-nums">
                            {studyMode === 'quiz' ? `${ui.flashcards.cardsUnit} #${deckIdx + 1}` : ref}
                          </span>
                          {isDone && (
                            <Check className="w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8] shrink-0" />
                          )}
                        </div>
                        {caption && (
                          <p className="text-[11px] font-serif text-bible-600 dark:text-[#b8a597] line-clamp-1">
                            {caption}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-bible-200/80 dark:border-[#362e29] pt-4 space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  onOpenChapter(activeCard.bookSlug, activeCard.chapter, keyVerseObj?.verse)
                }
                className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-[#FAFAF9] dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] hover:border-bible-400 dark:hover:border-[#63544b] rounded-lg transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8]" />
                <span>{ui.flashcards.openChapter}</span>
              </button>
            </div>
          </aside>
        </section>
      )}

      {/* Below the Fold: Browse Books in Active Deck */}
      <section className="space-y-4 pt-2 border-t border-bible-200/80 dark:border-[#362e29]">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-bible-900 dark:text-[#f3ece6]">
            {ui.flashcards.deckBooksHeading}
          </h2>
          <p className="text-xs text-bible-600 dark:text-[#b8a597]">
            {ui.flashcards.deckBooksSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {booksInScope.map((book) => {
            const bookName = getBookName(book, lang);
            const isSelectedBook = selectedBookSlug === book.slug;
            let masteredInBook = 0;
            for (let ch = 1; ch <= book.chapters; ch++) {
              if (masteredSet.has(`${book.slug}_${ch}`)) masteredInBook++;
            }
            const pct = book.chapters > 0 ? Math.round((masteredInBook / book.chapters) * 100) : 0;

            return (
              <button
                key={book.slug}
                type="button"
                onClick={() => handleSelectBookFromGrid(book.slug)}
                className={`text-left px-4 py-3.5 rounded-lg border transition-colors flex flex-col justify-between gap-2.5 ${
                  isSelectedBook
                    ? 'bg-bible-50 dark:bg-[#241f1c] border-bible-700 dark:border-[#8e6a59]'
                    : 'bg-white dark:bg-[#1c1917] border-bible-200 dark:border-[#362e29] hover:border-bible-400 dark:hover:border-[#63544b]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-bible-900 dark:text-[#f3ece6] truncate">
                    <span className="text-xs font-sans font-normal text-bible-400 dark:text-[#7c6b60] mr-1.5 tabular-nums">
                      {book.id}.
                    </span>
                    {bookName}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs text-bible-600 dark:text-[#b8a597] tabular-nums">
                    {ui.flashcards.bookChaptersSummary(book.chapters, masteredInBook)}
                  </p>
                  <div className="w-full h-0.5 bg-bible-100 dark:bg-[#2a2420] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-bible-800 dark:bg-[#c7b5a8]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
