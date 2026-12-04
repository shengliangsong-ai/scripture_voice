export const OT_CHAPTER_ARTWORK_MAP: Record<string, { url: string; caption: string }> = {
  genesis_2: {
    url: '/src/assets/images/genesis_two_eden_1796360792304.jpg',
    caption: 'Classical Study — Morning Mist Over Eden Garden, Four Flowing Rivers & Blossoming Tree of Life (Genesis 2)',
  },
  genesis_3: {
    url: '/src/assets/images/genesis_three_promise_1796360793471.jpg',
    caption: 'Classical Study — Amber Twilight Outside Eden Gate, Folded Coat of Skins & Young Olive Shoot of Promise (Genesis 3)',
  },
  genesis_4: {
    url: '/src/assets/images/genesis_four_altar_1796363023746.jpg',
    caption: 'Classical Study — Uncut Fieldstone Altar, Shepherd Crook, White Fleece & Rising Smoke at Dawn (Genesis 4)',
  },
  genesis_5: {
    url: '/src/assets/images/genesis_five_generations_1796363024815.jpg',
    caption: 'Classical Study — Ancient Cedar, Mossy Pillars & Nine Dawn Sunbeams Along the Valley Path (Genesis 5)',
  },
  genesis_6: {
    url: '/src/assets/images/genesis_six_timber_1796363024976.jpg',
    caption: 'Classical Study — Gopher-Wood Ark Hull Under Construction, Lantern Bench & Gathering Clouds (Genesis 6)',
  },
  genesis_7: {
    url: '/src/assets/images/genesis_seven_waters_1796363025343.jpg',
    caption: 'Classical Study — Cypress Ark Floating Steadfastly Across Deep Waters Under Celestial Light (Genesis 7)',
  },
  genesis_8: {
    url: '/src/assets/images/genesis_eight_dove_1796363026186.jpg',
    caption: 'Classical Study — White Dove Bearing Fresh Olive Twig Over Mount Ararat & Receding Waters (Genesis 8)',
  },
  genesis_9: {
    url: '/src/assets/images/genesis_nine_rainbow_1796363027243.jpg',
    caption: 'Classical Study — Covenant Rainbow Arching Over Limestone Altar of Thanksgiving & Verdant Valley (Genesis 9)',
  },
};

export const OT_CAPTIONS_EN: Record<string, string> = Object.fromEntries(
  Object.entries(OT_CHAPTER_ARTWORK_MAP).map(([key, val]) => [key, val.caption])
);

export const OT_CAPTIONS_ZH_TW: Record<string, string> = {
  genesis_2: '古典油畫研經圖版 — 伊甸晨霧升騰、四道清泉分流與盛開的生命樹（創世記 2）',
  genesis_3: '古典油畫研經圖版 — 伊甸園門外暮光長影、柔暖皮衣與石縫抽芽的應許橄欖枝（創世記 3）',
  genesis_4: '古典油畫研經圖版 — 原石祭壇、牧羊杖、素白羊毛與清晨冉冉升起的馨香煙雲（創世記 4）',
  genesis_5: '古典油畫研經圖版 — 古老香柏木、青苔石柱與山谷清道上照耀世代的晨曦天光（創世記 5）',
  genesis_6: '古典油畫研經圖版 — 歌斐木方舟巨骨造建、溫暖工坊提燈與漸聚天際的風雲（創世記 6）',
  genesis_7: '古典油畫研經圖版 — 巍然航行於浩瀚深水之上的方舟與破雲降下的銀金天光（創世記 7）',
  genesis_8: '古典油畫研經圖版 — 銜著青翠新橄欖枝的白鴿飛越亞拉臘山嶺與漸退的鏡面靜水（創世記 8）',
  genesis_9: '古典油畫研經圖版 — 橫跨澄明晨空的立約彩虹、感恩石壇與重煥生機的青翠山谷（創世記 9）',
};

export const OT_CAPTIONS_ZH_CN: Record<string, string> = {
  genesis_2: '古典油画研经图版 — 伊甸晨雾升腾、四道清泉分流与盛开的生命树（创世记 2）',
  genesis_3: '古典油画研经图版 — 伊甸园门外暮光长影、柔暖皮衣与石缝抽芽的应许橄榄枝（创世记 3）',
  genesis_4: '古典油画研经图版 — 原石祭坛、牧羊杖、素白羊毛与清晨冉冉升起的馨香烟云（创世记 4）',
  genesis_5: '古典油画研经图版 — 古老香柏木、青苔石柱与山谷清道上照耀世代的晨曦天光（创世记 5）',
  genesis_6: '古典油画研经图版 — 歌斐木方舟巨骨造建、温暖工坊提灯与渐聚天际的风云（创世记 6）',
  genesis_7: '古典油画研经图版 — 巍然航行于浩瀚深水之上的方舟与破云降下的银金天光（创世记 7）',
  genesis_8: '古典油画研经图版 — 衔着青翠新橄榄枝的白鸽飞越亚拉腊山岭与渐退的镜面静水（创世记 8）',
  genesis_9: '古典油画研经图版 — 横跨澄明晨空的立约彩虹、感恩石坛与重焕生机的青翠山谷（创世记 9）',
};
