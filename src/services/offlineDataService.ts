import {
  BIBLE_BOOKS,
  BIBLE_COVER_ARTWORK,
  CHAPTER_ARTWORK_MAP,
  CHAPTER_VIDEO_MAP,
  getBookBySlug,
  getBookName,
  getChapterArtwork,
  getLanguageOption,
} from '../data/bibleBooks';
import { getUiStrings } from '../data/uiStrings';
import {
  BibleBookMeta,
  BookContentBundle,
  ChapterDevotionalBundle,
  ChapterScripture,
  DevotionalLength,
  SearchIndexEntry,
  SearchResultItem,
  SongLyrics,
  SupportedLang,
} from '../types/scripture';
import {
  bibleDataService,
  clearAllBibleDataCaches,
  getAvailableChapterKeysFromManifest,
  getAvailableLanguagesFromManifest,
  getCachedBook,
  getCachedManifest,
  getDataVersion,
  loadBook,
  loadFullSearchIndex,
  loadManifest,
  withDataVersion,
} from './bibleDataService';
import {
  convertChapterBundleToTraditional,
  ensureChineseConverter,
  toSimplifiedChinese,
  toTraditionalChinese,
} from '../utils/chineseConverter';
import { requestPersistentStorage } from './studyStorageService';

export {
  bibleDataService,
  getAvailableChapterKeysFromManifest,
  getAvailableLanguagesFromManifest,
  getCachedBook,
  getCachedManifest,
  loadBook,
  loadManifest,
};

export interface LoadedChapterBundle {
  scripture: ChapterScripture;
  devotional: ChapterDevotionalBundle;
  lyrics: SongLyrics;
  artwork?: { url: string; caption: string };
}

export type SearchScope = 'all' | 'book';

export interface SearchOptions {
  scope?: SearchScope;
  bookSlug?: string;
}

const bookContentCache = new Map<string, BookContentBundle | null>();
const bookContentInFlight = new Map<string, Promise<BookContentBundle | null>>();
const chapterBundleCache = new Map<string, LoadedChapterBundle>();
const chapterBundleInFlight = new Map<string, Promise<LoadedChapterBundle>>();

export function clearContentCaches(): void {
  bookContentCache.clear();
  chapterBundleCache.clear();
  clearAllBibleDataCaches();
}

async function loadBookContent(
  bookSlug: string,
  lang: SupportedLang
): Promise<BookContentBundle | null> {
  const key = `${lang}:${bookSlug}`;
  if (bookContentCache.has(key)) {
    return bookContentCache.get(key) ?? null;
  }

  const existing = bookContentInFlight.get(key);
  if (existing) return existing;

  const promise = (async (): Promise<BookContentBundle | null> => {
    try {
      const res = await fetch(
        withDataVersion(`/data/content/${encodeURIComponent(lang)}/${encodeURIComponent(bookSlug)}.json`)
      );
      if (!res.ok) {
        if (res.status === 404) {
          bookContentCache.set(key, null);
        }
        return null;
      }
      const parsed = (await res.json()) as BookContentBundle;
      if (!parsed || typeof parsed.chapters !== 'object') {
        return null;
      }
      bookContentCache.set(key, parsed);
      return parsed;
    } catch {
      return null;
    } finally {
      bookContentInFlight.delete(key);
    }
  })();

  bookContentInFlight.set(key, promise);
  return promise;
}

export function parseBibleReferenceQuery(
  rawQuery: string
): { book: BibleBookMeta; chapter: number; verse?: number } | null {
  const q = rawQuery.trim();
  if (!q) return null;

  // Match patterns like "John 3:16", "1 Corinthians 13", "Psalm 23:4", "創世記 1:1"
  const match = q.match(/^(.+?)\s*(\d+)(?:\s*[:：]\s*(\d+))?$/);
  if (!match) return null;

  const bookPart = match[1].trim().toLowerCase();
  const simplifiedBookPart = toSimplifiedChinese(bookPart);
  const chapterNum = Number.parseInt(match[2], 10);
  const verseNum = match[3] ? Number.parseInt(match[3], 10) : undefined;

  if (!Number.isFinite(chapterNum) || chapterNum < 1) return null;

  const foundBook = BIBLE_BOOKS.find(
    (b) =>
      b.aliases.some(
        (alias) =>
          alias.toLowerCase() === bookPart ||
          alias.toLowerCase().startsWith(bookPart) ||
          alias.toLowerCase() === simplifiedBookPart ||
          alias.toLowerCase().startsWith(simplifiedBookPart)
      ) ||
      b.names.zh.toLowerCase() === bookPart ||
      b.names.zh.toLowerCase().startsWith(bookPart) ||
      b.names['zh-CN'].toLowerCase() === simplifiedBookPart ||
      b.names['zh-CN'].toLowerCase().startsWith(simplifiedBookPart)
  );

  if (!foundBook || chapterNum > foundBook.chapters) return null;
  return { book: foundBook, chapter: chapterNum, verse: verseNum };
}

