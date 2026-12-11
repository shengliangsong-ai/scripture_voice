import type {
  BookContentBundle,
  ChapterDevotionalBundle,
  ChapterScripture,
  SongLyrics,
} from '../types/scripture';

type ConverterFn = (text: string) => string;

let cnToTraditionalFn: ConverterFn | null = null;
let traditionalToCnFn: ConverterFn | null = null;
let cn2tPromise: Promise<ConverterFn> | null = null;
let t2cnPromise: Promise<ConverterFn> | null = null;

async function loadCnToTraditional(): Promise<ConverterFn> {
  if (cnToTraditionalFn) return cnToTraditionalFn;
  if (!cn2tPromise) {
    cn2tPromise = import('opencc-js/cn2t')
      .then((mod) => {
        const fn = mod.Converter({ from: 'cn', to: 't' });
        cnToTraditionalFn = fn;
        return fn;
      })
      .catch(() => (text: string) => text);
  }
  return cn2tPromise;
}

async function loadTraditionalToCn(): Promise<ConverterFn> {
  if (traditionalToCnFn) return traditionalToCnFn;
  if (!t2cnPromise) {
    t2cnPromise = import('opencc-js/t2cn')
      .then((mod) => {
        const fn = mod.Converter({ from: 't', to: 'cn' });
        traditionalToCnFn = fn;
        return fn;
      })
      .catch(() => (text: string) => text);
  }
  return t2cnPromise;
}

export async function ensureChineseConverter(
  direction: 'cn2t' | 't2cn' | 'both' = 'both'
): Promise<void> {
  if (direction === 'cn2t') {
    await loadCnToTraditional();
    return;
  }
  if (direction === 't2cn') {
    await loadTraditionalToCn();
    return;
  }
  await Promise.all([loadCnToTraditional(), loadTraditionalToCn()]);
}

export function toTraditionalChinese(text: string): string {
  if (!text) return text;
  return cnToTraditionalFn ? cnToTraditionalFn(text) : text;
}

export function toSimplifiedChinese(text: string): string {
  if (!text) return text;
  return traditionalToCnFn ? traditionalToCnFn(text) : text;
}

export function convertChapterBundleToTraditional(
  source: BookContentBundle['chapters'][string] & {
    artwork?: { url: string; caption: string };
  },
  traditionalBookName: string
): {
  scripture: ChapterScripture;
  devotional: ChapterDevotionalBundle;
  lyrics: SongLyrics;
  artwork?: { url: string; caption: string };
} {
  const ref = `${traditionalBookName} ${source.scripture.chapter}`;

  const scripture: ChapterScripture = {
    ...source.scripture,
    bookName: traditionalBookName,
    lang: 'zh',
    translation: '和合本 (繁體)',
    verses: source.scripture.verses.map((v) => ({
      ...v,
      text: toTraditionalChinese(v.text),
    })),
  };

  const convertedVariants: ChapterDevotionalBundle['variants'] = {};
  for (const [k, variant] of Object.entries(source.devotional.variants)) {
    convertedVariants[k] = {
      ...variant,
      title: toTraditionalChinese(variant.title),
      historicalBackground: toTraditionalChinese(variant.historicalBackground),
      theologicalContext: toTraditionalChinese(variant.theologicalContext),
      practicalApplication: toTraditionalChinese(variant.practicalApplication),
      reflectionPrayer: toTraditionalChinese(variant.reflectionPrayer),
    };
  }

  const devotional: ChapterDevotionalBundle = {
    ...source.devotional,
    lang: 'zh',
    reference: ref,
    variants: convertedVariants,
  };

  const lyrics: SongLyrics = {
    ...source.lyrics,
    lang: 'zh',
    title: toTraditionalChinese(source.lyrics.title),
    tempoNote: toTraditionalChinese(source.lyrics.tempoNote),
    verse1: source.lyrics.verse1.map(toTraditionalChinese),
    chorus: source.lyrics.chorus.map(toTraditionalChinese),
    verse2: source.lyrics.verse2.map(toTraditionalChinese),
    bridge: source.lyrics.bridge.map(toTraditionalChinese),
  };

  return {
    scripture,
    devotional,
    lyrics,
    artwork: source.artwork,
  };
}
