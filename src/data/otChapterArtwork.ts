export const OT_CHAPTER_ARTWORK_MAP: Record<string, { url: string; caption: string }> = {
  genesis_2: {
    url: '/src/assets/images/genesis_two_eden_1796360792304.jpg',
    caption: 'Classical Study — Morning Mist Over Eden Garden, Four Flowing Rivers & Blossoming Tree of Life (Genesis 2)',
  },
  genesis_3: {
    url: '/src/assets/images/genesis_three_promise_1796360793471.jpg',
    caption: 'Classical Study — Amber Twilight Outside Eden Gate, Folded Coat of Skins & Young Olive Shoot of Promise (Genesis 3)',
  },
};

export const OT_CAPTIONS_EN: Record<string, string> = Object.fromEntries(
  Object.entries(OT_CHAPTER_ARTWORK_MAP).map(([key, val]) => [key, val.caption])
);

export const OT_CAPTIONS_ZH_TW: Record<string, string> = {
  genesis_2: '古典油畫研經圖版 — 伊甸晨霧升騰、四道清泉分流與盛開的生命樹（創世記 2）',
  genesis_3: '古典油畫研經圖版 — 伊甸園門外暮光長影、柔暖皮衣與石縫抽芽的應許橄欖枝（創世記 3）',
};

export const OT_CAPTIONS_ZH_CN: Record<string, string> = {
  genesis_2: '古典油画研经图版 — 伊甸晨雾升腾、四道清泉分流与盛开的生命树（创世记 2）',
  genesis_3: '古典油画研经图版 — 伊甸园门外暮光长影、柔暖皮衣与石缝抽芽的应许橄榄枝（创世记 3）',
};
