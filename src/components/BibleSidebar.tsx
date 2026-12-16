import { AlertCircle, Bookmark, Check, ChevronDown, ChevronRight, HardDriveDownload, Image as ImageIcon, Loader2, RotateCcw, Search, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BIBLE_BOOKS,
  FEATURED_CHAPTER_KEYS,
  getBookBySlug,
  getBookName,
} from '../data/bibleBooks';
import { getUiStrings } from '../data/uiStrings';
import {
  bibleDataService,
  getAvailableChapterKeysFromManifest,
} from '../services/offlineDataService';
import { BibleChapter, BibleManifest, SupportedLang, Testament } from '../types/scripture';

interface BibleSidebarProps {
  lang: SupportedLang;
  mode?: 'flashcards' | 'reader' | 'book';
  activeBookSlug: string;
  activeChapter: number;
  onSelectChapter: (bookSlug: string, chapter: number) => void;
  isDesktopOpen: boolean;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenGallery?: () => void;
  savedChapterKeys?: Set<string>;
  onCacheAllBooks?: (includeArtwork: boolean) => Promise<void>;
  isCachingAllBooks?: boolean;
  cacheAllProgress?: { completed: number; total: number } | null;
  allBooksCacheStatus?: { cached: boolean; includeArtwork: boolean };
}

