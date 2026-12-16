import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Image as ImageIcon,
  Search,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BIBLE_BOOKS,
  CHAPTER_ARTWORK_MAP,
  FEATURED_CHAPTER_KEYS,
  getBookName,
} from '../data/bibleBooks';
import { getUiStrings } from '../data/uiStrings';
import { useAccessibleDialog } from '../hooks/useAccessibleDialog';
import { SupportedLang, Testament } from '../types/scripture';
import { useArtworkCaptions } from '../utils/artworkCaptions';

interface ArtworkGalleryModalProps {
  lang: SupportedLang;
  isOpen: boolean;
  activeBookSlug: string;
  activeChapter: number;
  bookmarkedKeys?: Set<string>;
  onSelectChapter: (bookSlug: string, chapter: number) => void;
  onOpenInBook?: (bookSlug: string, chapter: number) => void;
  onToggleBookmark?: (bookSlug: string, chapter: number) => void;
  onClose: () => void;
}

type GalleryFilter = 'ALL' | 'FEATURED' | 'BOOKMARKED' | Testament;

interface GalleryItem {
  key: string;
  bookSlug: string;
  bookId: number;
  testament: Testament;
  chapter: number;
  url: string;
  defaultCaption: string;
}

const TOTAL_CANONICAL_CHAPTERS = BIBLE_BOOKS.reduce((sum, b) => sum + b.chapters, 0);
const PAGE_SIZE = 48;

