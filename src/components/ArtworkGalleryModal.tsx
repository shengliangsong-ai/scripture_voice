import { Image as ImageIcon, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BIBLE_BOOKS, CHAPTER_ARTWORK_MAP, getBookName } from '../data/bibleBooks';
import { getUiStrings } from '../data/uiStrings';
import { useAccessibleDialog } from '../hooks/useAccessibleDialog';
import { SupportedLang, Testament } from '../types/scripture';
import { useArtworkCaptions } from '../utils/artworkCaptions';

interface ArtworkGalleryModalProps {
  lang: SupportedLang;
  isOpen: boolean;
  activeBookSlug: string;
  activeChapter: number;
  onSelectChapter: (bookSlug: string, chapter: number) => void;
  onClose: () => void;
}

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
  onSelectChapter,
  onClose,
}: ArtworkGalleryModalProps) {
  const [testamentFilter, setTestamentFilter] = useState<'ALL' | Testament>('ALL');
  const [selectedBookSlug, setSelectedBookSlug] = useState<string>('ALL');
  const [query, setQuery] = useState<string>('');
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_SIZE);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const artworkCaptions = useArtworkCaptions(lang);

  useAccessibleDialog(isOpen, onClose, dialogRef);

  useEffect(() => {
    setVisibleLimit(PAGE_SIZE);
  }, [testamentFilter, selectedBookSlug, query]);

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

  const illustratedBooks = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of allItems) {
      counts[item.bookSlug] = (counts[item.bookSlug] ?? 0) + 1;
    }
    return BIBLE_BOOKS.filter((b) => {
      if (!(counts[b.slug] > 0)) return false;
      if (testamentFilter !== 'ALL' && b.testament !== testamentFilter) return false;
      return true;
    }).map((b) => ({ book: b, count: counts[b.slug] }));
  }, [allItems, testamentFilter]);

  const otCount = useMemo(
    () => allItems.filter((item) => item.testament === 'OT').length,
    [allItems]
  );
  const ntCount = allItems.length - otCount;

  const ui = getUiStrings(lang);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allItems.filter((item) => {
      if (testamentFilter !== 'ALL' && item.testament !== testamentFilter) return false;
      if (selectedBookSlug !== 'ALL' && item.bookSlug !== selectedBookSlug) return false;
      if (!q) return true;

      const book = BIBLE_BOOKS.find((b) => b.slug === item.bookSlug);
      const bookName = book ? getBookName(book, lang) : item.bookSlug;
      const caption = artworkCaptions[item.key] ?? item.defaultCaption;
      const refText = `${bookName} ${item.chapter} ${book?.englishName ?? ''}`.toLowerCase();
      return refText.includes(q) || caption.toLowerCase().includes(q);
    });
  }, [allItems, testamentFilter, selectedBookSlug, query, lang, artworkCaptions]);

  if (!isOpen) return null;

  const visibleItems =
    selectedBookSlug !== 'ALL' || query.trim()
      ? filteredItems
      : filteredItems.slice(0, visibleLimit);
  const remainingCount = Math.max(0, filteredItems.length - visibleItems.length);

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

        {/* Filter Bar */}
        <div className="px-6 py-3 border-b border-bible-200 dark:border-[#362e29] bg-white dark:bg-[#1c1917] flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-[#F5F5F4] dark:bg-[#241f1c] rounded-md">
            {(
              [
                { id: 'ALL', label: `${ui.filterAll} (${allItems.length})` },
                { id: 'OT', label: `${ui.filterOld} (${otCount})` },
                { id: 'NT', label: `${ui.filterNew} (${ntCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setTestamentFilter(tab.id);
                  setSelectedBookSlug('ALL');
                }}
                className={`h-7 px-2.5 text-xs font-medium rounded transition-colors whitespace-nowrap tabular-nums ${
                  testamentFilter === tab.id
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
            <div className="py-16 text-center text-sm text-bible-500 dark:text-[#9c897c]">{ui.galleryEmpty}</div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {visibleItems.map((item) => {
                  const book = BIBLE_BOOKS.find((b) => b.slug === item.bookSlug);
                  const bookName = book ? getBookName(book, lang) : item.bookSlug;
                  const refLabel = `${bookName} ${item.chapter}`;
                  const caption = artworkCaptions[item.key] ?? item.defaultCaption;
                  const isCurrent =
                    activeBookSlug === item.bookSlug && activeChapter === item.chapter;

                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        onSelectChapter(item.bookSlug, item.chapter);
                        onClose();
                      }}
                      className={`group text-left bg-white dark:bg-[#1c1917] rounded-lg border overflow-hidden transition-colors focus-visible:outline-2 focus-visible:outline-bible-700 ${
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
                          <span className="font-display text-sm font-semibold text-bible-900 dark:text-[#f3ece6] tabular-nums">
                            {refLabel}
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
      </div>
    </div>
  );
}
