import fs from 'fs';
import path from 'path';
import { BIBLE_BOOKS } from '../src/data/bibleBooks';
import { OT_CHAPTER_ARTWORK_MAP } from '../src/data/otChapterArtwork';
import { MotifId, SVG_MOTIFS, SVG_PALETTES } from '../src/utils/chapterSvgPlate';

interface WeightedRule {
  rx: RegExp;
  weight: number;
}

interface MotifMatcher {
  id: MotifId;
  enRules: WeightedRule[];
  zhTopicRx: RegExp;
  palettes: string[];
}

const MOTIF_MATCHERS: MotifMatcher[] = [
  {
    id: 'temple_sanctuary',
    enRules: [
      { rx: /\b(temple|sanctuary|tabernacle|ark of|lampstand|candlestick|cherubim|incense|holiest|courtyard)\b/gi, weight: 3.5 },
      { rx: /\b(altar|priest|levite|offering|sacrifice)\b/gi, weight: 1.5 },
    ],
    zhTopicRx: /(聖殿|圣殿|約櫃|约柜|聖所|圣所|祭壇|祭坛|獻祭|献祭|會幕|会幕)/,
    palettes: ['dawn_gold', 'crimson_glory', 'royal_sapphire'],
  },
  {
    id: 'crown_throne',
    enRules: [
      { rx: /\b(throne|scepter|crown|coronation|anointed king|royal robe)\b/gi, weight: 4.0 },
      { rx: /\b(anoint|reign|kingdom|palace|majesty)\b/gi, weight: 1.4 },
      { rx: /\b(king)\b/gi, weight: 0.2 },
    ],
    zhTopicRx: /(立王|作王|登基|受膏|寶座|宝座|王位)/,
    palettes: ['royal_sapphire', 'dawn_gold', 'amber_twilight'],
  },
  {
    id: 'shepherd_pasture',
    enRules: [
      { rx: /\b(shepherd|flock|lambs|pastures|green meadow|sheepfold)\b/gi, weight: 4.0 },
      { rx: /\b(sheep|lamb|graze|ewes|cattle|herds)\b/gi, weight: 2.0 },
    ],
    zhTopicRx: /(牧羊|羊群|草場|草场|牧者|受膏為牧)/,
    palettes: ['sage_morning', 'dawn_gold', 'desert_ochre'],
  },
  {
    id: 'harp_psalmody',
    enRules: [
      { rx: /\b(harp|lyre|psaltery|cymbals|trumpet|choir|melody|thanksgiving)\b/gi, weight: 4.0 },
      { rx: /\b(sing|song|praise|rejoice|hallelujah|psalm)\b/gi, weight: 2.2 },
    ],
    zhTopicRx: /(詩歌|诗歌|讚美|赞美|稱頌|称颂|感恩|敬拜|歡呼|欢呼|樂歌|乐歌)/,
    palettes: ['dawn_gold', 'sage_morning', 'royal_sapphire'],
  },
  {
    id: 'sea_storm_water',
    enRules: [
      { rx: /\b(sea|ocean|waves|billows|tempest|mariners|sailors|ship|great fish|floods)\b/gi, weight: 3.8 },
      { rx: /\b(storm|deep waters|streams|fountain|brook|rivers)\b/gi, weight: 1.8 },
    ],
    zhTopicRx: /(大海|風浪|风浪|船|大魚|大鱼|深淵|深渊|溪水|洪水|渡河)/,
    palettes: ['storm_slate', 'nocturne_indigo', 'royal_sapphire'],
  },
  {
    id: 'fire_chariot_prophet',
    enRules: [
      { rx: /\b(whirlwind|chariot of fire|fiery furnace|seraphim|live coal|carmel)\b/gi, weight: 5.0 },
      { rx: /\b(fire|flame|burning|lightning|coals|ashes)\b/gi, weight: 2.0 },
    ],
    zhTopicRx: /(烈火|火窯|火窑|旋風|旋风|升天|迦密山|呼召|異象|异象)/,
    palettes: ['crimson_glory', 'amber_twilight', 'storm_slate'],
  },
  {
    id: 'city_wall_gate',
    enRules: [
      { rx: /\b(walls of jerusalem|rebuild|watchman|rampart|citadel|battlements|city gates)\b/gi, weight: 4.0 },
      { rx: /\b(wall|gate|zion|jerusalem|tower|fortress)\b/gi, weight: 1.1 },
    ],
    zhTopicRx: /(城牆|城墙|城門|城门|耶路撒冷|錫安|锡安|建造|重修)/,
    palettes: ['dawn_gold', 'desert_ochre', 'amber_twilight'],
  },
  {
    id: 'scroll_wisdom',
    enRules: [
      { rx: /\b(wisdom|understanding|proverb|statutes|precepts|commandments|scroll|book of the law|scribe|counsel)\b/gi, weight: 3.4 },
      { rx: /\b(law|knowledge|meditate|instruction|truth|discernment)\b/gi, weight: 1.8 },
    ],
    zhTopicRx: /(智慧|律法|書卷|书卷|教訓|教训|遺訓|遗训|讀律法|读律法|真福)/,
    palettes: ['sage_morning', 'dawn_gold', 'nocturne_indigo'],
  },
  {
    id: 'vineyard_harvest',
    enRules: [
      { rx: /\b(vineyard|winepress|clusters|grapes|wheat harvest|barley|pomegranate|fig tree|olive tree|threshing)\b/gi, weight: 4.2 },
      { rx: /\b(vine|harvest|grain|olive|orchard|fruitful|cedars|blossom)\b/gi, weight: 2.0 },
    ],
    zhTopicRx: /(葡萄園|葡萄园|收割|麥田|麦田|無花果|无花果|橄欖|橄榄|豐收|丰收|禾場|禾场)/,
    palettes: ['sage_morning', 'dawn_gold', 'amber_twilight'],
  },
  {
    id: 'battle_victory',
    enRules: [
      { rx: /\b(sling|philistine|goliath|armor|arrows|chariots|trumpet of battle|victory|besiege)\b/gi, weight: 3.8 },
      { rx: /\b(sword|shield|spear|bow|battle|army|camp|war|slaughter|defeat)\b/gi, weight: 1.5 },
    ],
    zhTopicRx: /(擊敗|击败|得勝|得胜|歌利亞|歌利亚|爭戰|争战|營盤|营盘|圍攻|围攻|拯救)/,
    palettes: ['storm_slate', 'amber_twilight', 'crimson_glory'],
  },
  {
    id: 'wilderness_refuge',
    enRules: [
      { rx: /\b(cave|wilderness|desert|stronghold|crag|refuge|hiding|eagles|rock of my refuge)\b/gi, weight: 3.8 },
      { rx: /\b(rock|cliff|barren|wasteland|escape|flee)\b/gi, weight: 1.6 },
    ],
    zhTopicRx: /(曠野|旷野|山洞|避難|避难|逃避|磐石|安穩|安稳|庇護|庇护|逃亡)/,
    palettes: ['desert_ochre', 'amber_twilight', 'storm_slate'],
  },
  {
    id: 'stars_night_heaven',
    enRules: [
      { rx: /\b(stars|firmament|pleiades|orion|moon|constellations|night watches|heavens declare)\b/gi, weight: 4.2 },
      { rx: /\b(heavens|sky|night|dream|midnight|dawn)\b/gi, weight: 1.5 },
    ],
    zhTopicRx: /(星辰|星空|晚禱|晚祷|夢|梦|夜|榮耀|荣耀|天穹|晨禱|晨祷)/,
    palettes: ['nocturne_indigo', 'royal_sapphire'],
  },
  {
    id: 'lament_mourning',
    enRules: [
      { rx: /\b(weep|weeping|tears|mourn|lamentation|sackcloth|ashes|desolate|brokenhearted|depths)\b/gi, weight: 4.0 },
      { rx: /\b(cry|sorrow|anguish|affliction|grief|repent|confess)\b/gi, weight: 1.8 },
    ],
    zhTopicRx: /(哀歌|哀悼|哭|死訊|死讯|悔改|患難|患难|求助|悲傷|悲伤|禁食)/,
    palettes: ['nocturne_indigo', 'storm_slate', 'amber_twilight'],
  },
  {
    id: 'lion_wild_beasts',
    enRules: [
      { rx: /\b(lions’ den|den of lions|lions|leopard|roaring lion|hart|deer|wild beasts)\b/gi, weight: 4.8 },
      { rx: /\b(lion|bear|beast|deer)\b/gi, weight: 2.0 },
    ],
    zhTopicRx: /(獅子|狮子|野獸|野兽|鹿)/,
    palettes: ['nocturne_indigo', 'amber_twilight', 'desert_ochre'],
  },
  {
    id: 'rainbow_glory_vision',
    enRules: [
      { rx: /\b(sapphire|beryl|living creatures|wheels within|glory of the lord|emerald|amber|rainbow)\b/gi, weight: 4.8 },
      { rx: /\b(vision|glory|cherubim|clouds)\b/gi, weight: 1.5 },
    ],
    zhTopicRx: /(基路伯|四活物|寶座異象|宝座异象|榮光|荣光)/,
    palettes: ['royal_sapphire', 'crimson_glory', 'dawn_gold'],
  },
  {
    id: 'marriage_beloved',
    enRules: [
      { rx: /\b(beloved|lily|lilies|rose of sharon|myrrh|frankincense|spices|doves|bride|bridegroom)\b/gi, weight: 4.6 },
      { rx: /\b(garden|perfume|nectar|love)\b/gi, weight: 1.8 },
    ],
    zhTopicRx: /(佳偶|良人|百合|新婦|新妇|恩愛|恩爱|王后)/,
    palettes: ['sage_morning', 'dawn_gold', 'crimson_glory'],
  },
  {
    id: 'banquet_feast',
    enRules: [
      { rx: /\b(banquet|feast|royal wine|goblet|table of the king|feasting)\b/gi, weight: 4.4 },
      { rx: /\b(cup|wine|table|bread|loaves|feast)\b/gi, weight: 1.7 },
    ],
    zhTopicRx: /(筵席|宴會|宴会|普珥|款待|設宴|设宴)/,
    palettes: ['royal_sapphire', 'amber_twilight', 'crimson_glory'],
  },
  {
    id: 'covenant_renewal',
    enRules: [
      { rx: /\b(new covenant|dry bones|sun of righteousness|heal|spring rain|living waters|everlasting peace|restore)\b/gi, weight: 4.4 },
      { rx: /\b(covenant|mercy|peace|promise|branch|blessing)\b/gi, weight: 1.7 },
    ],
    zhTopicRx: /(和平|平安|復興|复兴|恩約|恩约|枯骨|新約|新约|應許|应许|公義日頭|公义日头)/,
    palettes: ['sage_morning', 'dawn_gold', 'storm_slate'],
  },
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickMotif(bookSlug: string, chapter: number, fullText: string, topicHint: string): MotifMatcher {
  const key = `${bookSlug}_${chapter}`;
  const byId = (id: MotifId) => MOTIF_MATCHERS.find((m) => m.id === id)!;

  if (bookSlug === 'songofsolomon') return byId('marriage_beloved');
  if (bookSlug === 'lamentations') return byId('lament_mourning');
  if (key === '1kings_18' || key === '2kings_2' || key === 'isaiah_6' || key === 'daniel_3') {
    return byId('fire_chariot_prophet');
  }
  if (key === 'ezekiel_1' || key === 'ezekiel_10') return byId('rainbow_glory_vision');
  if (key === 'zechariah_4' || key === '2samuel_6' || key === '1kings_8') return byId('temple_sanctuary');
  if (key === 'daniel_6') return byId('lion_wild_beasts');
  if (key === 'jonah_1' || key === 'jonah_2') return byId('sea_storm_water');
  if (key === 'malachi_4' || key === 'ezekiel_37' || key === 'jeremiah_31' || key === 'isaiah_11') {
    return byId('covenant_renewal');
  }
  if (key === '1samuel_16' || key === 'ezekiel_34') return byId('shepherd_pasture');
  if (key === '1samuel_17') return byId('battle_victory');
  if (key === '2samuel_1') return byId('lament_mourning');
  if (key === '1kings_3' || key === 'psalm_1' || key === 'psalm_19' || key === 'psalm_119') {
    return byId('scroll_wisdom');
  }

  let best = MOTIF_MATCHERS[0];
  let bestScore = -1;

  for (const spec of MOTIF_MATCHERS) {
    let score = 0;
    for (const rule of spec.enRules) {
      const matches = fullText.match(rule.rx);
      if (matches) score += Math.sqrt(matches.length) * rule.weight;
    }
    if (topicHint && spec.zhTopicRx.test(topicHint)) score += 9;

    if (bookSlug === 'proverbs' && spec.id === 'scroll_wisdom') score += 5;
    if (bookSlug === 'ecclesiastes' && (spec.id === 'scroll_wisdom' || spec.id === 'stars_night_heaven')) score += 3;
    if (bookSlug === 'nehemiah' && spec.id === 'city_wall_gate') score += 4;
    if (bookSlug === 'esther' && (spec.id === 'banquet_feast' || spec.id === 'crown_throne')) score += 4;
    if (bookSlug === 'job' && (spec.id === 'stars_night_heaven' || spec.id === 'lament_mourning' || spec.id === 'wilderness_refuge')) score += 2.5;

    if (score > bestScore) {
      bestScore = score;
      best = spec;
    }
  }

  if (bestScore < 2.2) {
    return MOTIF_MATCHERS[hashString(key) % MOTIF_MATCHERS.length];
  }
  return best;
}

function main() {
  const paletteIndexById = new Map(SVG_PALETTES.map((p, idx) => [p.id, idx]));
  const motifIndexById = new Map(SVG_MOTIFS.map((m, idx) => [m.id, idx]));

  type EntryTuple = [motifIdx: number, paletteIdx: number, topicTw?: string, topicCn?: string];
  const meta: Record<string, EntryTuple> = {};
  const bookNames: Record<string, [en: string, tw: string, cn: string]> = {};
  let total = 0;

  for (const book of BIBLE_BOOKS) {
    if (book.testament !== 'OT') continue;

    const bookJsonPath = path.resolve(process.cwd(), `public/data/books/${book.slug}.json`);
    const contentEnPath = path.resolve(process.cwd(), `public/data/content/en/${book.slug}.json`);
    const bookEntries = fs.existsSync(bookJsonPath)
      ? (JSON.parse(fs.readFileSync(bookJsonPath, 'utf8')) as Array<{ chapter: number; topics?: string[] }>)
      : [];
    const contentEn = fs.existsSync(contentEnPath)
      ? (JSON.parse(fs.readFileSync(contentEnPath, 'utf8')) as {
          chapters: Record<string, { scripture?: { verses?: Array<{ text: string }> } }>;
        })
      : { chapters: {} };

    let hasAny = false;
    for (let ch = 1; ch <= book.chapters; ch++) {
      const key = `${book.slug}_${ch}`;
      if (OT_CHAPTER_ARTWORK_MAP[key] || key === 'genesis_1' || key === 'psalm_23') continue;

      hasAny = true;
      const chContent = contentEn.chapters[String(ch)];
      const fullText = chContent?.scripture?.verses?.map((v) => v.text).join(' ') ?? '';
      const entry = bookEntries.find((e) => e.chapter === ch);
      const topics = entry?.topics ?? [];
      const topicTw = topics.length >= 7 ? topics[6] : '';
      const topicCn = topics.length >= 8 ? topics[7] : topicTw;

      const motif = pickMotif(book.slug, ch, fullText, `${topicTw} ${topicCn}`);
      const paletteId = motif.palettes[(ch + book.id) % motif.palettes.length];

      const motifIdx = motifIndexById.get(motif.id) ?? 0;
      const paletteIdx = paletteIndexById.get(paletteId) ?? 0;

      if (topicTw) {
        meta[key] = topicCn && topicCn !== topicTw
          ? [motifIdx, paletteIdx, topicTw, topicCn]
          : [motifIdx, paletteIdx, topicTw];
      } else {
        meta[key] = [motifIdx, paletteIdx];
      }
      total += 1;
    }

    if (hasAny) {
      bookNames[book.slug] = [book.englishName, book.names.zh, book.names['zh-CN']];
    }
  }

  const tsOutPath = path.resolve(process.cwd(), 'src/data/otChapterSvgFallback.ts');
  const fileContent = `import { SVG_MOTIFS } from '../utils/chapterSvgPlate';

// Compact content-based SVG plate metadata for un-painted OT chapters (${total} chapters, rendered client-side with zero extra asset files).
export type OtSvgChapterTuple = [motifIdx: number, paletteIdx: number, topicTw?: string, topicCn?: string];

const OT_SVG_BOOK_NAMES: Record<string, [en: string, tw: string, cn: string]> = ${JSON.stringify(bookNames)};

export const OT_SVG_CHAPTER_META: Record<string, OtSvgChapterTuple> = ${JSON.stringify(meta)};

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
  OT_SVG_CAPTIONS_EN[key] = \`Classical Study Plate — \${motif.enLabel} (\${enBook} \${ch})\`;
  OT_SVG_CAPTIONS_ZH_TW[key] = topicTw
    ? \`典藏研經圖版 — \${topicTw} · \${motif.twLabel}（\${twBook} \${ch}）\`
    : \`典藏研經圖版 — \${motif.twLabel}（\${twBook} \${ch}）\`;
  OT_SVG_CAPTIONS_ZH_CN[key] = resolvedCnTopic
    ? \`典藏研经图版 — \${resolvedCnTopic} · \${motif.cnLabel}（\${cnBook} \${ch}）\`
    : \`典藏研经图版 — \${motif.cnLabel}（\${cnBook} \${ch}）\`;
}
`;
  fs.writeFileSync(tsOutPath, fileContent, 'utf8');
  console.log(`Generated compact SVG metadata for ${total} OT chapters (${Math.round(Buffer.byteLength(fileContent) / 1024)} KB)`);
}

main();