export function ArtworkGalleryModal({
  lang,
  isOpen,
  activeBookSlug,
  activeChapter,
  bookmarkedKeys,
  onSelectChapter,
  onOpenInBook,
  onToggleBookmark,
  onClose,
}: ArtworkGalleryModalProps) {
  const [galleryFilter, setGalleryFilter] = useState<GalleryFilter>('ALL');
  const [selectedBookSlug, setSelectedBookSlug] = useState<string>('ALL');
  const [query, setQuery] = useState<string>('');
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_SIZE);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const artworkCaptions = useArtworkCaptions(lang);

  const featuredKeysSet = useMemo(() => new Set<string>(FEATURED_CHAPTER_KEYS), []);

  const handleEscapeOrClose = useCallback(() => {
    if (lightboxIndex !== null) {
      setLightboxIndex(null);
      return;
    }
    onClose();
  }, [lightboxIndex, onClose]);

  useAccessibleDialog(isOpen, handleEscapeOrClose, dialogRef);

  useEffect(() => {
    setVisibleLimit(PAGE_SIZE);
    setLightboxIndex(null);
  }, [galleryFilter, selectedBookSlug, query]);

  useEffect(() => {
    if (!isOpen) {
      setLightboxIndex(null);
    }
  }, [isOpen]);

  const allItems = useMemo<GalleryItem[]>(() => {
    const items: GalleryItem[] = [];
    for (const book of BIBLE_BOOKS) {
      for (let ch = 1; ch <= book.chapters; ch++) {
        const key = `${book.slug}_${ch}`;
        const art = CHAPTER_ARTWORK_MAP[key];
        if (art) {
          items.push({
            key,
            bookSlug: book.slug,
            bookId: book.id,
            testament: book.testament,
            chapter: ch,
            url: art.url,
            defaultCaption: art.caption,
          });
        }
      }
    }
    return items;
  }, []);

  const bookBySlug = useMemo(
    () => new Map(BIBLE_BOOKS.map((b) => [b.slug, b])),
    []
  );

  const otCount = useMemo(
    () => allItems.filter((item) => item.testament === 'OT').length,
    [allItems]
  );
  const ntCount = allItems.length - otCount;
  const featuredCount = useMemo(
    () => allItems.filter((item) => featuredKeysSet.has(item.key)).length,
    [allItems, featuredKeysSet]
  );
  const bookmarkedCount = useMemo(
    () =>
      bookmarkedKeys
        ? allItems.filter((item) => bookmarkedKeys.has(item.key)).length
        : 0,
    [allItems, bookmarkedKeys]
  );

  const illustratedBooks = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of allItems) {
      if (galleryFilter === 'FEATURED' && !featuredKeysSet.has(item.key)) continue;
      if (galleryFilter === 'BOOKMARKED' && !bookmarkedKeys?.has(item.key)) continue;
      if (
        (galleryFilter === 'OT' || galleryFilter === 'NT') &&
        item.testament !== galleryFilter
      ) {
        continue;
      }
      counts[item.bookSlug] = (counts[item.bookSlug] ?? 0) + 1;
    }
    return BIBLE_BOOKS.filter((b) => counts[b.slug] > 0).map((b) => ({
      book: b,
      count: counts[b.slug],
    }));
  }, [allItems, galleryFilter, featuredKeysSet, bookmarkedKeys]);

  const ui = getUiStrings(lang);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allItems.filter((item) => {
      if (galleryFilter === 'FEATURED' && !featuredKeysSet.has(item.key)) return false;
      if (galleryFilter === 'BOOKMARKED' && !bookmarkedKeys?.has(item.key)) return false;
      if (
        (galleryFilter === 'OT' || galleryFilter === 'NT') &&
        item.testament !== galleryFilter
      ) {
        return false;
      }
      if (selectedBookSlug !== 'ALL' && item.bookSlug !== selectedBookSlug) return false;
      if (!q) return true;

      const book = bookBySlug.get(item.bookSlug);
      const bookName = book ? getBookName(book, lang) : item.bookSlug;
      const caption = artworkCaptions[item.key] ?? item.defaultCaption;
      const refText = `${bookName} ${item.chapter} ${book?.englishName ?? ''}`.toLowerCase();
      return refText.includes(q) || caption.toLowerCase().includes(q);
    });
  }, [
    allItems,
    galleryFilter,
    selectedBookSlug,
    query,
    lang,
    artworkCaptions,
    featuredKeysSet,
    bookmarkedKeys,
    bookBySlug,
  ]);

  // ArrowLeft / ArrowRight navigation while in Lightbox stage
  useEffect(() => {
    if (!isOpen || lightboxIndex === null || filteredItems.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setLightboxIndex((idx) =>
          idx === null ? null : (idx - 1 + filteredItems.length) % filteredItems.length
        );
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setLightboxIndex((idx) =>
          idx === null ? null : (idx + 1) % filteredItems.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, lightboxIndex, filteredItems.length]);

  if (!isOpen) return null;

  const activeLightboxItem =
    lightboxIndex !== null && lightboxIndex >= 0 && lightboxIndex < filteredItems.length
      ? filteredItems[lightboxIndex]
      : null;

  const visibleItems =
    selectedBookSlug !== 'ALL' || query.trim()
      ? filteredItems
      : filteredItems.slice(0, visibleLimit);
  const remainingCount = Math.max(0, filteredItems.length - visibleItems.length);

  const filterTabs: Array<{ id: GalleryFilter; label: string }> = [
    { id: 'ALL', label: `${ui.filterAll} (${allItems.length})` },
    { id: 'FEATURED', label: `${ui.galleryFilterFeatured} (${featuredCount})` },
    { id: 'OT', label: `${ui.filterOld} (${otCount})` },
    { id: 'NT', label: `${ui.filterNew} (${ntCount})` },
    { id: 'BOOKMARKED', label: `${ui.galleryFilterBookmarked} (${bookmarkedCount})` },
  ];

  const lightboxBook = activeLightboxItem
    ? bookBySlug.get(activeLightboxItem.bookSlug)
    : undefined;
  const lightboxBookName = activeLightboxItem
    ? lightboxBook
      ? getBookName(lightboxBook, lang)
      : activeLightboxItem.bookSlug
    : '';
  const lightboxRef = activeLightboxItem
    ? `${lightboxBookName} ${activeLightboxItem.chapter}`
    : '';
  const lightboxCaption = activeLightboxItem
    ? artworkCaptions[activeLightboxItem.key] ?? activeLightboxItem.defaultCaption
    : '';

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-bible-900/45 dark:bg-black/70 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="artwork-gallery-title"
        className="relative z-10 w-full max-w-5xl max-h-[90vh] bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] rounded-xl shadow-xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-bible-200 dark:border-[#362e29] bg-[#FAFAF9] dark:bg-[#161412] flex items-start justify-between gap-4">
          <div className="flex items-start gap-2.5 min-w-0">
            <ImageIcon className="w-5 h-5 text-bible-700 dark:text-[#c7b5a8] mt-0.5 shrink-0" />
            <div className="min-w-0">
              <h2
                id="artwork-gallery-title"
                className="font-display text-lg font-semibold text-bible-900 dark:text-[#f3ece6] text-balance"
              >
                {ui.galleryTitle}
              </h2>
              <p className="text-xs text-bible-600 dark:text-[#b8a597] mt-0.5 tabular-nums">
                {ui.gallerySubtitle(allItems.length, TOTAL_CANONICAL_CHAPTERS)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={ui.closeGalleryAria}
            className="inline-flex items-center justify-center w-9 h-9 rounded-md text-bible-700 dark:text-[#c7b5a8] hover:bg-bible-100 dark:hover:bg-[#2d2723] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {activeLightboxItem && lightboxIndex !== null ? (
          /* Museum Lightbox Stage */
          <div className="flex-1 overflow-y-auto parchment-scrollbar flex flex-col bg-[#14110f] text-[#f3ece6]">
            {/* Lightbox Action Bar */}
            <div className="px-4 sm:px-6 py-3 border-b border-white/10 bg-[#1a1613] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium text-[#e3d7cd] hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{ui.galleryBackToGrid}</span>
                </button>

                <span className="text-xs text-[#b8a597] tabular-nums whitespace-nowrap">
                  {lightboxIndex + 1} / {filteredItems.length}
                </span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {onToggleBookmark && (() => {
                  const isSaved = bookmarkedKeys?.has(activeLightboxItem.key) ?? false;
                  const label = isSaved ? ui.galleryBookmarkedButton : ui.galleryBookmarkButton;
                  return (
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBookmark(activeLightboxItem.bookSlug, activeLightboxItem.chapter)
                      }
                      aria-pressed={isSaved}
                      aria-label={label}
                      title={label}
                      className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isSaved
                          ? 'bg-[#7c5c4c]/30 border-[#b8927c] text-[#f3ece6]'
                          : 'bg-white/5 border-white/15 text-[#e3d7cd] hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                      <span className="hidden sm:inline">{label}</span>
                    </button>
                  );
                })()}

                <a
                  href={activeLightboxItem.url}
                  download={`${activeLightboxItem.bookSlug}_${activeLightboxItem.chapter}.jpg`}
                  aria-label={ui.galleryDownloadPlate}
                  title={ui.galleryDownloadPlate}
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium border border-white/15 bg-white/5 text-[#e3d7cd] hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{ui.galleryDownloadPlate}</span>
                </a>

                {onOpenInBook && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenInBook(activeLightboxItem.bookSlug, activeLightboxItem.chapter);
                      onClose();
                    }}
                    aria-label={ui.galleryOpenBookButton}
                    title={ui.galleryOpenBookButton}
                    className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium border border-white/15 bg-white/5 text-[#e3d7cd] hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{ui.galleryOpenBookButton}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onSelectChapter(activeLightboxItem.bookSlug, activeLightboxItem.chapter);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-semibold bg-bible-800 hover:bg-bible-700 dark:bg-[#7c5c4c] dark:hover:bg-[#8e6a59] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{ui.galleryOpenChapter}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Framed Artwork + Prev/Next Chevrons */}
            <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 gap-5">
              <div className="relative w-full max-w-4xl flex items-center justify-center">
                {filteredItems.length > 1 && (
                  <button
                    type="button"
                    aria-label={ui.galleryPrevAria}
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex - 1 + filteredItems.length) % filteredItems.length
                      )
                    }
                    className="absolute left-2 sm:-left-4 z-10 inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/70 hover:bg-black/90 text-white border border-white/20 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                )}

                <figure className="w-full overflow-hidden rounded-lg border border-white/15 bg-[#0d0b09] shadow-2xl">
                  <div className="aspect-[16/9] w-full bg-[#1a1613]">
                    <img
                      src={activeLightboxItem.url}
                      alt={`${lightboxRef} — ${lightboxCaption}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </figure>

                {filteredItems.length > 1 && (
                  <button
                    type="button"
                    aria-label={ui.galleryNextAria}
                    onClick={() =>
                      setLightboxIndex((lightboxIndex + 1) % filteredItems.length)
                    }
                    className="absolute right-2 sm:-right-4 z-10 inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/70 hover:bg-black/90 text-white border border-white/20 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                )}
              </div>

              {/* Museum Wall Label */}
              <div className="w-full max-w-4xl border-t border-white/10 pt-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base sm:text-lg font-semibold text-white tabular-nums">
                      {lightboxRef}
                    </h3>
                    <span aria-hidden="true" className="text-white/40">
                      ·
                    </span>
                    <span className="text-xs text-[#b8a597] tabular-nums">
                      {activeLightboxItem.testament === 'OT' ? ui.filterOld : ui.filterNew}
                    </span>
                    {featuredKeysSet.has(activeLightboxItem.key) && (
                      <>
                        <span aria-hidden="true" className="text-white/40">
                          ·
                        </span>
                        <span className="text-xs text-[#d6b372]">
                          {ui.galleryFilterFeatured}
                        </span>
                      </>
                    )}
                    {bookmarkedKeys?.has(activeLightboxItem.key) && (
                      <>
                        <span aria-hidden="true" className="text-white/40">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-[#e0b8a4]">
                          <Bookmark className="w-3 h-3 fill-current" />
                          <span>{ui.galleryFilterBookmarked}</span>
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-serif text-[#ded3c8] leading-relaxed">
                    {lightboxCaption}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Filter Bar */}
            <div className="px-6 py-3 border-b border-bible-200 dark:border-[#362e29] bg-white dark:bg-[#1c1917] flex flex-wrap items-center gap-3">
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F5F5F4] dark:bg-[#241f1c] rounded-md">
                {filterTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setGalleryFilter(tab.id);
                      setSelectedBookSlug('ALL');
                    }}
                    className={`h-7 px-2.5 text-xs font-medium rounded transition-colors whitespace-nowrap tabular-nums ${
                      galleryFilter === tab.id
                        ? 'bg-white dark:bg-[#161412] text-bible-900 dark:text-[#f3ece6] shadow-xs'
                        : 'text-bible-700 dark:text-[#c7b5a8] hover:text-bible-900 dark:hover:text-[#f3ece6]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <select
                aria-label={ui.galleryAllBooks}
                value={selectedBookSlug}
                onChange={(e) => setSelectedBookSlug(e.target.value)}
                className="h-9 pl-2.5 pr-7 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-[#FAFAF9] dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-md hover:border-bible-400 dark:hover:border-[#63544b] cursor-pointer"
              >
                <option value="ALL">{ui.galleryAllBooks}</option>
                {illustratedBooks.map(({ book, count }) => (
                  <option key={book.slug} value={book.slug}>
                    {getBookName(book, lang)} ({count})
                  </option>
                ))}
              </select>

              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-bible-500 dark:text-[#9c897c] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={ui.gallerySearchPlaceholder}
                  aria-label={ui.gallerySearchPlaceholder}
                  className="w-full h-9 pl-8 pr-8 text-xs bg-[#FAFAF9] dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-md text-bible-900 dark:text-[#f3ece6] placeholder:text-bible-500 dark:placeholder:text-[#9c897c] focus-visible:outline-2 focus-visible:outline-bible-700"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label={ui.clearSearchAria}
                    className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-5 h-5 rounded text-bible-500 dark:text-[#9c897c] hover:text-bible-900 dark:hover:text-[#f3ece6] hover:bg-bible-100 dark:hover:bg-[#2d2723]"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Grid */}
            <div className="flex-1 overflow-y-auto parchment-scrollbar p-6 bg-[#FAFAF9] dark:bg-[#141210]">
              {filteredItems.length === 0 ? (
                <div className="py-16 text-center text-sm text-bible-500 dark:text-[#9c897c]">
                  {ui.galleryEmpty}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {visibleItems.map((item, idx) => {
                      const book = bookBySlug.get(item.bookSlug);
                      const bookName = book ? getBookName(book, lang) : item.bookSlug;
                      const refLabel = `${bookName} ${item.chapter}`;
                      const caption = artworkCaptions[item.key] ?? item.defaultCaption;
                      const isCurrent =
                        activeBookSlug === item.bookSlug && activeChapter === item.chapter;
                      const isSaved = bookmarkedKeys?.has(item.key) ?? false;

                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setLightboxIndex(idx)}
                          className={`group text-left bg-white dark:bg-[#1c1917] rounded-lg border overflow-hidden transition-colors focus-visible:outline-2 focus-visible:outline-bible-700 cursor-pointer ${
                            isCurrent
                              ? 'border-bible-800 dark:border-[#8e6a59] ring-1 ring-bible-800 dark:ring-[#8e6a59]'
                              : 'border-bible-200 dark:border-[#362e29] hover:border-bible-400 dark:hover:border-[#63544b]'
                          }`}
                        >
                          <div className="aspect-[16/9] w-full overflow-hidden bg-[#F5F5F4] dark:bg-[#12100e]">
                            <img
                              src={item.url}
                              alt={`${refLabel} — ${caption}`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          </div>
                          <div className="p-3.5 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-bible-900 dark:text-[#f3ece6] tabular-nums">
                                <span>{refLabel}</span>
                                {isSaved && (
                                  <Bookmark
                                    aria-label={ui.galleryFilterBookmarked}
                                    className="w-3 h-3 fill-current text-bible-700 dark:text-[#c7b5a8]"
                                  />
                                )}
                              </span>
                              <span className="text-[11px] text-bible-500 dark:text-[#9c897c] tabular-nums">
                                {item.testament === 'OT' ? ui.filterOld : ui.filterNew}
                              </span>
                            </div>
                            <p className="text-xs font-serif text-bible-700 dark:text-[#c7b5a8] line-clamp-2 leading-relaxed">
                              {caption}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {remainingCount > 0 && (
                    <div className="mt-6 flex justify-center">
                      <button
                        type="button"
                        onClick={() => setVisibleLimit((n) => n + PAGE_SIZE)}
                        className="h-9 px-5 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] hover:bg-bible-50 dark:hover:bg-[#2f2824] rounded-md transition-colors tabular-nums"
                      >
                        {ui.filterAll} · +{Math.min(PAGE_SIZE, remainingCount)} ({remainingCount})
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

