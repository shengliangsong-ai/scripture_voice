import { SVG_MOTIFS } from '../utils/chapterSvgPlate';

// Compact content-based SVG plate metadata for un-painted OT chapters (365 chapters, rendered client-side with zero extra asset files).
export type OtSvgChapterTuple = [motifIdx: number, paletteIdx: number, topicTw?: string, topicCn?: string];

const OT_SVG_BOOK_NAMES: Record<string, [en: string, tw: string, cn: string]> = {"2kings":["2 Kings","列王紀下","列王纪下"],"1chronicles":["1 Chronicles","歷代志上","历代志上"],"2chronicles":["2 Chronicles","歷代志下","历代志下"],"ezra":["Ezra","以斯拉記","以斯拉记"],"nehemiah":["Nehemiah","尼希米記","尼希米记"],"esther":["Esther","以斯帖記","以斯帖记"],"job":["Job","約伯記","约伯记"],"psalm":["Psalms","詩篇","诗篇"],"proverbs":["Proverbs","箴言","箴言"],"ecclesiastes":["Ecclesiastes","傳道書","传道书"],"songofsolomon":["Song of Solomon","雅歌","雅歌"],"isaiah":["Isaiah","以賽亞書","以赛亚书"],"jeremiah":["Jeremiah","耶利米書","耶利米书"],"lamentations":["Lamentations","耶利米哀歌","耶利米哀歌"],"ezekiel":["Ezekiel","以西結書","以西结书"],"daniel":["Daniel","但以理書","但以理书"],"hosea":["Hosea","何西阿書","何西阿书"],"joel":["Joel","約珥書","约珥书"],"amos":["Amos","阿摩司書","阿摩司书"],"obadiah":["Obadiah","俄巴底亞書","俄巴底亚书"],"jonah":["Jonah","約拿書","约拿书"],"micah":["Micah","彌迦書","弥迦书"],"nahum":["Nahum","那鴻書","那鸿书"],"habakkuk":["Habakkuk","哈巴谷書","哈巴谷书"],"zephaniah":["Zephaniah","西番雅書","西番雅书"],"haggai":["Haggai","哈該書","哈该书"],"zechariah":["Zechariah","撒迦利亞書","撒迦利亚书"],"malachi":["Malachi","瑪拉基書","玛拉基书"]};

export const OT_SVG_CHAPTER_META: Record<string, OtSvgChapterTuple> = {};

export const OT_SVG_CAPTIONS_EN: Record<string, string> = {};
export const OT_SVG_CAPTIONS_ZH_TW: Record<string, string> = {};
export const OT_SVG_CAPTIONS_ZH_CN: Record<string, string> = {};

for (const [key, [motifIdx, , topicTw, topicCn]] of Object.entries(OT_SVG_CHAPTER_META)) {
  const sep = key.lastIndexOf('_');
  const slug = key.slice(0, sep);
  const ch = key.slice(sep + 1);
  const names = OT_SVG_BOOK_NAMES[slug];
  const motif = SVG_MOTIFS[motifIdx] ?? SVG_MOTIFS[0];
  if (!names) continue;
  const [enBook, twBook, cnBook] = names;
  const resolvedCnTopic = topicCn ?? topicTw;
  OT_SVG_CAPTIONS_EN[key] = `Classical Study Plate — ${motif.enLabel} (${enBook} ${ch})`;
  OT_SVG_CAPTIONS_ZH_TW[key] = topicTw
    ? `典藏研經圖版 — ${topicTw} · ${motif.twLabel}（${twBook} ${ch}）`
    : `典藏研經圖版 — ${motif.twLabel}（${twBook} ${ch}）`;
  OT_SVG_CAPTIONS_ZH_CN[key] = resolvedCnTopic
    ? `典藏研经图版 — ${resolvedCnTopic} · ${motif.cnLabel}（${cnBook} ${ch}）`
    : `典藏研经图版 — ${motif.cnLabel}（${cnBook} ${ch}）`;
}