export function BibleSidebar({
  lang,
  mode = 'reader',
  activeBookSlug,
  activeChapter,
  onSelectChapter,
  isDesktopOpen,
  isMobileOpen,
  onCloseMobile,
  onOpenGallery,
  savedChapterKeys,
  onCacheAllBooks,
  isCachingAllBooks = false,
  cacheAllProgress = null,
  allBooksCacheStatus,
}: BibleSidebarProps) {
  const [filterText, setFilterText] = useState('');
  const [testamentFilter, setTestamentFilter] = useState<Testament>('NT');
  const [savedOnly, setSavedOnly] = useState<boolean>(false);
  const [expandedBook, setExpandedBook] = useState<string>(activeBookSlug);
  const [manifest, setManifest] = useState<BibleManifest | null>(null);
  const [loadedBooksMap, setLoadedBooksMap] = useState<Record<string, BibleChapter[]>>({});
  const [loadingBookSlug, setLoadingBookSlug] = useState<string | null>(null);
  const [bookErrorSlug, setBookErrorSlug] = useState<string | null>(null);
  const [freeStorageLabel, setFreeStorageLabel] = useState<string | null>(null);

  const initialBookRef = useRef(activeBookSlug);
  const latestBookRequestRef = useRef(0);
  const ui = getUiStrings(lang);

  useEffect(() => {
    let cancelled = false;
    if (typeof navigator === 'undefined' || !navigator.storage?.estimate) return;
    void navigator.storage
      .estimate()
      .then(({ quota, usage }) => {
        if (cancelled || typeof quota !== 'number') return;
        const remaining = Math.max(0, quota - (usage ?? 0));
        if (remaining <= 0) return;
        const formatted =
          remaining >= 1024 ** 3
            ? `${(remaining / 1024 ** 3).toFixed(1)} GB`
            : `${Math.round(remaining / 1024 ** 2)} MB`;
        setFreeStorageLabel(formatted);
      })
      .catch(() => {
        // Storage estimation not supported in this browser context
      });
    return () => {
      cancelled = true;
    };
  }, [allBooksCacheStatus?.cached, allBooksCacheStatus?.includeArtwork]);

  // Startup: fetch ONLY lightweight books-manifest.json
  useEffect(() => {
    let cancelled = false;
    void bibleDataService
      .loadManifest()
      .then((loadedManifest) => {
        if (!cancelled) setManifest(loadedManifest);
      })
      .catch(() => {
        // Sidebar still functions via static BIBLE_BOOKS catalog
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const ensureBookLoaded = useCallback((bookSlug: string) => {
    const cached = bibleDataService.getCachedBook(bookSlug);
    if (cached) {
      setLoadedBooksMap((prev) => (prev[bookSlug] ? prev : { ...prev, [bookSlug]: cached }));
      setBookErrorSlug((prev) => (prev === bookSlug ? null : prev));
      setLoadingBookSlug((prev) => (prev === bookSlug ? null : prev));
      return;
    }

    const requestId = ++latestBookRequestRef.current;
    setLoadingBookSlug(bookSlug);
    setBookErrorSlug((prev) => (prev === bookSlug ? null : prev));

    void bibleDataService
      .loadBook(bookSlug)
      .then((chapters) => {
        if (latestBookRequestRef.current !== requestId) return;
        setLoadedBooksMap((prev) => ({ ...prev, [bookSlug]: chapters }));
        setLoadingBookSlug(null);
      })
      .catch(() => {
        if (latestBookRequestRef.current !== requestId) return;
        setLoadingBookSlug(null);
        setBookErrorSlug(bookSlug);
      });
  }, []);

  // Ensure initial active book chapters are loaded on mount
  useEffect(() => {
    ensureBookLoaded(initialBookRef.current);
  }, [ensureBookLoaded]);

  // Sync testament tab, expansion, and lazy-load when navigating to a different book after startup
  useEffect(() => {
    if (activeBookSlug !== initialBookRef.current) {
      initialBookRef.current = activeBookSlug;
      const activeBook = getBookBySlug(activeBookSlug);
      if (activeBook) {
        setTestamentFilter(activeBook.testament);
      }
      setExpandedBook(activeBookSlug);
      ensureBookLoaded(activeBookSlug);
    }
  }, [activeBookSlug, ensureBookLoaded]);

  const handleToggleBook = (bookSlug: string) => {
    if (expandedBook === bookSlug) {
      setExpandedBook('');
      return;
    }
    setExpandedBook(bookSlug);
    ensureBookLoaded(bookSlug);
  };

  const availableKeys = useMemo(() => {
    const merged = new Set(FEATURED_CHAPTER_KEYS);
    const manifestKeys = getAvailableChapterKeysFromManifest(manifest, lang);
    for (const key of manifestKeys) {
      merged.add(key);
    }
    for (const chapters of Object.values(loadedBooksMap)) {
      for (const entry of chapters) {
        if (!entry.availableLangs || entry.availableLangs.includes(lang)) {
          merged.add(entry.id);
        }
      }
    }
    return merged;
  }, [manifest, loadedBooksMap, lang]);

  const savedCountByBook = useMemo(() => {
    const counts: Record<string, number> = {};
    if (!savedChapterKeys) return counts;
    for (const key of savedChapterKeys) {
      const idx = key.lastIndexOf('_');
      if (idx <= 0) continue;
      const slug = key.slice(0, idx);
      counts[slug] = (counts[slug] ?? 0) + 1;
    }
    return counts;
  }, [savedChapterKeys]);

  const savedBooksTotal = savedChapterKeys?.size ?? 0;

  const filteredBooks = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return BIBLE_BOOKS.filter((b) => {
      if (savedOnly && !(savedCountByBook[b.slug] > 0)) {
        return false;
      }
      // Show all saved chapters across both testaments when Saved or text search is active
      if (!q && !savedOnly && b.testament !== testamentFilter) return false;
      if (!q) return true;
      const localized = getBookName(b, lang).toLowerCase();
      return (
        localized.includes(q) ||
        b.englishName.toLowerCase().includes(q) ||
        b.slug.includes(q) ||
        b.aliases.some((alias) => alias.toLowerCase().includes(q))
      );
    });
  }, [filterText, testamentFilter, savedOnly, savedCountByBook, lang]);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#1c1917] border-r border-bible-200 dark:border-[#362e29]">
      <div className="p-4 border-b border-bible-200 dark:border-[#362e29] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold tracking-wider text-bible-900 dark:text-[#f3ece6]">
            {ui.canonicalIndexTitle}
          </h2>
          <div className="flex items-center gap-2">
            {onOpenGallery && (
              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  onOpenGallery();
                }}
                className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-medium text-bible-800 dark:text-[#e3d7cd] bg-bible-50 dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] hover:bg-bible-100 dark:hover:bg-[#2f2824] rounded transition-colors whitespace-nowrap shrink-0"
              >
                <ImageIcon className="w-3 h-3 text-bible-700 dark:text-[#c7b5a8]" />
                <span>{ui.galleryButton}</span>
              </button>
            )}
            <span className="text-xs text-bible-500 dark:text-[#9c897c] tabular-nums">{ui.booksCountLabel}</span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={ui.closeIndexAria}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md text-bible-700 dark:text-[#c7b5a8] hover:bg-bible-100 dark:hover:bg-[#2d2723]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === 'flashcards' && (
          <p className="text-[11px] font-medium text-bible-700 dark:text-[#c7b5a8] bg-bible-50 dark:bg-[#241f1c] border border-bible-200/80 dark:border-[#362e29] rounded-md px-2.5 py-1.5">
            {ui.flashcards.shortsIndexBanner}
          </p>
        )}

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-bible-500 dark:text-[#9c897c] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder={ui.filterBooksPlaceholder}
            aria-label={ui.filterBooksPlaceholder}
            className="w-full h-9 pl-8 pr-8 text-xs bg-[#FAFAF9] dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-md text-bible-900 dark:text-[#f3ece6] placeholder:text-bible-500 dark:placeholder:text-[#9c897c] focus-visible:outline-2 focus-visible:outline-bible-700"
          />
          {filterText && (
            <button
              type="button"
              onClick={() => setFilterText('')}
              aria-label={ui.clearFilterAria}
              className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-5 h-5 rounded text-bible-500 dark:text-[#9c897c] hover:text-bible-900 dark:hover:text-[#f3ece6] hover:bg-bible-100 dark:hover:bg-[#2d2723] transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex-1 grid grid-cols-2 gap-1 p-1 bg-[#F5F5F4] dark:bg-[#241f1c] rounded-md">
            {(['OT', 'NT'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setTestamentFilter(tab);
                  setSavedOnly(false);
                  if (filterText) setFilterText('');
                }}
                className={`h-7 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  !filterText.trim() && !savedOnly && testamentFilter === tab
                    ? 'bg-white dark:bg-[#161412] text-bible-900 dark:text-[#f3ece6] shadow-xs'
                    : 'text-bible-700 dark:text-[#c7b5a8] hover:text-bible-900 dark:hover:text-[#f3ece6]'
                }`}
              >
                {tab === 'OT' ? ui.filterOld : ui.filterNew}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-pressed={savedOnly}
            title={ui.savedFilterTooltip}
            onClick={() => setSavedOnly((v) => !v)}
            className={`inline-flex items-center gap-1 h-9 px-2.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
              savedOnly
                ? 'bg-bible-800 border-bible-800 dark:bg-[#7c5c4c] dark:border-[#7c5c4c] text-white'
                : 'bg-[#FAFAF9] dark:bg-[#241f1c] border-bible-200 dark:border-[#362e29] text-bible-700 dark:text-[#c7b5a8] hover:text-bible-900 dark:hover:text-[#f3ece6] hover:bg-bible-50 dark:hover:bg-[#2f2824]'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 shrink-0 ${savedOnly ? 'fill-current' : ''}`} />
            <span>{savedBooksTotal > 0 ? `${ui.filterSavedOnly} (${savedBooksTotal})` : ui.filterSavedOnly}</span>
          </button>
        </div>
      </div>

      <nav
        aria-label={ui.canonicalIndexTitle}
        className="flex-1 overflow-y-auto parchment-scrollbar p-2 space-y-0.5"
      >
        {filteredBooks.map((book) => {
          const isExpanded = expandedBook === book.slug;
          const isActiveBook = activeBookSlug === book.slug;
          const isBookLoading = loadingBookSlug === book.slug;
          const hasBookError = bookErrorSlug === book.slug;
          const displayName = getBookName(book, lang);

          return (
            <div key={book.slug} className="rounded-md">
              <button
                type="button"
                onClick={() => handleToggleBook(book.slug)}
                aria-expanded={isExpanded}
                className={`w-full flex items-center justify-between px-3 py-2 text-left rounded-md transition-colors text-xs ${
                  isActiveBook
                    ? 'bg-bible-100 dark:bg-[#2d2723] text-bible-900 dark:text-[#f3ece6] font-semibold'
                    : 'text-bible-800 dark:text-[#dfd3c9] hover:bg-bible-50 dark:hover:bg-[#241f1c] font-medium'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0 pr-2">
                  <span className="text-[11px] text-bible-400 dark:text-[#7c6b60] tabular-nums w-5 shrink-0 text-right">
                    {book.id}.
                  </span>
                  <span className="truncate">{displayName}</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0 text-bible-500 dark:text-[#9c897c] tabular-nums">
                  <span className="text-[11px]">{ui.chapterCountShort(book.chapters)}</span>
                  {isBookLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-bible-700 dark:text-[#c7b5a8]" />
                  ) : isExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                </span>
              </button>

              {isExpanded && (
                <div className="bg-[#FAFAF9] dark:bg-[#161412] border-t border-bible-100 dark:border-[#2a2420]">
                  {isBookLoading && (
                    <div className="px-3 py-1.5 text-[11px] text-bible-500 dark:text-[#9c897c] flex items-center gap-1.5">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>{ui.loadingBookLabel(displayName)}</span>
                    </div>
                  )}

                  {hasBookError && (
                    <div className="mx-2 mt-2 px-2.5 py-2 rounded border border-red-200 dark:border-red-800/60 bg-red-50 dark:bg-red-950/40 text-[11px] text-red-800 dark:text-red-200 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{ui.bookLoadError(displayName)}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => ensureBookLoaded(book.slug)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white dark:bg-[#241f1c] border border-red-200 dark:border-red-800/60 text-red-900 dark:text-red-200 font-medium hover:bg-red-100 dark:hover:bg-red-900/50 shrink-0"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{ui.retryButton}</span>
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-5 gap-1 px-2 py-2">
                    {Array.from({ length: book.chapters }, (_, i) => i + 1)
                      .filter((ch) => !savedOnly || Boolean(savedChapterKeys?.has(`${book.slug}_${ch}`)))
                      .map((ch) => {
                        const isCurrent = isActiveBook && activeChapter === ch;
                        const isFeatured = availableKeys.has(`${book.slug}_${ch}`);
                        return (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => {
                              onSelectChapter(book.slug, ch);
                              onCloseMobile();
                            }}
                            title={ui.featuredChapterTooltip(`${displayName} ${ch}`, isFeatured)}
                            className={`h-8 text-xs rounded tabular-nums transition-colors ${
                              isCurrent
                                ? 'bg-bible-800 dark:bg-[#7c5c4c] text-white font-semibold'
                                : isFeatured
                                ? 'bg-bible-100 dark:bg-[#2a2420] text-bible-900 dark:text-[#f3ece6] font-semibold hover:bg-bible-200 dark:hover:bg-[#38302b] underline decoration-bible-500 dark:decoration-[#9c897c] underline-offset-2'
                                : 'text-bible-700 dark:text-[#c7b5a8] hover:bg-bible-100 dark:hover:bg-[#2d2723]'
                            }`}
                          >
                            {ch}
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {filteredBooks.length === 0 && (
          <p className="text-xs text-bible-500 dark:text-[#9c897c] text-center py-8 px-4 leading-relaxed">
            {savedOnly && !filterText.trim()
              ? ui.noSavedChaptersHint
              : ui.noMatchingBooks(filterText)}
          </p>
        )}
      </nav>

      <div className="px-4 py-3 border-t border-bible-200 dark:border-[#362e29] bg-[#FAFAF9] dark:bg-[#161412] space-y-2.5">
        {onCacheAllBooks && (() => {
          const isTextCached = Boolean(allBooksCacheStatus?.cached);
          const isFullCached = Boolean(
            allBooksCacheStatus?.cached && allBooksCacheStatus.includeArtwork
          );
          return (
            <div className="space-y-1.5">
              {isCachingAllBooks && cacheAllProgress ? (
                <div className="space-y-1.5">
                  <div className="w-full inline-flex items-center justify-center gap-1.5 h-8 px-2.5 text-xs font-medium rounded-md border bg-bible-800 border-bible-800 dark:bg-[#7c5c4c] dark:border-[#7c5c4c] text-white">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span className="truncate tabular-nums">
                      {ui.downloadingAllProgress(
                        cacheAllProgress.completed,
                        cacheAllProgress.total
                      )}
                    </span>
                  </div>
                  {cacheAllProgress.total > 0 && (
                    <div className="w-full h-1.5 bg-bible-200 dark:bg-[#2d2723] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-bible-800 dark:bg-[#8e6a59] transition-all duration-150"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((cacheAllProgress.completed / cacheAllProgress.total) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => void onCacheAllBooks(true)}
                    className={`w-full inline-flex items-center justify-center gap-1.5 h-8 px-2.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      isFullCached
                        ? 'bg-white dark:bg-[#241f1c] border-bible-300 dark:border-[#493e37] text-bible-900 dark:text-[#f3ece6] hover:bg-bible-50 dark:hover:bg-[#2f2824]'
                        : 'bg-bible-800 border-bible-800 dark:bg-[#7c5c4c] dark:border-[#7c5c4c] text-white hover:bg-bible-900 dark:hover:bg-[#8e6a59]'
                    }`}
                  >
                    {isFullCached ? (
                      <Check className="w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8] shrink-0" />
                    ) : (
                      <HardDriveDownload className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="truncate">
                      {isFullCached ? ui.allBooksCachedLabel : ui.downloadFullArchiveButton}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void onCacheAllBooks(false)}
                    className="w-full inline-flex items-center justify-center gap-1.5 h-8 px-2.5 text-xs font-medium rounded-md border bg-white dark:bg-[#241f1c] border-bible-200 dark:border-[#362e29] text-bible-800 dark:text-[#e3d7cd] hover:bg-bible-50 dark:hover:bg-[#2f2824] transition-colors cursor-pointer"
                  >
                    {isTextCached ? (
                      <Check className="w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8] shrink-0" />
                    ) : (
                      <HardDriveDownload className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="truncate">
                      {isTextCached ? ui.allBooksTextCachedLabel : ui.downloadTextOnlyButton}
                    </span>
                  </button>
                </>
              )}

              {freeStorageLabel && (
                <p className="text-[11px] text-bible-500 dark:text-[#9c897c] tabular-nums">
                  {ui.storageAvailableLabel(freeStorageLabel)}
                </p>
              )}
            </div>
          );
        })()}

        <p className="text-[11px] text-bible-500 dark:text-[#9c897c] leading-snug">{ui.sidebarFooterHint}</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      {isDesktopOpen && (
        <aside className="no-print hidden lg:block w-72 shrink-0 sticky top-14 h-[calc(100vh-3.5rem)]">
          {sidebarContent}
        </aside>
      )}

      {/* Mobile Slide-out Drawer */}
      {isMobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-bible-900/40 dark:bg-black/65 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-80 max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
