import { BIBLE_BOOKS, SUPPORTED_LANGUAGES, getBookBySlug } from '../data/bibleBooks';
import { BibleBookMeta, SupportedLang } from '../types/scripture';

export interface ChapterSessionLinkParams {
  bookSlug: string;
  chapter: number;
  verse?: number;
  lang?: SupportedLang;
  view?: 'flashcards' | 'reader' | 'book';
}

function normalizeToken(value: string): string {
  return value.trim().toLowerCase().replace(/[\s_.-]+/g, '');
}

export function resolveBookFromParam(rawBook?: string | null): BibleBookMeta | undefined {
  if (!rawBook) return undefined;
  const trimmed = rawBook.trim();
  if (!trimmed) return undefined;

  const exactSlug = getBookBySlug(trimmed.toLowerCase());
  if (exactSlug) return exactSlug;

  const norm = normalizeToken(trimmed);
  return BIBLE_BOOKS.find((b) => {
    if (normalizeToken(b.slug) === norm) return true;
    if (normalizeToken(b.englishName) === norm) return true;
    return b.aliases.some((alias) => normalizeToken(alias) === norm);
  });
}

export function parseChapterSessionFromUrl(search?: string): Partial<ChapterSessionLinkParams> {
  if (typeof window === 'undefined' && typeof search !== 'string') {
    return {};
  }

  try {
    const query = new URLSearchParams(search ?? window.location.search);
    const result: Partial<ChapterSessionLinkParams> = {};

    const rawView = query.get('view')?.trim().toLowerCase();
    if (rawView === 'book' || rawView === 'reader' || rawView === 'flashcards') {
      result.view = rawView;
    }

    const rawLang = query.get('lang')?.trim();
    if (rawLang) {
      const matchedLang = SUPPORTED_LANGUAGES.find(
        (l) => l.code.toLowerCase() === rawLang.toLowerCase()
      );
      if (matchedLang) {
        result.lang = matchedLang.code;
      }
    }

    const rawRef = query.get('ref')?.trim();
    let bookMeta = resolveBookFromParam(query.get('book'));
    let rawChapter = query.get('chapter');
    let rawVerse = query.get('verse');

    if (!bookMeta && rawRef) {
      const match = rawRef.match(/^(.+?)\s+(\d+)(?::(\d+))?$/);
      if (match) {
        bookMeta = resolveBookFromParam(match[1]);
        rawChapter = rawChapter ?? match[2];
        rawVerse = rawVerse ?? match[3] ?? null;
      } else {
        bookMeta = resolveBookFromParam(rawRef);
      }
    }

    if (bookMeta) {
      result.bookSlug = bookMeta.slug;
      const parsedCh = rawChapter ? Number.parseInt(rawChapter, 10) : 1;
      const clampedCh = Number.isFinite(parsedCh)
        ? Math.min(bookMeta.chapters, Math.max(1, parsedCh))
        : 1;
      result.chapter = clampedCh;

      if (rawVerse) {
        const parsedVerse = Number.parseInt(rawVerse, 10);
        if (Number.isFinite(parsedVerse) && parsedVerse > 0) {
          result.verse = parsedVerse;
        }
      }
    }

    return result;
  } catch {
    return {};
  }
}

export function buildChapterShareUrl({
  bookSlug,
  chapter,
  verse,
  lang,
  view,
}: ChapterSessionLinkParams): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const basePath = pathname.endsWith('/index.html') ? '/' : pathname || '/';
  const params = new URLSearchParams();
  if (view === 'book') {
    params.set('view', 'book');
  }
  params.set('book', bookSlug);
  params.set('chapter', String(chapter));
  if (typeof verse === 'number' && verse > 0) {
    params.set('verse', String(verse));
  }
  if (lang && lang !== 'en') {
    params.set('lang', lang);
  }
  return `${origin}${basePath}?${params.toString()}`;
}

export function syncUrlToChapterSession(
  session: ChapterSessionLinkParams,
  mode: 'replace' | 'push' = 'replace'
): void {
  if (typeof window === 'undefined' || !window.history) return;
  try {
    const nextUrl = buildChapterShareUrl(session);
    const currentHref = window.location.href.split('#')[0];
    if (currentHref === nextUrl) return;
    if (mode === 'push') {
      window.history.pushState(session, '', nextUrl);
    } else {
      window.history.replaceState(session, '', nextUrl);
    }
  } catch {
    // Ignore history API errors in restricted contexts
  }
}

export function syncUrlToFrontPage(
  lang: SupportedLang,
  mode: 'replace' | 'push' = 'push'
): void {
  if (typeof window === 'undefined' || !window.history) return;
  try {
    const pathname = window.location.pathname || '/';
    const basePath = pathname.endsWith('/index.html') ? '/' : pathname;
    const params = new URLSearchParams();
    params.set('view', 'flashcards');
    if (lang && lang !== 'en') {
      params.set('lang', lang);
    }
    const qs = params.toString();
    const nextUrl = `${window.location.origin}${basePath}${qs ? `?${qs}` : ''}`;
    const currentHref = window.location.href.split('#')[0];
    if (currentHref === nextUrl) return;
    if (mode === 'push') {
      window.history.pushState({ view: 'flashcards', lang }, '', nextUrl);
    } else {
      window.history.replaceState({ view: 'flashcards', lang }, '', nextUrl);
    }
  } catch {
    // Ignore history API errors in restricted contexts
  }
}