function tokenizeQuery(query: string): string[] {
  const normalizedVariants = [query];
  if (/\p{Script=Han}/u.test(query)) {
    const simplified = toSimplifiedChinese(query);
    if (simplified !== query) normalizedVariants.push(simplified);
  }

  const allTokens: string[] = [];
  for (const variant of normalizedVariants) {
    const words = variant
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2);

    const cjkChars =
      variant.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu) ?? [];
    const bigrams: string[] = [];
    for (let i = 0; i < cjkChars.length - 1; i++) {
      bigrams.push(cjkChars[i] + cjkChars[i + 1]);
    }
    allTokens.push(...words, ...cjkChars, ...bigrams);
  }

  return Array.from(new Set(allTokens));
}

function pickTopicsForLang(topics: string[], lang: SupportedLang): string[] {
  if (lang === 'zh' || lang === 'zh-CN') {
    const hanTopics = topics.filter((t) => /[\p{Script=Han}]/u.test(t));
    if (hanTopics.length > 0) {
      return lang === 'zh' ? hanTopics.map(toTraditionalChinese) : hanTopics;
    }
  } else {
    const nonHanTopics = topics.filter((t) => !/[\p{Script=Han}]/u.test(t));
    if (nonHanTopics.length > 0) return nonHanTopics;
  }
  return topics;
}

function normalizeSearchText(text: string): string {
  return text.toLowerCase().replace(/\s+/g, '');
}

async function findMatchingCjkVerse(
  bookSlug: string,
  chapter: number,
  lang: SupportedLang,
  query: string,
  specificVerse?: number
): Promise<{ verse: number; text: string; exact: boolean } | null> {
  await ensureChineseConverter(lang === 'zh' ? 'both' : 't2cn');
  const sourceLang: SupportedLang = lang === 'zh' ? 'zh-CN' : lang;
  const bookContent = await loadBookContent(bookSlug, sourceLang);
  const verses = bookContent?.chapters?.[String(chapter)]?.scripture?.verses;
  if (!verses || verses.length === 0) return null;

  const formatText = (txt: string) => (lang === 'zh' ? toTraditionalChinese(txt) : txt);

  if (specificVerse) {
    const found = verses.find((v) => v.verse === specificVerse);
    if (found) return { verse: found.verse, text: formatText(found.text), exact: true };
  }

  const normalizedQuery = normalizeSearchText(toSimplifiedChinese(query));
  if (!normalizedQuery) return null;

  const exactVerse = verses.find((v) => normalizeSearchText(v.text).includes(normalizedQuery));
  if (exactVerse) {
    return { verse: exactVerse.verse, text: formatText(exactVerse.text), exact: true };
  }

  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) return null;

  let best: { verse: number; text: string; overlap: number } | null = null;
  for (const v of verses) {
    const normalizedText = normalizeSearchText(v.text);
    let overlap = 0;
    for (const token of tokens) {
      if (normalizedText.includes(token)) {
        overlap += token.length > 1 ? 2 : 1;
      }
    }
    if (overlap > 0 && (!best || overlap > best.overlap)) {
      best = { verse: v.verse, text: v.text, overlap };
    }
  }

  return best ? { verse: best.verse, text: formatText(best.text), exact: false } : null;
}

