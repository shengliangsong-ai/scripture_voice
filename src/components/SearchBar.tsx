import { Mic, MicOff, Search, X } from 'lucide-react';
import { FormEvent, KeyboardEvent as ReactKeyboardEvent, useEffect, useRef, useState } from 'react';
import { getBookBySlug, getBookName, getLanguageOption } from '../data/bibleBooks';
import { getUiStrings } from '../data/uiStrings';
import { SearchScope, searchLocalCorpus } from '../services/offlineDataService';
import { SearchResultItem, SupportedLang } from '../types/scripture';

interface SearchBarProps {
  lang: SupportedLang;
  activeBookSlug: string;
  onSelectResult: (bookSlug: string, chapter: number, highlightVerse?: number) => void;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function SearchBar({ lang, activeBookSlug, onSelectResult }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const latestSearchIdRef = useRef(0);
  const ui = getUiStrings(lang);

  const activeBook = getBookBySlug(activeBookSlug);
  const activeBookName = activeBook ? getBookName(activeBook, lang) : activeBookSlug;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setHighlightedIdx(-1);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (isOpen && highlightedIdx >= 0) {
      optionRefs.current[highlightedIdx]?.scrollIntoView({ block: 'nearest' });
    }
  }, [isOpen, highlightedIdx]);

  const executeSearch = async (text: string, targetScope: SearchScope = scope) => {
    const trimmed = text.trim();
    if (!trimmed) {
      latestSearchIdRef.current += 1;
      setResults([]);
      setHighlightedIdx(-1);
      setIsSearching(false);
      setIsOpen(false);
      return;
    }

    const searchId = ++latestSearchIdRef.current;
    setIsSearching(true);
    const hits = await searchLocalCorpus(trimmed, lang, {
      scope: targetScope,
      bookSlug: activeBookSlug,
    });

    if (latestSearchIdRef.current !== searchId) return;
    setResults(hits);
    setHighlightedIdx(-1);
    setIsSearching(false);
    setIsOpen(true);
  };

  const runSearch = async (text: string) => {
    setQuery(text);
    await executeSearch(text, scope);
  };

  const handleScopeChange = (nextScope: SearchScope) => {
    setScope(nextScope);
    if (query.trim()) {
      void executeSearch(query, nextScope);
    }
  };

  const handleInputKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      if (results.length === 0) return;
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIdx(0);
      } else {
        setHighlightedIdx((prev) => (prev + 1) % results.length);
      }
    } else if (e.key === 'ArrowUp') {
      if (results.length === 0) return;
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIdx(results.length - 1);
      } else {
        setHighlightedIdx((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
      }
    } else if (e.key === 'Enter' && isOpen && highlightedIdx >= 0 && results[highlightedIdx]) {
      e.preventDefault();
      const chosen = results[highlightedIdx];
      onSelectResult(chosen.bookSlug, chosen.chapter, chosen.verse);
      setIsOpen(false);
      setHighlightedIdx(-1);
    } else if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      setIsOpen(false);
      setHighlightedIdx(-1);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const searchId = ++latestSearchIdRef.current;
    setIsSearching(true);
    const hits = await searchLocalCorpus(query, lang, {
      scope,
      bookSlug: activeBookSlug,
    });
    if (latestSearchIdRef.current !== searchId) return;
    setIsSearching(false);
    setResults(hits);
    setHighlightedIdx(-1);
    if (hits.length > 0 && results.length === 0) {
      setIsOpen(true);
    } else if (hits.length > 0) {
      onSelectResult(hits[0].bookSlug, hits[0].chapter, hits[0].verse);
      setIsOpen(false);
    } else {
      setIsOpen(true);
    }
  };

  const toggleVoiceSearch = () => {
    setSpeechNotice(null);
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition ?? win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setSpeechNotice(ui.speechUnsupportedNotice);
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = getLanguageOption(lang).bcp47;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? '';
      if (transcript) {
        void runSearch(transcript);
      }
    };

    recognition.onerror = () => {
      setIsListening(false);
      setSpeechNotice(ui.speechMicErrorNotice);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  return (
    <div ref={containerRef} className="no-print relative max-w-3xl mx-auto w-full">
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <Search className="w-4 h-4 text-bible-500 dark:text-[#9c897c] absolute left-4 pointer-events-none" />
        <input
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls="scripture-search-listbox"
          aria-activedescendant={
            isOpen && highlightedIdx >= 0 ? `search-result-${highlightedIdx}` : undefined
          }
          data-search-input="true"
          value={query}
          onChange={(e) => void runSearch(e.target.value)}
          onKeyDown={handleInputKeyDown}
          onFocus={() => {
            if (results.length > 0) setIsOpen(true);
          }}
          placeholder={ui.searchPlaceholder}
          aria-label={ui.searchPlaceholder}
          className="w-full h-12 pl-11 pr-24 bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] rounded-lg text-sm text-bible-900 dark:text-[#f3ece6] placeholder:text-bible-500 dark:placeholder:text-[#9c897c] shadow-xs focus-visible:outline-2 focus-visible:outline-bible-700"
        />

        <div className="absolute right-2 flex items-center gap-1">
          {query && (
            <button
              type="button"
              onClick={() => {
                latestSearchIdRef.current += 1;
                setQuery('');
                setResults([]);
                setHighlightedIdx(-1);
                setIsSearching(false);
                setIsOpen(false);
              }}
              aria-label={ui.clearSearchAria}
              className="inline-flex items-center justify-center w-9 h-9 rounded-md text-bible-500 dark:text-[#9c897c] hover:text-bible-900 dark:hover:text-[#f3ece6] hover:bg-bible-100 dark:hover:bg-[#2d2723] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={toggleVoiceSearch}
            aria-label={isListening ? ui.stopVoiceSearchAria : ui.voiceSearchAria}
            title={`${ui.voiceSearchAria} (${getLanguageOption(lang).bcp47})`}
            className={`inline-flex items-center justify-center w-9 h-9 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-bible-700 ${
              isListening
                ? 'bg-bible-800 dark:bg-[#7c5c4c] text-white'
                : 'text-bible-700 dark:text-[#c7b5a8] hover:bg-bible-100 dark:hover:bg-[#2d2723]'
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        </div>
      </form>

      {/* Starter queries + search scope toggle */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs text-bible-500 dark:text-[#9c897c]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{ui.tryLabel}</span>
          {ui.starterQueries.map((starter, idx) => (
            <span key={starter} className="inline-flex items-center gap-2">
              {idx > 0 && <span aria-hidden="true">·</span>}
              <button
                type="button"
                onClick={() => void runSearch(starter)}
                className="text-bible-700 dark:text-[#c7b5a8] hover:text-bible-900 dark:hover:text-[#f3ece6] underline decoration-bible-200 dark:decoration-[#493e37] hover:decoration-bible-700 dark:hover:decoration-[#c7b5a8] underline-offset-4 transition-colors whitespace-nowrap"
              >
                {starter}
              </button>
            </span>
          ))}
          {isListening && (
            <span className="ml-2 font-medium text-bible-800 dark:text-[#e3d7cd]">
              {ui.listeningLabel} ({getLanguageOption(lang).bcp47})…
            </span>
          )}
          {isSearching && (
            <span className="ml-2 text-bible-600 dark:text-[#b8a597]">{ui.searchingLabel}</span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span>{ui.searchScopeLabel}</span>
          <button
            type="button"
            onClick={() => handleScopeChange('all')}
            aria-pressed={scope === 'all'}
            className={`transition-colors whitespace-nowrap ${
              scope === 'all'
                ? 'font-semibold text-bible-900 dark:text-[#f3ece6] underline decoration-bible-700 dark:decoration-[#c7b5a8] underline-offset-4'
                : 'text-bible-600 dark:text-[#b8a597] hover:text-bible-900 dark:hover:text-[#f3ece6]'
            }`}
          >
            {ui.searchScopeAll}
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => handleScopeChange('book')}
            aria-pressed={scope === 'book'}
            className={`transition-colors whitespace-nowrap ${
              scope === 'book'
                ? 'font-semibold text-bible-900 dark:text-[#f3ece6] underline decoration-bible-700 dark:decoration-[#c7b5a8] underline-offset-4'
                : 'text-bible-600 dark:text-[#b8a597] hover:text-bible-900 dark:hover:text-[#f3ece6]'
            }`}
          >
            {ui.searchScopeBook(activeBookName)}
          </button>
        </div>
      </div>

      {speechNotice && (
        <p className="mt-1.5 text-xs text-bible-700 dark:text-[#c7b5a8]">{speechNotice}</p>
      )}

      {/* Search Results Dropdown */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-[3.25rem] z-40 bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] rounded-lg shadow-lg overflow-hidden">
          {results.length > 0 ? (
            <ul
              id="scripture-search-listbox"
              role="listbox"
              className="divide-y divide-bible-100 dark:divide-[#2a2420] max-h-80 overflow-y-auto parchment-scrollbar"
            >
              {results.map((item, idx) => {
                const isActive = highlightedIdx === idx;
                return (
                  <li
                    key={`${item.bookSlug}-${item.chapter}-${item.verse ?? 0}`}
                    id={`search-result-${idx}`}
                    role="option"
                    aria-selected={isActive}
                  >
                    <button
                      ref={(el) => {
                        optionRefs.current[idx] = el;
                      }}
                      type="button"
                      onMouseEnter={() => setHighlightedIdx(idx)}
                      onClick={() => {
                        onSelectResult(item.bookSlug, item.chapter, item.verse);
                        setIsOpen(false);
                        setHighlightedIdx(-1);
                      }}
                      className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-bible-100 dark:bg-[#2d2723]'
                          : 'hover:bg-bible-50 dark:hover:bg-[#241f1c]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="font-display text-sm font-semibold text-bible-900 dark:text-[#f3ece6]">
                          {item.reference}
                        </span>
                        <span className="text-xs text-bible-500 dark:text-[#9c897c] truncate">
                          {item.matchedTopics.join(' · ')}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-bible-700 dark:text-[#c7b5a8] line-clamp-2 font-serif leading-relaxed">
                        {item.snippet}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="px-4 py-6 text-center text-xs text-bible-500 dark:text-[#9c897c]">
              {ui.noSearchResults}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
