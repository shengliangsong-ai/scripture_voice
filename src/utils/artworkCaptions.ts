import { useEffect, useState } from 'react';
import { SupportedLang } from '../types/scripture';

type CaptionLocaleKey = 'en' | 'zh' | 'zh-CN';

const FLAGSHIP_CAPTIONS: Record<CaptionLocaleKey, Record<string, string>> = {
  en: {
    genesis_1: 'Classical Study — First Light Over the Deep (Genesis 1)',
    psalm_23: 'Classical Study — Pastures Beside Still Waters (Psalm 23)',
    '1corinthians_13': 'Classical Study — Sanctuary Lamps & Olive Branch (1 Corinthians 13)',
    john_3: 'Classical Study — Lantern in the Courtyard at Night (John 3)',
  },
  zh: {
    genesis_1: '古典油畫研經圖版 — 深淵上的第一道光（創世記 1）',
    psalm_23: '古典油畫研經圖版 — 可安歇的水邊青草地（詩篇 23）',
    '1corinthians_13': '古典油畫研經圖版 — 聖所油燈與橄欖枝（哥林多前書 13）',
    john_3: '古典油畫研經圖版 — 夜色庭院中的燈火（約翰福音 3）',
  },
  'zh-CN': {
    genesis_1: '古典油画研经图版 — 深渊上的第一道光（创世记 1）',
    psalm_23: '古典油画研经图版 — 可安歇的水边青草地（诗篇 23）',
    '1corinthians_13': '古典油画研经图版 — 圣所油灯与橄榄枝（哥林多前书 13）',
    john_3: '古典油画研经图版 — 夜色庭院中的灯火（约翰福音 3）',
  },
};

function normalizeCaptionLocale(lang: SupportedLang): CaptionLocaleKey {
  if (lang === 'zh' || lang === 'zh-CN') return lang;
  return 'en';
}

const captionCache = new Map<CaptionLocaleKey, Record<string, string>>();
const inFlightLoads = new Map<CaptionLocaleKey, Promise<Record<string, string>>>();

export async function loadArtworkCaptions(
  lang: SupportedLang
): Promise<Record<string, string>> {
  const key = normalizeCaptionLocale(lang);
  const cached = captionCache.get(key);
  if (cached) return cached;

  const existing = inFlightLoads.get(key);
  if (existing) return existing;

  const loadPromise: Promise<Record<string, string>> = (
    key === 'zh'
      ? Promise.all([
          import('../data/otChapterCaptionsTw'),
          import('../data/ntChapterArtwork'),
        ]).then(([otTw, ntArt]) => ({
          ...otTw.OT_CAPTIONS_ZH_TW,
          ...ntArt.NT_CAPTIONS_ZH_TW,
          ...FLAGSHIP_CAPTIONS.zh,
        }))
      : key === 'zh-CN'
        ? Promise.all([
            import('../data/otChapterCaptionsCn'),
            import('../data/ntChapterArtwork'),
          ]).then(([otCn, ntArt]) => ({
            ...otCn.OT_CAPTIONS_ZH_CN,
            ...ntArt.NT_CAPTIONS_ZH_CN,
            ...FLAGSHIP_CAPTIONS['zh-CN'],
          }))
        : Promise.all([
            import('../data/otChapterArtwork'),
            import('../data/ntChapterArtwork'),
          ]).then(([otArt, ntArt]) => ({
            ...otArt.OT_CAPTIONS_EN,
            ...ntArt.NT_CAPTIONS_EN,
            ...FLAGSHIP_CAPTIONS.en,
          }))
  )
    .then((merged) => {
      captionCache.set(key, merged);
      return merged;
    })
    .finally(() => {
      inFlightLoads.delete(key);
    });

  inFlightLoads.set(key, loadPromise);
  return loadPromise;
}

export function getCachedArtworkCaptions(lang: SupportedLang): Record<string, string> {
  const key = normalizeCaptionLocale(lang);
  return captionCache.get(key) ?? FLAGSHIP_CAPTIONS[key];
}

export function useArtworkCaptions(lang: SupportedLang): Record<string, string> {
  const [captions, setCaptions] = useState<Record<string, string>>(() =>
    getCachedArtworkCaptions(lang)
  );

  useEffect(() => {
    let cancelled = false;
    setCaptions(getCachedArtworkCaptions(lang));
    void loadArtworkCaptions(lang).then((loaded) => {
      if (!cancelled) {
        setCaptions(loaded);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [lang]);

  return captions;
}