async function buildReferenceHit(
  refMatch: { book: BibleBookMeta; chapter: number; verse?: number },
  indexed: SearchIndexEntry | undefined,
  lang: SupportedLang
): Promise<SearchResultItem> {
  const ui = getUiStrings(lang);
  const localizedRef = `${getBookName(refMatch.book, lang)} ${refMatch.chapter}${
    refMatch.verse ? `:${refMatch.verse}` : ''
  }`;
  const isCjkLang = lang === 'zh' || lang === 'zh-CN';
  let matchedVerse: string | undefined;

  if (refMatch.verse) {
    if (isCjkLang) {
      const cjkVerse = await findMatchingCjkVerse(
        refMatch.book.slug,
        refMatch.chapter,
        lang,
        '',
        refMatch.verse
      );
      matchedVerse = cjkVerse?.text;
    } else {
      matchedVerse = indexed?.verseMap.find((v) => v.verse === refMatch.verse)?.text;
    }
  }

  const localizedTopics = indexed
    ? pickTopicsForLang(indexed.topics, lang).slice(0, 3)
    : [ui.unseeded.referenceTopic];

  const indexedSnippet =
    indexed?.snippet[lang] ??
    (lang === 'zh' && indexed?.snippet['zh-CN']
      ? toTraditionalChinese(indexed.snippet['zh-CN'])
      : undefined);

  return {
    bookSlug: refMatch.book.slug,
    chapter: refMatch.chapter,
    verse: refMatch.verse,
    reference: localizedRef,
    title: ui.unseeded.searchTitle(localizedRef),
    snippet:
      matchedVerse ??
      indexedSnippet ??
      indexed?.snippet.en ??
      ui.unseeded.searchSnippet(localizedRef),
    score: 1000,
    matchedTopics: localizedTopics,
  };
}

function scoreEntriesBm25(
  entries: SearchIndexEntry[],
  trimmed: string,
  lang: SupportedLang,
  excludeMatch?: { bookSlug: string; chapter: number }
): SearchResultItem[] {
  const queryTokens = tokenizeQuery(trimmed);
  if (queryTokens.length === 0 || entries.length === 0) return [];

  const ui = getUiStrings(lang);
  const N = Math.max(1, entries.length);
  const docFreq: Record<string, number> = {};
  for (const token of queryTokens) {
    let df = 0;
    for (const doc of entries) {
      if ((doc.tokens[token] ?? 0) > 0) df += 1;
    }
    docFreq[token] = df;
  }

  let totalTokens = 0;
  for (const doc of entries) {
    for (const count of Object.values(doc.tokens)) {
      totalTokens += count;
    }
  }
  const avgDocLen = totalTokens / N || 1;

  const k1 = 1.4;
  const b = 0.75;
  const isCjkLang = lang === 'zh' || lang === 'zh-CN';
  const lowerQ = trimmed.toLowerCase();
  const results: SearchResultItem[] = [];

  for (const doc of entries) {
    if (excludeMatch && doc.bookSlug === excludeMatch.bookSlug && doc.chapter === excludeMatch.chapter) {
      continue;
    }

    let docLen = 0;
    for (const c of Object.values(doc.tokens)) {
      docLen += c;
    }
    docLen = docLen || 1;

    let score = 0;
    const matchedTopics: string[] = [];

    for (const qt of queryTokens) {
      const tf = doc.tokens[qt] ?? 0;
      if (tf > 0) {
        const df = docFreq[qt] || 1;
        const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
        const bm25 = (tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * docLen) / avgDocLen));
        score += idf * bm25;
      }

      if (doc.topics.some((t) => t.toLowerCase().includes(qt) || qt.includes(t.toLowerCase()))) {
        score += 2.2;
        for (const topic of pickTopicsForLang(doc.topics, lang)) {
          if ((topic.includes(qt) || qt.includes(topic)) && !matchedTopics.includes(topic)) {
            matchedTopics.push(topic);
          }
        }
      }
    }

    // Exact phrase boost in English verse map or localized snippet
    const matchedVerseObj = doc.verseMap.find((v) => v.text.toLowerCase().includes(lowerQ));
    if (matchedVerseObj) {
      score += 8.0;
    }
    const rawCjkSnippet =
      doc.snippet[lang] ?? (lang === 'zh' ? doc.snippet['zh-CN'] : undefined) ?? '';
    const simplifiedQ = isCjkLang ? toSimplifiedChinese(trimmed) : trimmed;
    if (
      isCjkLang &&
      rawCjkSnippet &&
      normalizeSearchText(rawCjkSnippet).includes(normalizeSearchText(simplifiedQ))
    ) {
      score += 8.0;
    }

    if (score > 0.25) {
      const bookMeta = getBookBySlug(doc.bookSlug);
      const bookName = bookMeta ? getBookName(bookMeta, lang) : doc.reference;
      const fallbackTopics = pickTopicsForLang(doc.topics, lang).slice(0, 2);
      const localizedSnippet =
        doc.snippet[lang] ??
        (lang === 'zh' && doc.snippet['zh-CN']
          ? toTraditionalChinese(doc.snippet['zh-CN'])
          : undefined);
      results.push({
        bookSlug: doc.bookSlug,
        chapter: doc.chapter,
        verse: matchedVerseObj?.verse,
        reference: `${bookName} ${doc.chapter}${matchedVerseObj ? `:${matchedVerseObj.verse}` : ''}`,
        title: ui.unseeded.searchTitle(`${bookName} ${doc.chapter}`),
        snippet:
          (!isCjkLang ? matchedVerseObj?.text : undefined) ??
          localizedSnippet ??
          doc.snippet.en,
        score,
        matchedTopics: matchedTopics.length > 0 ? matchedTopics : fallbackTopics,
      });
    }
  }

  return results;
}

