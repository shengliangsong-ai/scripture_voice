import { Converter } from 'opencc-js';
import type {
  BookContentBundle,
  ChapterDevotionalBundle,
  ChapterScripture,
  SongLyrics,
} from '../types/scripture';

let cnToTraditionalFn: ((text: string) => string) | null = null;
let traditionalToCnFn: ((text: string) => string) | null = null;

function getCnToTraditional(): (text: string) => string {
  if (!cnToTraditionalFn) {
    cnToTraditionalFn = Converter({ from: 'cn', to: 't' });
  }
  return cnToTraditionalFn;
}

function getTraditionalToCn(): (text: string) => string {
  if (!traditionalToCnFn) {
    traditionalToCnFn = Converter({ from: 't', to: 'cn' });
  }
  return traditionalToCnFn;
}

export function toTraditionalChinese(text: string): string {
  if (!text) return text;
  return getCnToTraditional()(text);
}

export function toSimplifiedChinese(text: string): string {
  if (!text) return text;
  return getTraditionalToCn()(text);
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
