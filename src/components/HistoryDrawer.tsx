import {
  Bookmark,
  Clock,
  Download,
  FileText,
  Highlighter,
  Search,
  StickyNote,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { getLanguageOption } from '../data/bibleBooks';
import { getUiStrings } from '../data/uiStrings';
import {
  ReadingHistoryItem,
  StudyDrawerTab,
  SupportedLang,
  VerseBookmark,
  VerseHighlight,
  VerseNote,
} from '../types/scripture';

interface HistoryDrawerProps {
  lang: SupportedLang;
  isOpen: boolean;
  activeTab: StudyDrawerTab;
  onTabChange: (tab: StudyDrawerTab) => void;
  items: ReadingHistoryItem[];
  bookmarks: VerseBookmark[];
  highlights: VerseHighlight[];
  notes: VerseNote[];
  onClose: () => void;
  onSelect: (item: ReadingHistoryItem) => void;
  onSelectBookmark: (bookmark: VerseBookmark) => void;
  onSelectHighlight: (highlight: VerseHighlight) => void;
  onSelectNote: (note: VerseNote) => void;
  onRemoveBookmark: (id: string) => void;
  onRemoveHighlight: (id: string) => void;
  onRemoveNote: (id: string) => void;
  onClear: () => void;
  onClearBookmarks: () => void;
  onClearHighlights: () => void;
  onClearNotes: () => void;
  onExportBackup: () => void;
  onExportMarkdown: () => void;
  onImportBackup: (jsonText: string) => { ok: boolean; count: number };
}

const HIGHLIGHT_DOT_STYLES = {
  amber: 'bg-amber-300 border-amber-500',
  sage: 'bg-emerald-200 border-emerald-500',
  sky: 'bg-sky-200 border-sky-500',
} as const;

export function HistoryDrawer({
  lang,
  isOpen,
  activeTab,
  onTabChange,
  items,
  bookmarks,
  highlights,
  notes,
  onClose,
  onSelect,
  onSelectBookmark,
  onSelectHighlight,
  onSelectNote,
  onRemoveBookmark,
  onRemoveHighlight,
  onRemoveNote,
  onClear,
  onClearBookmarks,
  onClearHighlights,
  onClearNotes,
  onExportBackup,
  onExportMarkdown,
  onImportBackup,
}: HistoryDrawerProps) {
  const [filterQuery, setFilterQuery] = useState('');
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const normalizedFilter = filterQuery.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    if (!normalizedFilter) return items;
    return items.filter((item) => item.reference.toLowerCase().includes(normalizedFilter));
  }, [items, normalizedFilter]);

  const filteredBookmarks = useMemo(() => {
    if (!normalizedFilter) return bookmarks;
    return bookmarks.filter(
      (bm) =>
        bm.reference.toLowerCase().includes(normalizedFilter) ||
        bm.text.toLowerCase().includes(normalizedFilter)
    );
  }, [bookmarks, normalizedFilter]);

  const filteredHighlights = useMemo(() => {
    if (!normalizedFilter) return highlights;
    return highlights.filter(
      (hl) =>
        hl.reference.toLowerCase().includes(normalizedFilter) ||
        hl.text.toLowerCase().includes(normalizedFilter)
    );
  }, [highlights, normalizedFilter]);

  const filteredNotes = useMemo(() => {
    if (!normalizedFilter) return notes;
    return notes.filter(
      (n) =>
        n.reference.toLowerCase().includes(normalizedFilter) ||
        n.note.toLowerCase().includes(normalizedFilter)
    );
  }, [notes, normalizedFilter]);

  if (!isOpen) return null;
  const ui = getUiStrings(lang);

  const showClear =
    (activeTab === 'history' && items.length > 0) ||
    (activeTab === 'bookmarks' && bookmarks.length > 0) ||
    (activeTab === 'highlights' && highlights.length > 0) ||
    (activeTab === 'notes' && notes.length > 0);

  const handleClearActive = () => {
    if (activeTab === 'history') onClear();
    else if (activeTab === 'bookmarks') onClearBookmarks();
    else if (activeTab === 'highlights') onClearHighlights();
    else onClearNotes();
  };

  const clearAria =
    activeTab === 'history'
      ? ui.clearHistoryAria
      : activeTab === 'bookmarks'
      ? ui.clearBookmarksAria
      : activeTab === 'highlights'
      ? ui.clearHighlightsAria
      : ui.clearNotesAria;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = onImportBackup(text);
      setBackupStatus(
        res.ok ? ui.backupImportedNotice(res.count) : ui.backupInvalidNotice
      );
    } catch {
      setBackupStatus(ui.backupInvalidNotice);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-bible-900/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label={ui.historyTitle}
        className="relative z-10 w-84 sm:w-[410px] max-w-[94vw] h-full bg-white border-l border-bible-200 shadow-xl flex flex-col"
      >
        <div className="px-5 py-4 border-b border-bible-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {activeTab === 'history' ? (
              <Clock className="w-4 h-4 text-bible-700" />
            ) : activeTab === 'bookmarks' ? (
              <Bookmark className="w-4 h-4 text-bible-700" />
            ) : activeTab === 'highlights' ? (
              <Highlighter className="w-4 h-4 text-bible-700" />
            ) : (
              <StickyNote className="w-4 h-4 text-bible-700" />
            )}
            <h2 className="font-display text-sm font-semibold text-bible-900">
              {ui.historyTitle}
            </h2>
          </div>

          <div className="flex items-center gap-1">
            {showClear && (
              <button
                type="button"
                onClick={handleClearActive}
                aria-label={clearAria}
                title={clearAria}
                className="inline-flex items-center justify-center w-9 h-9 rounded-md text-bible-500 hover:text-bible-900 hover:bg-bible-100 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={ui.closeHistoryAria}
              className="inline-flex items-center justify-center w-9 h-9 rounded-md text-bible-700 hover:bg-bible-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* History / Bookmarks / Highlights / Notes segmented tabs + filter */}
        <div className="px-4 py-2.5 border-b border-bible-200 bg-[#FAFAF9] space-y-2">
          <div className="grid grid-cols-4 gap-1 p-1 bg-bible-100 rounded-lg">
            <button
              type="button"
              onClick={() => onTabChange('history')}
              className={`py-1.5 px-1 text-[11px] font-medium rounded-md transition-colors tabular-nums whitespace-nowrap truncate ${
                activeTab === 'history'
                  ? 'bg-white text-bible-900 shadow-xs'
                  : 'text-bible-600 hover:text-bible-900'
              }`}
            >
              {ui.historyTab} ({items.length})
            </button>
            <button
              type="button"
              onClick={() => onTabChange('bookmarks')}
              className={`py-1.5 px-1 text-[11px] font-medium rounded-md transition-colors tabular-nums whitespace-nowrap truncate ${
                activeTab === 'bookmarks'
                  ? 'bg-white text-bible-900 shadow-xs'
                  : 'text-bible-600 hover:text-bible-900'
              }`}
            >
              {ui.bookmarksTab} ({bookmarks.length})
            </button>
            <button
              type="button"
              onClick={() => onTabChange('highlights')}
              className={`py-1.5 px-1 text-[11px] font-medium rounded-md transition-colors tabular-nums whitespace-nowrap truncate ${
                activeTab === 'highlights'
                  ? 'bg-white text-bible-900 shadow-xs'
                  : 'text-bible-600 hover:text-bible-900'
              }`}
            >
              {ui.highlightsTab} ({highlights.length})
            </button>
            <button
              type="button"
              onClick={() => onTabChange('notes')}
              className={`py-1.5 px-1 text-[11px] font-medium rounded-md transition-colors tabular-nums whitespace-nowrap truncate ${
                activeTab === 'notes'
                  ? 'bg-white text-bible-900 shadow-xs'
                  : 'text-bible-600 hover:text-bible-900'
              }`}
            >
              {ui.notesTab} ({notes.length})
            </button>
          </div>

          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-bible-400 absolute left-2.5 pointer-events-none" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder={ui.filterLibraryPlaceholder}
              aria-label={ui.filterLibraryPlaceholder}
              className="w-full h-8 pl-8 pr-7 text-xs text-bible-900 bg-white border border-bible-200 rounded-md placeholder:text-bible-400 focus-visible:outline-2 focus-visible:outline-bible-700"
            />
            {filterQuery && (
              <button
                type="button"
                onClick={() => setFilterQuery('')}
                aria-label={ui.clearSearchAria}
                className="absolute right-1.5 inline-flex items-center justify-center w-6 h-6 text-bible-400 hover:text-bible-800"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto parchment-scrollbar divide-y divide-bible-100">
          {activeTab === 'history' ? (
            items.length === 0 ? (
              <div className="px-6 py-12 text-center text-xs text-bible-500 leading-relaxed">
                {ui.emptyHistory}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="px-6 py-12 text-center text-xs text-bible-500 leading-relaxed">
                {ui.noMatchingLibraryItems}
              </div>
            ) : (
              filteredItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className="w-full text-left px-5 py-3.5 hover:bg-bible-50 transition-colors"
                >
                  <p className="font-display text-sm font-semibold text-bible-900">
                    {item.reference}
                  </p>
                  <p className="mt-1 text-[11px] text-bible-500 tabular-nums">
                    {getLanguageOption(item.lang).nativeLabel} ·{' '}
                    {new Date(item.visitedAt).toLocaleString(getLanguageOption(lang).bcp47, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </button>
              ))
            )
          ) : activeTab === 'bookmarks' ? (
            bookmarks.length === 0 ? (
              <div className="px-6 py-12 text-center text-xs text-bible-500 leading-relaxed">
                {ui.emptyBookmarks}
              </div>
            ) : filteredBookmarks.length === 0 ? (
              <div className="px-6 py-12 text-center text-xs text-bible-500 leading-relaxed">
                {ui.noMatchingLibraryItems}
              </div>
            ) : (
              filteredBookmarks.map((bm) => (
                <div
                  key={bm.id}
                  className="px-5 py-3.5 hover:bg-bible-50 transition-colors flex items-start gap-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectBookmark(bm);
                      onClose();
                    }}
                    className="flex-1 min-w-0 text-left"
                  >
                    <p className="font-display text-sm font-semibold text-bible-900">
                      {bm.reference}
                    </p>
                    <p className="mt-1 text-xs font-serif text-bible-700 line-clamp-2">
                      {bm.text}
                    </p>
                    <p className="mt-1 text-[11px] text-bible-500 tabular-nums">
                      {getLanguageOption(bm.lang).nativeLabel}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(bm.id)}
                    aria-label={ui.removeBookmarkAria}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-md text-bible-400 hover:text-bible-900 hover:bg-bible-100 transition-colors shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )
          ) : activeTab === 'highlights' ? (
            highlights.length === 0 ? (
              <div className="px-6 py-12 text-center text-xs text-bible-500 leading-relaxed">
                {ui.emptyHighlights}
              </div>
            ) : filteredHighlights.length === 0 ? (
              <div className="px-6 py-12 text-center text-xs text-bible-500 leading-relaxed">
                {ui.noMatchingLibraryItems}
              </div>
            ) : (
              filteredHighlights.map((hl) => (
                <div
                  key={hl.id}
                  className="px-5 py-3.5 hover:bg-bible-50 transition-colors flex items-start gap-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectHighlight(hl);
                      onClose();
                    }}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block w-2.5 h-2.5 rounded-full border shrink-0 ${HIGHLIGHT_DOT_STYLES[hl.color]}`}
                        aria-hidden="true"
                      />
                      <p className="font-display text-sm font-semibold text-bible-900 truncate">
                        {hl.reference}
                      </p>
                    </div>
                    <p className="mt-1 text-xs font-serif text-bible-700 line-clamp-2">
                      {hl.text}
                    </p>
                    <p className="mt-1 text-[11px] text-bible-500 tabular-nums">
                      {ui.highlightColors[hl.color]} · {getLanguageOption(hl.lang).nativeLabel}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveHighlight(hl.id)}
                    aria-label={ui.removeHighlightAria}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-md text-bible-400 hover:text-bible-900 hover:bg-bible-100 transition-colors shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )
          ) : notes.length === 0 ? (
            <div className="px-6 py-12 text-center text-xs text-bible-500 leading-relaxed">
              {ui.emptyNotes}
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className="px-6 py-12 text-center text-xs text-bible-500 leading-relaxed">
              {ui.noMatchingLibraryItems}
            </div>
          ) : (
            filteredNotes.map((n) => (
              <div
                key={n.id}
                className="px-5 py-3.5 hover:bg-bible-50 transition-colors flex items-start gap-2"
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectNote(n);
                    onClose();
                  }}
                  className="flex-1 min-w-0 text-left"
                >
                  <p className="font-display text-sm font-semibold text-bible-900">
                    {n.reference}
                  </p>
                  <p className="mt-1 text-xs font-serif text-bible-800 whitespace-pre-line line-clamp-3">
                    {n.note}
                  </p>
                  <p className="mt-1 text-[11px] text-bible-500 tabular-nums">
                    {getLanguageOption(n.lang).nativeLabel} ·{' '}
                    {new Date(n.updatedAt).toLocaleDateString(getLanguageOption(lang).bcp47)}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveNote(n.id)}
                  aria-label={ui.removeNoteAria}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-md text-bible-400 hover:text-bible-900 hover:bg-bible-100 transition-colors shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Backup / Markdown / Restore Footer */}
        <div className="px-4 py-3 border-t border-bible-200 bg-[#FAFAF9] space-y-2">
          {backupStatus && (
            <p role="status" className="text-[11px] text-bible-800">
              {backupStatus}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onExportBackup();
                setBackupStatus(ui.backupExportedNotice);
              }}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-medium text-bible-800 bg-white border border-bible-200 hover:bg-bible-50 rounded-md transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-bible-700 shrink-0" />
              <span className="truncate">{ui.exportBackupButton}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-medium text-bible-800 bg-white border border-bible-200 hover:bg-bible-50 rounded-md transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-bible-700 shrink-0" />
              <span className="truncate">{ui.importBackupButton}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              onExportMarkdown();
              setBackupStatus(ui.markdownExportedNotice);
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 h-8 px-2.5 text-xs font-medium text-bible-700 bg-white border border-bible-200 hover:bg-bible-50 rounded-md transition-colors whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5 text-bible-700 shrink-0" />
            <span className="truncate">{ui.exportMarkdownButton}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />
        </div>
      </aside>
    </div>
  );
}