async function enrichCjkSearchResults(
  candidates: SearchResultItem[],
  query: string,
  lang: SupportedLang
): Promise<SearchResultItem[]> {
  if (candidates.length === 0) return [];
  const enriched = await Promise.all(
    candidates.map(async (item) => {
      const hit = await findMatchingCjkVerse(item.bookSlug, item.chapter, lang, query, item.verse);
      if (!hit) return item;
      const bookMeta = getBookBySlug(item.bookSlug);
      const bookName = bookMeta ? getBookName(bookMeta, lang) : item.bookSlug;
      return {
        ...item,
        verse: hit.verse,
        reference: `${bookName} ${item.chapter}:${hit.verse}`,
        snippet: hit.text,
        score: item.score + (hit.exact ? 12.0 : 1.5),
      };
    })
  );
  return enriched.sort((a, b) => b.score - a.score);
}

export async function searchLocalCorpus(
  query: string,
  lang: SupportedLang,
  options: SearchOptions = {}
): Promise<SearchResultItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const hasHan = /\p{Script=Han}/u.test(trimmed);
  if (lang === 'zh') {
    await ensureChineseConverter(hasHan ? 'both' : 'cn2t');
  } else if (hasHan || lang === 'zh-CN') {
    await ensureChineseConverter('t2cn');
  }

  const scope: SearchScope = options.scope ?? 'all';
  const refMatch = parseBibleReferenceQuery(trimmed);
  const isCjkLang = lang === 'zh' || lang === 'zh-CN';

  // Scoped single-book search: loads ONLY the requested book JSON, never index.json or other books
  if (scope === 'book' && options.bookSlug) {
    let bookEntries: SearchIndexEntry[] = [];
    try {
      bookEntries = await loadBook(options.bookSlug);
    } catch {
      bookEntries = [];
    }

    const results: SearchResultItem[] = [];
    if (refMatch && refMatch.book.slug === options.bookSlug) {
      const indexed = bookEntries.find((e) => e.chapter === refMatch.chapter);
      results.push(await buildReferenceHit(refMatch, indexed, lang));
    }

    const bm25Hits = scoreEntriesBm25(
      bookEntries,
      trimmed,
      lang,
      refMatch ? { bookSlug: refMatch.book.slug, chapter: refMatch.chapter } : undefined
    )
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);

    const refinedBm25 = isCjkLang
      ? await enrichCjkSearchResults(bm25Hits, trimmed, lang)
      : bm25Hits;

    return [...results, ...refinedBm25].sort((a, b) => b.score - a.score).slice(0, 8);
  }

  // Exact Bible reference queries resolve using just that book's JSON (avoids loading full index.json)
  if (refMatch) {
    let targetBookEntries: SearchIndexEntry[] = getCachedBook(refMatch.book.slug) ?? [];
    if (targetBookEntries.length === 0) {
      try {
        targetBookEntries = await loadBook(refMatch.book.slug);
      } catch {
        targetBookEntries = [];
      }
    }
    const indexed = targetBookEntries.find((e) => e.chapter === refMatch.chapter);
    return [await buildReferenceHit(refMatch, indexed, lang)];
  }

  // Full-Bible keyword/topic search: loads full search index lazily ONLY when invoked
  let fullIndex: SearchIndexEntry[] = [];
  try {
    fullIndex = await loadFullSearchIndex();
  } catch {
    // Graceful fallback: search whatever books are currently cached if offline/unavailable
    const fallbackEntries: SearchIndexEntry[] = [];
    for (const book of BIBLE_BOOKS) {
      const cached = getCachedBook(book.slug);
      if (cached) fallbackEntries.push(...cached);
    }
    fullIndex = fallbackEntries;
  }

  const topCandidates = scoreEntriesBm25(fullIndex, trimmed, lang)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);

  if (isCjkLang) {
    return (await enrichCjkSearchResults(topCandidates, trimmed, lang)).slice(0, 8);
  }

  return topCandidates.slice(0, 8);
}

