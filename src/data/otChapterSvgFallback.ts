import { SVG_MOTIFS } from '../utils/chapterSvgPlate';

// Compact content-based SVG plate metadata for un-painted OT chapters (365 chapters, rendered client-side with zero extra asset files).
export type OtSvgChapterTuple = [motifIdx: number, paletteIdx: number, topicTw?: string, topicCn?: string];

const OT_SVG_BOOK_NAMES: Record<string, [en: string, tw: string, cn: string]> = {"2kings":["2 Kings","列王紀下","列王纪下"],"1chronicles":["1 Chronicles","歷代志上","历代志上"],"2chronicles":["2 Chronicles","歷代志下","历代志下"],"ezra":["Ezra","以斯拉記","以斯拉记"],"nehemiah":["Nehemiah","尼希米記","尼希米记"],"esther":["Esther","以斯帖記","以斯帖记"],"job":["Job","約伯記","约伯记"],"psalm":["Psalms","詩篇","诗篇"],"proverbs":["Proverbs","箴言","箴言"],"ecclesiastes":["Ecclesiastes","傳道書","传道书"],"songofsolomon":["Song of Solomon","雅歌","雅歌"],"isaiah":["Isaiah","以賽亞書","以赛亚书"],"jeremiah":["Jeremiah","耶利米書","耶利米书"],"lamentations":["Lamentations","耶利米哀歌","耶利米哀歌"],"ezekiel":["Ezekiel","以西結書","以西结书"],"daniel":["Daniel","但以理書","但以理书"],"hosea":["Hosea","何西阿書","何西阿书"],"joel":["Joel","約珥書","约珥书"],"amos":["Amos","阿摩司書","阿摩司书"],"obadiah":["Obadiah","俄巴底亞書","俄巴底亚书"],"jonah":["Jonah","約拿書","约拿书"],"micah":["Micah","彌迦書","弥迦书"],"nahum":["Nahum","那鴻書","那鸿书"],"habakkuk":["Habakkuk","哈巴谷書","哈巴谷书"],"zephaniah":["Zephaniah","西番雅書","西番雅书"],"haggai":["Haggai","哈該書","哈该书"],"zechariah":["Zechariah","撒迦利亞書","撒迦利亚书"],"malachi":["Malachi","瑪拉基書","玛拉基书"]};

export const OT_SVG_CHAPTER_META: Record<string, OtSvgChapterTuple> = {"hosea_9":[8,0,"何西阿宣布以色列受懲罰","何西阿宣布以色列受惩罚"],"hosea_10":[12,2,"上帝審判以色列","神审判以色列"],"hosea_11":[0,0,"憐愛叛民","怜爱叛民"],"hosea_12":[16,2,"其他的判詞","其他的判词"],"hosea_13":[13,6,"以色列最後的審判","以色列最后的审判"],"hosea_14":[8,1,"何西阿勸告以色列人","何西阿劝告以色列人"],"joel_1":[12,3,"百姓因收成受損壞而悲傷","百姓因收成受损坏而悲伤"],"joel_2":[11,7,"以蝗蟲為耶和華日子的警告","以蝗虫为耶和华日子的警告"],"joel_3":[11,3,"上帝要審判萬民","神要审判万民"],"amos_1":[5,2,"上帝審判以色列的鄰國","神审判以色列的邻国"],"amos_2":[10,4,"－摩押","—摩押"],"amos_3":[2,1,"先知的任務","先知的任务"],"amos_4":[3,1,"以色列的失敗","以色列的失败"],"amos_5":[12,2,"呼籲以色列人悔改","呼吁以色列人悔改"],"amos_6":[3,0,"以色列的毀滅","以色列的毁灭"],"amos_7":[5,2,"蝗蟲的異象","蝗虫的异象"],"amos_8":[5,4,"一筐水果的異象","一筐水果的异象"],"amos_9":[8,1,"耶和華的審判","耶和华的审判"],"obadiah_1":[11,3,"以東受罰的原因","以东受罚的原因"],"jonah_1":[4,4,"約拿違背耶和華","约拿违背耶和华"],"jonah_2":[4,3,"約拿的禱告","约拿的祷告"],"jonah_3":[12,2,"約拿順服耶和華","约拿顺服耶和华"],"jonah_4":[8,1,"約拿的忿怒和上帝的憐憫","约拿的忿怒和 神的怜悯"],"micah_1":[12,4,"為撒馬利亞和耶路撒冷唱哀歌","为撒马利亚和耶路撒冷唱哀歌"],"micah_2":[2,6,"欺壓者的命運","欺压者的命运"],"micah_3":[0,0,"彌迦斥責以色列的領袖","弥迦斥责以色列的领袖"],"micah_4":[1,0,"耶和華作王，天下太平","耶和华作王，天下太平"],"micah_5":[17,4,"上帝應許一位掌權者出於伯利恆","神应许一位掌权者出于伯利恒"],"micah_6":[7,1,"耶和華譴責以色列","耶和华谴责以色列"],"micah_7":[4,3,"以色列人的腐敗","以色列人的腐败"],"nahum_1":[5,4,"耶和華向尼尼微發怒","耶和华向尼尼微发怒"],"nahum_2":[13,3,"尼尼微的傾覆","尼尼微的倾覆"],"nahum_3":[4,3],"habakkuk_1":[10,6,"哈巴谷為不公平而訴苦","哈巴谷为不公平而诉苦"],"habakkuk_2":[7,0,"耶和華回答哈巴谷","耶和华回答哈巴谷"],"habakkuk_3":[4,7,"哈巴谷的祈禱","哈巴谷的祈祷"],"zephaniah_1":[6,6,"耶和華審判的日子","耶和华审判的日子"],"zephaniah_2":[12,2,"呼籲百姓悔改","呼吁百姓悔改"],"zephaniah_3":[6,0,"耶路撒冷的罪惡和救贖","耶路撒冷的罪恶和救赎"],"haggai_1":[0,7,"耶和華命令重建聖殿","耶和华命令重建圣殿"],"haggai_2":[11,7,"新殿的榮耀","新殿的荣耀"],"zechariah_1":[6,0,"耶和華呼喚子民歸向他","耶和华呼唤子民归向他"],"zechariah_2":[5,2,"準繩的異象","准绳的异象"],"zechariah_3":[5,4,"大祭司的異象","大祭司的异象"],"zechariah_4":[0,0,"金燈臺的異象","金灯台的异象"],"zechariah_5":[5,2,"飛卷的異象","飞卷的异象"],"zechariah_6":[0,7,"馬車的異象","马车的异象"],"zechariah_7":[12,3,"譴責不誠懇的禁食","谴责不诚恳的禁食"],"zechariah_8":[17,0,"耶和華應許復興耶路撒冷","耶和华应许复兴耶路撒冷"],"zechariah_9":[9,5,"審判鄰國","审判邻国"],"zechariah_10":[17,1,"耶和華應許解救","耶和华应许解救"],"zechariah_11":[2,0,"暴君的沒落","暴君的没落"],"zechariah_12":[6,2,"耶路撒冷將蒙拯救","耶路撒冷将蒙拯救"],"zechariah_13":[2,1,"牧人被殺","牧人被杀"],"zechariah_14":[6,6,"耶路撒冷和列國","耶路撒冷和列国"],"malachi_1":[0,5,"耶和華愛以色列","耶和华爱以色列"],"malachi_2":[12,2,"百姓對上帝不忠","百姓对 神不忠"],"malachi_3":[0,0,"十分之一捐獻","十分之一捐献"],"malachi_4":[17,0,"耶和華的日子臨近","耶和华的日子临近"]};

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