export function getCachedChapterBundle(
  bookSlug: string,
  chapter: number,
  lang: SupportedLang
): LoadedChapterBundle | null {
  const key = `${bookSlug}_${chapter}`;
  const cacheKey = `${lang}:${key}`;
  const cached = chapterBundleCache.get(cacheKey);
  if (cached) return cached;

  if (lang !== 'zh') {
    const bookContent = bookContentCache.get(`${lang}:${bookSlug}`);
    const chapterData = bookContent?.chapters?.[String(chapter)];
    if (chapterData?.scripture && chapterData?.devotional && chapterData?.lyrics) {
      const artwork = getChapterArtwork(bookSlug, chapter);
      const bundle: LoadedChapterBundle = {
        scripture: chapterData.scripture,
        devotional: chapterData.devotional,
        lyrics: chapterData.lyrics,
        artwork,
      };
      chapterBundleCache.set(cacheKey, bundle);
      return bundle;
    }
  }

  return null;
}

export async function loadChapterBundle(
  bookSlug: string,
  chapter: number,
  lang: SupportedLang
): Promise<LoadedChapterBundle> {
  const key = `${bookSlug}_${chapter}`;
  const cacheKey = `${lang}:${key}`;
  const cached = getCachedChapterBundle(bookSlug, chapter, lang);
  if (cached) return cached;

  const existingInFlight = chapterBundleInFlight.get(cacheKey);
  if (existingInFlight) return existingInFlight;

  const requestPromise = (async (): Promise<LoadedChapterBundle> => {
    try {
      const bookMeta = getBookBySlug(bookSlug) ?? BIBLE_BOOKS[0];
      const bookName = getBookName(bookMeta, lang);
      const langOpt = getLanguageOption(lang);
      const artwork = getChapterArtwork(bookSlug, chapter);
      const ui = getUiStrings(lang);

      try {
        const sourceLang: SupportedLang = lang === 'zh' ? 'zh-CN' : lang;
        const bookContent = await loadBookContent(bookSlug, sourceLang);
        const chapterData = bookContent?.chapters?.[String(chapter)];
        if (chapterData?.scripture && chapterData?.devotional && chapterData?.lyrics) {
          if (lang === 'zh') {
            await ensureChineseConverter('cn2t');
          }
          const loadedBundle: LoadedChapterBundle =
            lang === 'zh'
              ? convertChapterBundleToTraditional({ ...chapterData, artwork }, bookName)
              : {
                  scripture: chapterData.scripture,
                  devotional: chapterData.devotional,
                  lyrics: chapterData.lyrics,
                  artwork,
                };
          chapterBundleCache.set(cacheKey, loadedBundle);
          return loadedBundle;
        }

        // Legacy fallback ONLY if per-book content file did not exist
        if (bookContent === null && lang !== 'zh') {
          const [bibleRes, devRes, lyricsRes] = await Promise.all([
            fetch(withDataVersion(`/data/bible/${lang}/${key}.json`)),
            fetch(withDataVersion(`/data/devotionals/${lang}/${key}.json`)),
            fetch(withDataVersion(`/data/lyrics/${lang}/${key}.json`)),
          ]);

          if (bibleRes.ok && devRes.ok && lyricsRes.ok) {
            const [scripture, devotional, lyrics] = await Promise.all([
              bibleRes.json() as Promise<ChapterScripture>,
              devRes.json() as Promise<ChapterDevotionalBundle>,
              lyricsRes.json() as Promise<SongLyrics>,
            ]);

            const loadedBundle: LoadedChapterBundle = { scripture, devotional, lyrics, artwork };
            chapterBundleCache.set(cacheKey, loadedBundle);
            return loadedBundle;
          }
        }
      } catch {
        // Fall through to unseeded canonical study sheet
      }

      // Fallback for canonical chapters not yet pre-generated in public/data/
      const ref = `${bookName} ${chapter}`;
      const testamentLabel = bookMeta.testament === 'OT' ? ui.unseeded.otLabel : ui.unseeded.ntLabel;

      const fallbackScripture: ChapterScripture = {
        bookSlug,
        bookName,
        chapter,
        lang,
        translation: langOpt.translationName,
        isPreseeded: false,
        verses: [
          {
            verse: 1,
            text: ui.unseeded.verse1(ref, testamentLabel, bookMeta.chapters),
          },
          {
            verse: 2,
            text: ui.unseeded.verse2(ref, key),
          },
        ],
      };

      const fallbackDevotional: ChapterDevotionalBundle = {
        bookSlug,
        chapter,
        lang,
        reference: ref,
        variants: Object.fromEntries(
          ([1, 3, 5, 10, 15] as DevotionalLength[]).map((len) => [
            String(len),
            {
              length: len,
              title: ui.unseeded.devTitle(ref),
              estimatedMinutes: len,
              historicalBackground: ui.unseeded.historicalBackground(bookName, bookMeta.id, testamentLabel),
              theologicalContext: ui.unseeded.theologicalContext(),
              practicalApplication: ui.unseeded.practicalApplication(ref),
              reflectionPrayer: ui.unseeded.reflectionPrayer(ref),
            },
          ])
        ),
      };

      const fallbackLyrics: SongLyrics = {
        bookSlug,
        chapter,
        lang,
        title: ui.unseeded.songTitle(ref),
        tempoNote: ui.unseeded.tempoNote,
        verse1: ui.unseeded.songVerse1(ref),
        chorus: ui.unseeded.songChorus,
        verse2: ui.unseeded.songVerse2,
        bridge: ui.unseeded.songBridge,
      };

      const fallbackBundle: LoadedChapterBundle = {
        scripture: fallbackScripture,
        devotional: fallbackDevotional,
        lyrics: fallbackLyrics,
        artwork,
      };
      return fallbackBundle;
    } finally {
      chapterBundleInFlight.delete(cacheKey);
    }
  })();

  chapterBundleInFlight.set(cacheKey, requestPromise);
  return requestPromise;
}

export async function precacheBookChapters(
  bookSlug: string,
  lang: SupportedLang
): Promise<number> {
  void requestPersistentStorage();
  const manifest = await loadManifest();
  const bookMeta = getBookBySlug(bookSlug);
  const bookEntry = manifest.books.find((b) => b.bookSlug === bookSlug);
  const chaptersToCache =
    bookEntry && bookEntry.chapters.length > 0 ? bookEntry.chapters : [1];

  await loadBook(bookSlug).catch(() => []);
  await cacheFetchUrl(
    withDataVersion(`/data/books/${encodeURIComponent(bookSlug)}.json`),
    'scripture-books-cache'
  );

  const contentLang: SupportedLang = lang === 'zh' ? 'zh-CN' : lang;
  const bookContent = await loadBookContent(bookSlug, contentLang);
  let cachedCount = 0;

  if (bookContent) {
    if (lang === 'zh') {
      await ensureChineseConverter('cn2t');
    }
    await cacheFetchUrl(
      withDataVersion(`/data/content/${encodeURIComponent(contentLang)}/${encodeURIComponent(bookSlug)}.json`),
      'scripture-data-cache'
    );
    const traditionalBookName = bookMeta ? getBookName(bookMeta, 'zh') : bookSlug;
    for (const [chKey, chData] of Object.entries(bookContent.chapters)) {
      const chNum = Number.parseInt(chKey, 10) || 1;
      const chapterArt = getChapterArtwork(bookSlug, chNum);
      if (lang === 'zh') {
        chapterBundleCache.set(
          `${lang}:${bookSlug}_${chKey}`,
          convertChapterBundleToTraditional({ ...chData, artwork: chapterArt }, traditionalBookName)
        );
      } else {
        chapterBundleCache.set(`${lang}:${bookSlug}_${chKey}`, {
          scripture: chData.scripture,
          devotional: chData.devotional,
          lyrics: chData.lyrics,
          artwork: chapterArt,
        });
      }
      cachedCount += 1;
    }
  } else {
    const BATCH_SIZE = 4;
    for (let i = 0; i < chaptersToCache.length; i += BATCH_SIZE) {
      const batch = chaptersToCache.slice(i, i + BATCH_SIZE);
      const bundles = await Promise.all(
        batch.map((ch) => loadChapterBundle(bookSlug, ch, lang))
      );
      cachedCount += bundles.length;
    }
  }

  // Cache every unique painting across all chapters in the book
  const totalChapters = bookMeta?.chapters ?? chaptersToCache.length;
  const artUrls = new Set<string>();
  for (let ch = 1; ch <= totalChapters; ch++) {
    const art = getChapterArtwork(bookSlug, ch);
    if (art?.url && !art.url.startsWith('data:')) artUrls.add(art.url);
  }

  const uniqueArtUrls = Array.from(artUrls);
  const ART_BATCH = 6;
  for (let i = 0; i < uniqueArtUrls.length; i += ART_BATCH) {
    await Promise.all(
      uniqueArtUrls.slice(i, i + ART_BATCH).map((url) =>
        cacheFetchUrl(url, url.endsWith('.svg') ? 'scripture-data-cache' : 'scripture-artwork-cache')
      )
    );
  }

  return Math.max(1, cachedCount);
}

export async function loadCompleteBookForExport(
  bookSlug: string,
  lang: SupportedLang
): Promise<ChapterScripture[]> {
  const bookMeta = getBookBySlug(bookSlug);
  const totalChapters = bookMeta?.chapters ?? 1;
  const contentLang: SupportedLang = lang === 'zh' ? 'zh-CN' : lang;
  const bookContent = await loadBookContent(bookSlug, contentLang);

  if (bookContent && bookContent.chapters) {
    if (lang === 'zh') {
      await ensureChineseConverter('cn2t');
    }
    const traditionalBookName = bookMeta ? getBookName(bookMeta, 'zh') : bookSlug;
    const chapters: ChapterScripture[] = [];
    for (let ch = 1; ch <= totalChapters; ch++) {
      const chData = bookContent.chapters[String(ch)];
      if (chData?.scripture?.verses?.length) {
        if (lang === 'zh') {
          chapters.push(
            convertChapterBundleToTraditional(chData, traditionalBookName).scripture
          );
        } else {
          chapters.push(chData.scripture);
        }
      } else {
        const loaded = await loadChapterBundle(bookSlug, ch, lang);
        chapters.push(loaded.scripture);
      }
    }
    return chapters;
  }

  const chapters: ChapterScripture[] = [];
  const BATCH_SIZE = 6;
  for (let start = 1; start <= totalChapters; start += BATCH_SIZE) {
    const batchNums: number[] = [];
    for (let ch = start; ch < start + BATCH_SIZE && ch <= totalChapters; ch++) {
      batchNums.push(ch);
    }
    const loaded = await Promise.all(
      batchNums.map((ch) => loadChapterBundle(bookSlug, ch, lang))
    );
    for (const item of loaded) {
      chapters.push(item.scripture);
    }
  }
  return chapters;
}

export const ALL_BOOKS_CACHED_STORAGE_KEY = 'scripture_voice_all_books_cached_v1';

export interface AllBooksCacheStatus {
  cached: boolean;
  includeArtwork: boolean;
  cachedFiles?: number;
}

export function getAllBooksCacheStatus(): AllBooksCacheStatus {
  try {
    const raw = localStorage.getItem(ALL_BOOKS_CACHED_STORAGE_KEY);
    if (!raw) return { cached: false, includeArtwork: false };
    const parsed = JSON.parse(raw) as {
      dataVersion?: string;
      includeArtwork?: boolean;
      cachedFiles?: number;
    };
    if (parsed?.dataVersion !== getDataVersion()) {
      return { cached: false, includeArtwork: false };
    }
    return {
      cached: true,
      includeArtwork: parsed.includeArtwork ?? true,
      cachedFiles: parsed.cachedFiles,
    };
  } catch {
    return { cached: false, includeArtwork: false };
  }
}

export function hasAllBooksCachedForCurrentVersion(): boolean {
  return getAllBooksCacheStatus().cached;
}

async function cacheFetchUrl(url: string, cacheName: string): Promise<boolean> {
  try {
    const res = await fetch(url);
    if (!res.ok) return false;
    if (typeof caches !== 'undefined') {
      const cache = await caches.open(cacheName);
      await cache.put(url, res.clone());
    }
    return true;
  } catch {
    return false;
  }
}

export async function precacheEntireBible(
  langs: SupportedLang[],
  onProgress?: (completed: number, total: number) => void,
  options?: { includeArtwork?: boolean }
): Promise<{ cachedFiles: number; totalFiles: number; includeArtwork: boolean }> {
  void requestPersistentStorage();
  const includeArtwork = options?.includeArtwork ?? true;
  const manifest = await loadManifest();
  const targetLangs = langs.length > 0 ? langs : (['en', 'zh', 'zh-CN'] as SupportedLang[]);
  const contentFetchLangs = Array.from(
    new Set(targetLangs.map((l): SupportedLang => (l === 'zh' ? 'zh-CN' : l)))
  );

  const tasks: Array<{ url: string; cacheName: string }> = [
    { url: withDataVersion('/data/books-manifest.json'), cacheName: 'scripture-books-cache' },
  ];

  if (includeArtwork) {
    const seenArtworkUrls = new Set<string>();
    tasks.push({ url: BIBLE_COVER_ARTWORK.url, cacheName: 'scripture-artwork-cache' });
    seenArtworkUrls.add(BIBLE_COVER_ARTWORK.url);
    for (const art of Object.values(CHAPTER_ARTWORK_MAP)) {
      if (!seenArtworkUrls.has(art.url)) {
        seenArtworkUrls.add(art.url);
        tasks.push({ url: art.url, cacheName: 'scripture-artwork-cache' });
      }
    }
  }

  for (const vid of Object.values(CHAPTER_VIDEO_MAP)) {
    if (includeArtwork) {
      tasks.push({ url: vid.url, cacheName: 'scripture-videos-cache' });
    }
    for (const lang of targetLangs) {
      const subUrl = vid.subtitles[lang];
      if (subUrl) {
        tasks.push({ url: subUrl, cacheName: 'scripture-videos-cache' });
      }
    }
  }

  for (const book of manifest.books) {
    const slug = encodeURIComponent(book.bookSlug);
    tasks.push({
      url: withDataVersion(`/data/books/${slug}.json`),
      cacheName: 'scripture-books-cache',
    });
    for (const lang of contentFetchLangs) {
      tasks.push({
        url: withDataVersion(`/data/content/${encodeURIComponent(lang)}/${slug}.json`),
        cacheName: 'scripture-data-cache',
      });
    }
  }

  const totalFiles = tasks.length;
  let completed = 0;
  let cachedFiles = 0;
  onProgress?.(0, totalFiles);

  const BATCH_SIZE = 6;
  for (let i = 0; i < tasks.length; i += BATCH_SIZE) {
    const batch = tasks.slice(i, i + BATCH_SIZE);
    const results = await Promise.all(batch.map((t) => cacheFetchUrl(t.url, t.cacheName)));
    for (const ok of results) {
      completed += 1;
      if (ok) cachedFiles += 1;
    }
    onProgress?.(completed, totalFiles);
  }

  if (cachedFiles > 0) {
    try {
      localStorage.setItem(
        ALL_BOOKS_CACHED_STORAGE_KEY,
        JSON.stringify({
          cachedAt: Date.now(),
          dataVersion: getDataVersion(),
          langs: targetLangs,
          includeArtwork,
          cachedFiles,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  return { cachedFiles, totalFiles, includeArtwork };
}
