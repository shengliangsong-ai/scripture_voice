export type MotifId =
  | 'crown_throne'
  | 'temple_sanctuary'
  | 'shepherd_pasture'
  | 'harp_psalmody'
  | 'sea_storm_water'
  | 'fire_chariot_prophet'
  | 'city_wall_gate'
  | 'scroll_wisdom'
  | 'vineyard_harvest'
  | 'battle_victory'
  | 'wilderness_refuge'
  | 'stars_night_heaven'
  | 'lament_mourning'
  | 'lion_wild_beasts'
  | 'rainbow_glory_vision'
  | 'marriage_beloved'
  | 'banquet_feast'
  | 'covenant_renewal';

export interface SvgPalette {
  id: string;
  skyTop: string;
  skyMid: string;
  skyBot: string;
  sunColor: string;
  rayColor: string;
  ridgeFar: string;
  ridgeMid: string;
  ridgeNear: string;
  groundFill: string;
  accentGold: string;
  accentWarm: string;
  accentCool: string;
  fgSilhouette: string;
  darkTone: string;
  isNight?: boolean;
}

export interface SvgMotifInfo {
  id: MotifId;
  enLabel: string;
  twLabel: string;
  cnLabel: string;
}

export const SVG_PALETTES: SvgPalette[] = [
  {
    id: 'dawn_gold',
    skyTop: '#2B3A4E',
    skyMid: '#B97848',
    skyBot: '#F2CA8A',
    sunColor: '#FFF3D1',
    rayColor: '#FDE4A6',
    ridgeFar: '#6C5E6B',
    ridgeMid: '#4C4148',
    ridgeNear: '#2E2627',
    groundFill: '#3B3027',
    accentGold: '#E6B85C',
    accentWarm: '#C97A42',
    accentCool: '#5F776B',
    fgSilhouette: '#1B1512',
    darkTone: '#120E0C',
  },
  {
    id: 'sage_morning',
    skyTop: '#4A6B78',
    skyMid: '#A6BCB0',
    skyBot: '#EAE1C8',
    sunColor: '#FFF9E8',
    rayColor: '#F5E9C8',
    ridgeFar: '#7E9189',
    ridgeMid: '#586C61',
    ridgeNear: '#3B4A3E',
    groundFill: '#45513E',
    accentGold: '#D9AE57',
    accentWarm: '#B37E4C',
    accentCool: '#6B8B7B',
    fgSilhouette: '#212920',
    darkTone: '#141914',
  },
  {
    id: 'amber_twilight',
    skyTop: '#241E30',
    skyMid: '#8C4338',
    skyBot: '#E89B54',
    sunColor: '#FFDAA1',
    rayColor: '#F7B96E',
    ridgeFar: '#5D3C46',
    ridgeMid: '#422B32',
    ridgeNear: '#291B1E',
    groundFill: '#30201C',
    accentGold: '#E8B354',
    accentWarm: '#C75E3A',
    accentCool: '#4E5D6C',
    fgSilhouette: '#160F0D',
    darkTone: '#0D0807',
  },
  {
    id: 'nocturne_indigo',
    skyTop: '#0C1426',
    skyMid: '#1C2E4A',
    skyBot: '#3A5373',
    sunColor: '#F5EED8',
    rayColor: '#B8CDE8',
    ridgeFar: '#273852',
    ridgeMid: '#1B283D',
    ridgeNear: '#121B2B',
    groundFill: '#161E2C',
    accentGold: '#E6C275',
    accentWarm: '#C98A4B',
    accentCool: '#7094B8',
    fgSilhouette: '#0A0F18',
    darkTone: '#06090F',
    isNight: true,
  },
  {
    id: 'storm_slate',
    skyTop: '#1E2733',
    skyMid: '#455768',
    skyBot: '#B49A78',
    sunColor: '#FFF0CB',
    rayColor: '#F2D296',
    ridgeFar: '#46515C',
    ridgeMid: '#313942',
    ridgeNear: '#21272E',
    groundFill: '#2A2B26',
    accentGold: '#DFB15B',
    accentWarm: '#B87240',
    accentCool: '#5D7D8C',
    fgSilhouette: '#13161A',
    darkTone: '#0B0D10',
  },
  {
    id: 'crimson_glory',
    skyTop: '#2A1424',
    skyMid: '#8A2B36',
    skyBot: '#EB9750',
    sunColor: '#FFE8B8',
    rayColor: '#FFC46B',
    ridgeFar: '#5E2D38',
    ridgeMid: '#401E26',
    ridgeNear: '#291318',
    groundFill: '#2E1A18',
    accentGold: '#F0BC59',
    accentWarm: '#D65A38',
    accentCool: '#6D4F69',
    fgSilhouette: '#170B0E',
    darkTone: '#0D0608',
  },
  {
    id: 'desert_ochre',
    skyTop: '#4A5F78',
    skyMid: '#C79A6B',
    skyBot: '#F2D5A5',
    sunColor: '#FFF6DB',
    rayColor: '#FCE0A2',
    ridgeFar: '#A37B5C',
    ridgeMid: '#7D583F',
    ridgeNear: '#573B2A',
    groundFill: '#63442F',
    accentGold: '#E6B255',
    accentWarm: '#BA6D3A',
    accentCool: '#6B827A',
    fgSilhouette: '#2B1B12',
    darkTone: '#1A100A',
  },
  {
    id: 'royal_sapphire',
    skyTop: '#162447',
    skyMid: '#2E4C7D',
    skyBot: '#D6AC78',
    sunColor: '#FFF0CA',
    rayColor: '#F0CC89',
    ridgeFar: '#394D70',
    ridgeMid: '#283752',
    ridgeNear: '#1A2438',
    groundFill: '#242A3A',
    accentGold: '#ECC064',
    accentWarm: '#B86942',
    accentCool: '#5C85B5',
    fgSilhouette: '#111622',
    darkTone: '#090C14',
  },
];

export const SVG_MOTIFS: SvgMotifInfo[] = [
  {
    id: 'temple_sanctuary',
    enLabel: 'Sanctuary Lampstand, Cedar Colonnade & Rising Incense',
    twLabel: '聖所金燈臺、香柏柱廊與馨香煙雲',
    cnLabel: '圣所金灯台、香柏柱廊与馨香烟云',
  },
  {
    id: 'crown_throne',
    enLabel: 'Royal Crown, Anointing Horn & Sunlit Stone Throne',
    twLabel: '君王冠冕、膏油角瓶與晨曦石座',
    cnLabel: '君王冠冕、膏油角瓶与晨曦石座',
  },
  {
    id: 'shepherd_pasture',
    enLabel: 'Terraced Hillside Pastures, Shepherd’s Staff & Peaceful Flock',
    twLabel: '青翠山坡草場、牧羊杖與安臥羊群',
    cnLabel: '青翠山坡草场、牧羊杖与安卧羊群',
  },
  {
    id: 'harp_psalmody',
    enLabel: 'Ten-String Cedar Lyre, Olive Wreath & Dawn Rays of Praise',
    twLabel: '十弦香柏豎琴、橄欖冠冕與頌讚晨輝',
    cnLabel: '十弦香柏竖琴、橄榄冠冕与颂赞晨辉',
  },
  {
    id: 'sea_storm_water',
    enLabel: 'Parted Storm Clouds, Rolling Sea Waves & Horizon Light',
    twLabel: '開朗風雲、湧動海浪與破雲天際晨光',
    cnLabel: '开朗风云、涌动海浪与破云天际晨光',
  },
  {
    id: 'fire_chariot_prophet',
    enLabel: 'Sacred Altar Flame, Ascending Whirlwind & Fiery Horizon',
    twLabel: '聖潔烈火祭壇、旋風異象與熾金天際',
    cnLabel: '圣洁烈火祭坛、旋风异象与炽金天际',
  },
  {
    id: 'city_wall_gate',
    enLabel: 'Limestone City Gates, Watchtower Battlements & Zion Ridge',
    twLabel: '石砌古城門樓、守望高臺與錫安山脊',
    cnLabel: '石砌古城门楼、守望高台与锡安山脊',
  },
  {
    id: 'scroll_wisdom',
    enLabel: 'Unrolled Covenant Scroll, Lit Oil Lamp & Cedar Study Arch',
    twLabel: '展開律法書卷、長明油燈與拱窗晨輝',
    cnLabel: '展开律法书卷、长明油灯与拱窗晨辉',
  },
  {
    id: 'vineyard_harvest',
    enLabel: 'Terraced Vineyard, Golden Wheat Sheaves & Olive Boughs',
    twLabel: '梯田葡萄園、金黃麥捆與豐實橄欖枝',
    cnLabel: '梯田葡萄园、金黄麦捆与丰实橄榄枝',
  },
  {
    id: 'battle_victory',
    enLabel: 'Bronze Shield, Olive-Wreathed Standard & Ridge at Dawn',
    twLabel: '青銅盾牌、橄欖凱旋旗徽與破曉高岡',
    cnLabel: '青铜盾牌、橄榄凯旋旗徽与破晓高冈',
  },
  {
    id: 'wilderness_refuge',
    enLabel: 'Canyon Cliffs, Sheltering Rock Cavern & Soaring Eagle',
    twLabel: '峻嶺磐石穴、避風崖壁與翱翔鷹影',
    cnLabel: '峻岭磐石穴、避风崖壁与翱翔鹰影',
  },
  {
    id: 'stars_night_heaven',
    enLabel: 'Starry Night Firmament, Crescent Moon & Silent Mountain Ridge',
    twLabel: '璀璨星空穹蒼、銀彎新月與靜謐群山',
    cnLabel: '璀璨星空穹苍、银弯新月与静谧群山',
  },
  {
    id: 'lament_mourning',
    enLabel: 'Solitary Clay Lamp, Weeping Olive Boughs & Silver Sky Beam',
    twLabel: '微光陶燈、低垂橄欖枝與穿雲撫慰銀光',
    cnLabel: '微光陶灯、低垂橄榄枝与穿云抚慰银光',
  },
  {
    id: 'lion_wild_beasts',
    enLabel: 'Starlit Stone Vault & Noble Resting Lion in Dawn Beam',
    twLabel: '星光石窟拱頂與晨光中安臥的雄獅',
    cnLabel: '星光石窟拱顶与晨光中安卧的雄狮',
  },
  {
    id: 'rainbow_glory_vision',
    enLabel: 'Radiant Sapphire Glory Rings & Prismatic Cloud Vision',
    twLabel: '藍寶石榮耀光輪與彩雲異象天穹',
    cnLabel: '蓝宝石荣耀光轮与彩云异象天穹',
  },
  {
    id: 'marriage_beloved',
    enLabel: 'Enclosed Lily Garden, Myrrh Vessel & Pair of White Doves',
    twLabel: '幽香百合園庭、沒藥玉瓶與雙雙白鴿',
    cnLabel: '幽香百合园庭、没药玉瓶与双双白鸽',
  },
  {
    id: 'banquet_feast',
    enLabel: 'Palace Courtyard Arch, Silver Goblets & Feast Table',
    twLabel: '王宮拱庭筵席、銀爵美酒與感恩餅盞',
    cnLabel: '王宫拱庭筵席、银爵美酒与感恩饼盏',
  },
  {
    id: 'covenant_renewal',
    enLabel: 'Sunburst Rainbow Arc, Living River & Springing Olive Shoot',
    twLabel: '雨後立約彩虹、活水清河與新發橄欖芽枝',
    cnLabel: '雨后立约彩虹、活水清河与新发橄榄芽枝',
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

function seededRandom(seed: number): () => number {
  let s = seed || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function makeMountainLayer(
  yBase: number,
  amp: number,
  peaks: number,
  rand: () => number,
  fill: string,
  opacity: number
): string {
  const step = 1280 / peaks;
  let d = `M 0 720 L 0 ${yBase.toFixed(0)}`;
  let prevX = 0;
  let prevY = yBase;
  for (let i = 1; i <= peaks; i++) {
    const x = i * step;
    const y = yBase + (rand() - 0.5) * amp;
    const cx = (prevX + x) / 2;
    const cy = Math.min(prevY, y) - rand() * (amp * 0.34);
    d += ` Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    prevX = x;
    prevY = y;
  }
  d += ` L 1280 720 Z`;
  return `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
}

function renderSkyAndRays(p: SvgPalette, rand: () => number, isRainbow?: boolean): string {
  const sunX = Math.round(240 + rand() * 800);
  const sunY = p.isNight ? Math.round(115 + rand() * 110) : Math.round(150 + rand() * 130);
  const parts: string[] = [];

  parts.push(`<rect width="1280" height="720" fill="url(#skyGrad)"/>`);
  parts.push(`<circle cx="${sunX}" cy="${sunY}" r="390" fill="url(#celestialGlow)"/>`);

  if (p.isNight) {
    for (let i = 0; i < 72; i++) {
      const sx = Math.round(25 + rand() * 1230);
      const sy = Math.round(20 + rand() * 350);
      const sr = (0.7 + rand() * 1.9).toFixed(1);
      const op = (0.35 + rand() * 0.6).toFixed(2);
      parts.push(`<circle cx="${sx}" cy="${sy}" r="${sr}" fill="#FFF9E6" opacity="${op}"/>`);
    }
    parts.push(
      `<g transform="translate(${sunX},${sunY})" opacity="0.93">` +
        `<circle cx="0" cy="0" r="34" fill="${p.sunColor}"/>` +
        `<circle cx="14" cy="-9" r="30" fill="${p.skyTop}"/>` +
        `</g>`
    );
  } else {
    parts.push(`<circle cx="${sunX}" cy="${sunY}" r="48" fill="${p.sunColor}" opacity="0.94"/>`);
    parts.push(`<circle cx="${sunX}" cy="${sunY}" r="88" fill="${p.sunColor}" opacity="0.25"/>`);
    for (let r = 0; r < 6; r++) {
      const spread = -420 + r * 168 + (rand() - 0.5) * 45;
      const x1 = sunX + spread;
      const x2 = x1 + 85 + rand() * 75;
      parts.push(
        `<polygon points="${sunX},${sunY} ${x1.toFixed(0)},720 ${x2.toFixed(0)},720" fill="url(#rayGrad)" opacity="${(0.07 + rand() * 0.1).toFixed(2)}"/>`
      );
    }
  }

  for (let c = 0; c < 4; c++) {
    const cx = Math.round(130 + rand() * 1020);
    const cy = Math.round(65 + rand() * 175);
    const rx = Math.round(150 + rand() * 170);
    const ry = Math.round(20 + rand() * 24);
    parts.push(
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${p.sunColor}" opacity="${p.isNight ? '0.06' : '0.15'}"/>`
    );
  }

  if (isRainbow) {
    parts.push(
      `<g opacity="0.48" fill="none" stroke-linecap="round">` +
        `<path d="M 150 470 A 520 380 0 0 1 1130 470" stroke="#E8846B" stroke-width="10"/>` +
        `<path d="M 162 472 A 508 370 0 0 1 1118 472" stroke="#F0C76E" stroke-width="9"/>` +
        `<path d="M 174 474 A 496 360 0 0 1 1106 474" stroke="#8CC28C" stroke-width="8"/>` +
        `<path d="M 186 476 A 484 350 0 0 1 1094 476" stroke="#7AAAD4" stroke-width="8"/>` +
        `</g>`
    );
  }

  return parts.join('');
}

function renderFocalMotif(motif: MotifId, p: SvgPalette): string {
  const gold = p.accentGold;
  const warm = p.accentWarm;
  const cool = p.accentCool;
  const dark = p.fgSilhouette;

  switch (motif) {
    case 'temple_sanctuary':
      return `<g><path d="M 0 510 L 1280 510 L 1280 720 L 0 720 Z" fill="${p.groundFill}"/><rect x="240" y="190" width="800" height="34" rx="4" fill="${p.ridgeNear}"/><rect x="270" y="224" width="38" height="290" fill="${p.ridgeNear}"/><rect x="420" y="224" width="32" height="290" fill="${p.ridgeMid}" opacity="0.8"/><rect x="828" y="224" width="32" height="290" fill="${p.ridgeMid}" opacity="0.8"/><rect x="972" y="224" width="38" height="290" fill="${p.ridgeNear}"/><path d="M 308 224 Q 440 380 315 510 L 295 510 L 295 224 Z" fill="${warm}" opacity="0.55"/><path d="M 972 224 Q 840 380 965 510 L 985 510 L 985 224 Z" fill="${warm}" opacity="0.55"/><g transform="translate(640, 485)"><polygon points="-58,28 58,28 38,6 -38,6" fill="url(#goldGrad)"/><rect x="-8" y="-175" width="16" height="184" rx="4" fill="url(#goldGrad)"/><path d="M 0 -55 C -46 -55 -62 -95 -62 -152" fill="none" stroke="url(#goldGrad)" stroke-width="10" stroke-linecap="round"/><path d="M 0 -55 C 46 -55 62 -95 62 -152" fill="none" stroke="url(#goldGrad)" stroke-width="10" stroke-linecap="round"/><path d="M 0 -30 C -88 -30 -116 -85 -116 -152" fill="none" stroke="url(#goldGrad)" stroke-width="9" stroke-linecap="round"/><path d="M 0 -30 C 88 -30 116 -85 116 -152" fill="none" stroke="url(#goldGrad)" stroke-width="9" stroke-linecap="round"/><path d="M 0 -5 C -132 -5 -170 -75 -170 -152" fill="none" stroke="url(#goldGrad)" stroke-width="8" stroke-linecap="round"/><path d="M 0 -5 C 132 -5 170 -75 170 -152" fill="none" stroke="url(#goldGrad)" stroke-width="8" stroke-linecap="round"/>${[-170, -116, -62, 0, 62, 116, 170].map((lx) => `<circle cx="${lx}" cy="${lx === 0 ? -188 : -166}" r="18" fill="#FFE699" opacity="0.28"/><path d="M ${lx} ${lx === 0 ? -198 : -176} C ${lx - 6} ${lx === 0 ? -186 : -164} ${lx - 5} ${lx === 0 ? -175 : -154} ${lx} ${lx === 0 ? -174 : -153} C ${lx + 5} ${lx === 0 ? -175 : -154} ${lx + 6} ${lx === 0 ? -186 : -164} ${lx} ${lx === 0 ? -198 : -176} Z" fill="#FFF2B8"/>`).join('')}</g><path d="M 480 480 Q 450 410 495 340 T 470 210" fill="none" stroke="#FFF4DC" stroke-width="4" opacity="0.32" stroke-linecap="round"/><path d="M 800 480 Q 830 405 785 335 T 815 215" fill="none" stroke="#FFF4DC" stroke-width="4" opacity="0.28" stroke-linecap="round"/></g>`;

    case 'crown_throne':
      return `<g><path d="M 0 505 L 1280 505 L 1280 720 L 0 720 Z" fill="${p.groundFill}"/><path d="M 190 505 L 190 310 A 130 130 0 0 1 450 310 L 450 505 Z" fill="${p.ridgeNear}" opacity="0.45"/><path d="M 830 505 L 830 310 A 130 130 0 0 1 1090 310 L 1090 505 Z" fill="${p.ridgeNear}" opacity="0.45"/><rect x="440" y="478" width="400" height="40" rx="4" fill="${p.ridgeNear}"/><rect x="485" y="446" width="310" height="34" rx="4" fill="${p.ridgeMid}"/><path d="M 520 446 L 560 418 L 720 418 L 760 446 Z" fill="${warm}" opacity="0.88"/><g transform="translate(640, 396)"><circle cx="0" cy="-24" r="95" fill="${gold}" opacity="0.16"/><path d="M -88 18 L -102 -46 L -54 -14 L -26 -64 L 0 -18 L 26 -64 L 54 -14 L 102 -46 L 88 18 Z" fill="url(#goldGrad)" stroke="#754F1B" stroke-width="3"/><rect x="-88" y="10" width="176" height="18" rx="4" fill="url(#goldGrad)" stroke="#754F1B" stroke-width="2.5"/><circle cx="-102" cy="-50" r="7" fill="#FFF3C4"/><circle cx="-26" cy="-68" r="8" fill="#FFF3C4"/><circle cx="26" cy="-68" r="8" fill="#FFF3C4"/><circle cx="102" cy="-50" r="7" fill="#FFF3C4"/><circle cx="0" cy="19" r="6" fill="#B53838"/><circle cx="-48" cy="19" r="5" fill="#46729E"/><circle cx="48" cy="19" r="5" fill="#46729E"/></g><path d="M 410 475 Q 455 470 482 430 Q 452 436 420 462 Z" fill="url(#goldGrad)" opacity="0.92"/><line x1="755" y1="448" x2="905" y2="395" stroke="url(#goldGrad)" stroke-width="8" stroke-linecap="round"/><circle cx="910" cy="393" r="13" fill="url(#goldGrad)"/></g>`;

    case 'shepherd_pasture':
      return `<g><path d="M 0 470 Q 320 420 640 465 T 1280 445 L 1280 720 L 0 720 Z" fill="${p.ridgeNear}"/><path d="M 0 545 Q 380 495 760 545 T 1280 520 L 1280 720 L 0 720 Z" fill="${p.groundFill}"/><path d="M 520 460 Q 610 510 500 570 T 680 720 L 790 720 Q 590 580 650 520 Q 670 485 570 460 Z" fill="${p.sunColor}" opacity="0.34"/><g transform="translate(880, 440)"><ellipse cx="35" cy="95" rx="68" ry="34" fill="${p.ridgeMid}"/><path d="M -25 110 L 10 -45 C 14 -68 42 -68 46 -44 C 48 -32 36 -25 28 -30" fill="none" stroke="${gold}" stroke-width="8" stroke-linecap="round"/></g>${[[320, 560, 1.0], [390, 545, 0.85], [455, 570, 0.92], [260, 585, 0.78]].map(([sx, sy, sc]) => `<g transform="translate(${sx},${sy}) scale(${sc})" fill="#EFE5D0" opacity="0.88"><ellipse cx="0" cy="0" rx="22" ry="14"/><circle cx="20" cy="-5" r="8" fill="#D5C8B0"/><line x1="-12" y1="10" x2="-12" y2="22" stroke="${dark}" stroke-width="3"/><line x1="10" y1="10" x2="10" y2="22" stroke="${dark}" stroke-width="3"/></g>`).join('')}</g>`;

    case 'harp_psalmody':
      return `<g><path d="M 0 515 L 1280 515 L 1280 720 L 0 720 Z" fill="${p.groundFill}"/><rect x="380" y="485" width="520" height="35" rx="4" fill="${p.ridgeNear}"/><g transform="translate(640, 485)"><circle cx="0" cy="-145" r="140" fill="${p.sunColor}" opacity="0.16"/><path d="M -92 0 C -115 -140 -95 -245 -22 -275 C 38 -298 102 -232 82 -105 C 70 -35 42 0 -10 0 Z" fill="none" stroke="url(#goldGrad)" stroke-width="14" stroke-linejoin="round"/><rect x="-102" y="-8" width="150" height="18" rx="6" fill="url(#goldGrad)"/><path d="M -86 -208 Q 0 -195 76 -165" fill="none" stroke="url(#goldGrad)" stroke-width="12" stroke-linecap="round"/>${[-66, -48, -30, -12, 6, 24, 42, 58].map((x, i) => `<line x1="${x}" y1="${-205 + i * 5}" x2="${x}" y2="-8" stroke="#FFF3CC" stroke-width="2" opacity="0.82"/>`).join('')}</g><path d="M 430 485 Q 485 455 530 478" fill="none" stroke="${cool}" stroke-width="5" stroke-linecap="round"/><path d="M 750 478 Q 800 455 855 485" fill="none" stroke="${cool}" stroke-width="5" stroke-linecap="round"/></g>`;

    case 'sea_storm_water':
      return `<g><path d="M 0 430 Q 160 400 320 428 T 640 425 T 960 432 T 1280 420 L 1280 720 L 0 720 Z" fill="${cool}" opacity="0.85"/><path d="M 0 495 Q 200 455 420 495 T 880 490 T 1280 485 L 1280 720 L 0 720 Z" fill="${p.ridgeMid}" opacity="0.9"/><path d="M 0 565 Q 240 520 510 568 T 1020 562 T 1280 555 L 1280 720 L 0 720 Z" fill="${dark}"/><path d="M 380 462 Q 490 452 610 464" fill="none" stroke="${p.sunColor}" stroke-width="4" opacity="0.65" stroke-linecap="round"/><path d="M 520 518 Q 640 508 760 522" fill="none" stroke="${p.sunColor}" stroke-width="3.5" opacity="0.55" stroke-linecap="round"/><g transform="translate(640, 445)"><path d="M -95 0 Q 0 38 95 0 L 72 34 Q 0 48 -72 34 Z" fill="${dark}"/><line x1="0" y1="15" x2="0" y2="-115" stroke="${dark}" stroke-width="6"/><path d="M -4 -105 Q 65 -60 54 -15 L -4 -22 Z" fill="${p.sunColor}" opacity="0.72"/></g></g>`;

    case 'fire_chariot_prophet':
      return `<g><path d="M 0 515 Q 320 480 640 510 T 1280 495 L 1280 720 L 0 720 Z" fill="${p.groundFill}"/><g transform="translate(640, 505)"><circle cx="0" cy="-160" r="180" fill="${warm}" opacity="0.22"/><path d="M 0 -42 C -55 -95 -48 -175 -12 -245 C -32 -295 8 -345 14 -390 C 40 -315 72 -260 44 -185 C 68 -135 55 -75 0 -42 Z" fill="url(#fireGrad)" opacity="0.92"/><path d="M 0 -42 C -26 -85 -22 -140 -4 -195 C 18 -145 28 -95 0 -42 Z" fill="#FFF3C4" opacity="0.9"/><rect x="-86" y="-42" width="172" height="24" rx="5" fill="${p.ridgeMid}"/><rect x="-98" y="-18" width="196" height="28" rx="6" fill="${p.ridgeNear}"/><rect x="-110" y="10" width="220" height="32" rx="6" fill="${dark}"/></g></g>`;

    case 'city_wall_gate':
      return `<g><path d="M 0 510 L 1280 510 L 1280 720 L 0 720 Z" fill="${p.groundFill}"/><path d="M 80 510 L 80 305 L 140 305 L 140 335 L 200 335 L 200 305 L 265 305 L 265 335 L 330 335 L 330 305 L 410 305 L 410 510 Z" fill="${p.ridgeNear}"/><path d="M 870 510 L 870 305 L 945 305 L 945 335 L 1015 335 L 1015 305 L 1080 305 L 1080 335 L 1140 335 L 1140 305 L 1200 305 L 1200 510 Z" fill="${p.ridgeNear}"/><rect x="410" y="255" width="95" height="255" fill="${p.ridgeMid}"/><rect x="775" y="255" width="95" height="255" fill="${p.ridgeMid}"/><path d="M 505 290 L 775 290 L 775 510 L 698 510 L 698 402 A 58 58 0 0 0 582 402 L 582 510 L 505 510 Z" fill="${p.ridgeNear}"/><path d="M 582 510 L 582 402 A 58 58 0 0 1 698 402 L 698 510 Z" fill="${p.sunColor}" opacity="0.5"/><path d="M 585 290 A 55 48 0 0 1 695 290 Z" fill="${gold}" opacity="0.72"/></g>`;

    case 'scroll_wisdom':
      return `<g><path d="M 0 515 L 1280 515 L 1280 720 L 0 720 Z" fill="${p.groundFill}"/><rect x="290" y="485" width="700" height="45" rx="6" fill="${p.ridgeNear}"/><g transform="translate(640, 445)"><rect x="-185" y="-42" width="370" height="92" rx="6" fill="#F2E4C8" stroke="#A68251" stroke-width="3"/><rect x="-208" y="-54" width="34" height="116" rx="14" fill="url(#goldGrad)" stroke="#704D1F" stroke-width="2.5"/><rect x="174" y="-54" width="34" height="116" rx="14" fill="url(#goldGrad)" stroke="#704D1F" stroke-width="2.5"/>${[-20, -4, 12, 28].map((y) => `<line x1="-145" y1="${y}" x2="145" y2="${y}" stroke="#B89B72" stroke-width="2.2" opacity="0.55" stroke-dasharray="22 8"/>`).join('')}</g><g transform="translate(885, 456)"><circle cx="-26" cy="-34" r="56" fill="#FFE699" opacity="0.28"/><path d="M -22 18 L 24 18 C 38 18 46 4 40 -8 C 32 -16 8 -14 -8 -8 L -32 -18 L -18 14 Z" fill="url(#goldGrad)"/><path d="M -28 -20 C -34 -34 -28 -48 -24 -52 C -18 -46 -16 -32 -24 -20 Z" fill="#FFF3BD"/></g></g>`;

    case 'vineyard_harvest':
      return `<g><path d="M 0 475 Q 340 435 640 475 T 1280 465 L 1280 720 L 0 720 Z" fill="${p.ridgeNear}"/><path d="M 0 545 Q 420 510 820 550 T 1280 535 L 1280 720 L 0 720 Z" fill="${p.groundFill}"/><path d="M 60 505 Q 360 475 680 510" fill="none" stroke="${p.ridgeMid}" stroke-width="10"/><path d="M 590 548 Q 920 520 1220 550" fill="none" stroke="${p.ridgeMid}" stroke-width="10"/><g transform="translate(520, 520)">${[-24, -14, -4, 6, 16, 26].map((dx, i) => `<path d="M ${dx * 0.4} 35 Q ${dx * 1.4} -55 ${dx * 2.1} -125" fill="none" stroke="${gold}" stroke-width="${3.5 + (i % 2)}" stroke-linecap="round"/><ellipse cx="${dx * 2.1}" cy="-130" rx="6" ry="15" transform="rotate(${dx * 0.5},${dx * 2.1},-130)" fill="${gold}"/>`).join('')}<rect x="-26" y="-22" width="52" height="10" rx="4" fill="${warm}"/></g><g transform="translate(760, 480)"><path d="M -90 -65 Q 0 -90 110 -50" fill="none" stroke="${dark}" stroke-width="7" stroke-linecap="round"/>${[[-20, -45], [0, -48], [20, -45], [-10, -28], [10, -28], [0, -10]].map(([gx, gy]) => `<circle cx="${gx}" cy="${gy}" r="12" fill="#5D3559" stroke="#2D162C" stroke-width="1.5"/>`).join('')}</g></g>`;

    case 'battle_victory':
      return `<g><path d="M 0 515 Q 320 480 640 505 T 1280 495 L 1280 720 L 0 720 Z" fill="${p.groundFill}"/><g transform="translate(640, 465)"><line x1="-115" y1="65" x2="125" y2="-135" stroke="${gold}" stroke-width="8" stroke-linecap="round"/><polygon points="120,-130 152,-158 135,-118" fill="#E8E4DC"/><ellipse cx="0" cy="0" rx="78" ry="96" fill="url(#goldGrad)" stroke="#5E3C16" stroke-width="5"/><ellipse cx="0" cy="0" rx="54" ry="70" fill="none" stroke="#7A4E1D" stroke-width="3"/><circle cx="0" cy="0" r="18" fill="#7A4E1D"/><path d="M -68 78 Q 0 110 72 74" fill="none" stroke="${cool}" stroke-width="7" stroke-linecap="round"/></g></g>`;

    case 'wilderness_refuge':
      return `<g><path d="M 0 180 L 290 250 L 380 510 L 0 540 Z" fill="${p.ridgeMid}"/><path d="M 1280 160 L 940 240 L 870 510 L 1280 540 Z" fill="${p.ridgeMid}"/><path d="M 0 510 Q 640 470 1280 510 L 1280 720 L 0 720 Z" fill="${p.groundFill}"/><path d="M 470 505 C 470 350 810 350 810 505 Z" fill="${dark}" opacity="0.72"/><path d="M 620 505 Q 640 580 590 720 L 660 720 Q 690 580 650 505 Z" fill="${p.sunColor}" opacity="0.38"/><path d="M 600 195 Q 625 178 640 192 Q 655 178 680 195 Q 654 190 640 202 Q 626 190 600 195 Z" fill="${dark}"/></g>`;

    case 'stars_night_heaven':
      return `<g><path d="M 0 500 Q 320 465 640 505 T 1280 485 L 1280 720 L 0 720 Z" fill="${p.ridgeNear}"/><path d="M 0 570 Q 480 540 840 575 T 1280 560 L 1280 720 L 0 720 Z" fill="${dark}"/><g stroke="#DCE8FF" stroke-width="1.2" opacity="0.4"><line x1="420" y1="150" x2="510" y2="120"/><line x1="510" y1="120" x2="595" y2="165"/><line x1="595" y1="165" x2="670" y2="130"/><line x1="670" y1="130" x2="740" y2="185"/></g>${[[420, 150], [510, 120], [595, 165], [670, 130], [740, 185]].map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="3.5" fill="#FFF7D6"/>`).join('')}</g>`;

    case 'lament_mourning':
      return `<g><path d="M 0 515 L 1280 515 L 1280 720 L 0 720 Z" fill="${p.groundFill}"/><path d="M 380 515 L 380 265 A 260 220 0 0 1 900 265 L 900 515 L 810 515 L 810 295 A 170 155 0 0 0 470 295 L 470 515 Z" fill="${p.ridgeNear}"/><g transform="translate(640, 488)"><circle cx="-20" cy="-28" r="65" fill="#FFE699" opacity="0.25"/><path d="M -25 14 L 22 14 C 34 14 40 2 34 -6 C 24 -12 4 -10 -12 -6 L -32 -14 L -20 12 Z" fill="${warm}"/><path d="M -28 -16 C -33 -30 -28 -42 -24 -46 C -19 -40 -17 -28 -25 -16 Z" fill="#FFF3C4"/></g></g>`;

    case 'lion_wild_beasts':
      return `<g><path d="M 0 515 L 1280 515 L 1280 720 L 0 720 Z" fill="${p.groundFill}"/><polygon points="560,110 720,110 880,535 400,535" fill="url(#rayGrad)" opacity="0.24"/><g transform="translate(630, 478)" fill="${dark}"><path d="M -90 36 L 85 36 C 95 36 100 18 82 14 L 46 10 C 48 -18 28 -44 4 -46 C -22 -48 -40 -26 -42 -4 L -78 4 C -96 8 -100 26 -90 36 Z"/><circle cx="14" cy="-24" r="30" fill="${warm}" opacity="0.45"/><path d="M -88 26 Q -120 10 -114 -12" fill="none" stroke="${dark}" stroke-width="5" stroke-linecap="round"/></g></g>`;

    case 'rainbow_glory_vision':
      return `<g><path d="M 0 520 Q 320 485 640 520 T 1280 500 L 1280 720 L 0 720 Z" fill="${p.ridgeNear}"/><g transform="translate(640, 290)" fill="none"><circle cx="0" cy="0" r="175" stroke="${gold}" stroke-width="4" opacity="0.38" stroke-dasharray="14 8"/><circle cx="0" cy="0" r="135" stroke="${cool}" stroke-width="7" opacity="0.5"/><circle cx="0" cy="0" r="95" stroke="${gold}" stroke-width="5" opacity="0.72"/><circle cx="0" cy="0" r="54" fill="${p.sunColor}" opacity="0.42"/><path d="M -210 0 L 210 0 M 0 -210 L 0 210" stroke="#FFF4D1" stroke-width="2" opacity="0.3"/></g></g>`;

    case 'marriage_beloved':
      return `<g><path d="M 0 505 Q 320 475 640 505 T 1280 485 L 1280 720 L 0 720 Z" fill="${p.groundFill}"/><rect x="240" y="488" width="800" height="30" rx="4" fill="${p.ridgeNear}"/>${[[565, 466, 1], [715, 466, -1]].map(([dx, dy, dir]) => `<g transform="translate(${dx},${dy}) scale(${dir},1)" fill="#FFF9ED" opacity="0.92"><ellipse cx="0" cy="0" rx="26" ry="15"/><path d="M -18 -2 Q -42 -36 -6 -22 Z"/><circle cx="24" cy="-14" r="9"/><polygon points="32,-15 41,-12 32,-9" fill="${gold}"/></g>`).join('')}<g transform="translate(640, 490)"><line x1="0" y1="0" x2="0" y2="-65" stroke="${cool}" stroke-width="4"/><ellipse cx="-12" cy="-65" rx="10" ry="18" transform="rotate(-25,-12,-65)" fill="#FFF9F0"/><ellipse cx="12" cy="-65" rx="10" ry="18" transform="rotate(25,12,-65)" fill="#FFF9F0"/><ellipse cx="0" cy="-74" rx="9" ry="20" fill="#FFFFFF"/></g></g>`;

    case 'banquet_feast':
      return `<g><path d="M 0 515 L 1280 515 L 1280 720 L 0 720 Z" fill="${p.groundFill}"/><rect x="330" y="455" width="620" height="24" rx="4" fill="${p.ridgeMid}"/><rect x="380" y="479" width="28" height="70" fill="${p.ridgeNear}"/><rect x="872" y="479" width="28" height="70" fill="${p.ridgeNear}"/><g transform="translate(540, 455)"><path d="M -18 -46 L 18 -46 L 10 -18 L -10 -18 Z" fill="url(#goldGrad)"/><rect x="-3" y="-18" width="6" height="14" fill="url(#goldGrad)"/><rect x="-14" y="-4" width="28" height="5" rx="2" fill="url(#goldGrad)"/></g><g transform="translate(740, 455)"><path d="M -18 -46 L 18 -46 L 10 -18 L -10 -18 Z" fill="url(#goldGrad)"/><rect x="-3" y="-18" width="6" height="14" fill="url(#goldGrad)"/><rect x="-14" y="-4" width="28" height="5" rx="2" fill="url(#goldGrad)"/></g><ellipse cx="640" cy="445" rx="48" ry="14" fill="#D9A86C" stroke="#8C5D2E" stroke-width="2"/></g>`;

    case 'covenant_renewal':
    default:
      return `<g><path d="M 0 495 Q 320 455 640 495 T 1280 475 L 1280 720 L 0 720 Z" fill="${p.ridgeNear}"/><path d="M 0 555 Q 420 520 840 555 T 1280 540 L 1280 720 L 0 720 Z" fill="${p.groundFill}"/><path d="M 590 485 Q 670 540 530 610 T 680 720 L 830 720 Q 650 615 720 545 Q 745 505 635 485 Z" fill="${p.sunColor}" opacity="0.45"/><g transform="translate(460, 520)"><path d="M 0 40 Q -6 -45 25 -105" fill="none" stroke="${gold}" stroke-width="6" stroke-linecap="round"/><ellipse cx="8" cy="-42" rx="16" ry="7" transform="rotate(-35,8,-42)" fill="${cool}"/><ellipse cx="26" cy="-75" rx="16" ry="7" transform="rotate(28,26,-75)" fill="${cool}"/><ellipse cx="14" cy="-98" rx="15" ry="7" transform="rotate(-25,14,-98)" fill="${cool}"/></g></g>`;
  }
}

function renderForegroundFraming(motif: MotifId, p: SvgPalette, rand: () => number): string {
  const dark = p.fgSilhouette;
  const sideFlip = rand() > 0.5;
  const boughX = sideFlip ? 1280 : 0;
  const dir = sideFlip ? -1 : 1;

  if (motif === 'sea_storm_water') {
    return `<path d="M 0 650 Q 110 610 230 680 L 0 720 Z" fill="${dark}"/><path d="M 1280 640 Q 1160 605 1030 685 L 1280 720 Z" fill="${dark}"/>${[70, 95, 118, 1170, 1198, 1222].map((rx) => `<path d="M ${rx} 720 Q ${rx + (rx < 640 ? 18 : -18)} 585 ${rx + (rx < 640 ? 28 : -28)} 525" fill="none" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>`).join('')}<rect width="1280" height="720" fill="url(#vignette)" pointer-events="none"/>`;
  }

  return `<g transform="translate(${boughX}, 90) scale(${dir}, 1)" opacity="0.9"><path d="M -10 -10 Q 115 28 245 108" fill="none" stroke="${dark}" stroke-width="9" stroke-linecap="round"/><path d="M 95 25 Q 145 78 195 148" fill="none" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>${[[75, 18, 22], [115, 36, -18], [155, 58, 26], [195, 82, -16], [232, 102, 18], [135, 76, 35], [172, 118, -22]].map(([lx, ly, rot]) => `<ellipse cx="${lx}" cy="${ly}" rx="20" ry="7" transform="rotate(${rot},${lx},${ly})" fill="${dark}"/>`).join('')}</g><path d="M 0 676 Q 320 642 640 680 T 1280 666 L 1280 720 L 0 720 Z" fill="${dark}" opacity="0.94"/><rect width="1280" height="720" fill="url(#vignette)" pointer-events="none"/>`;
}

export function buildChapterSvgMarkup(
  bookSlug: string,
  bookName: string,
  chapter: number,
  motifIndex: number,
  paletteIndex: number
): string {
  const motif = SVG_MOTIFS[motifIndex] ?? SVG_MOTIFS[0];
  const p = SVG_PALETTES[paletteIndex] ?? SVG_PALETTES[0];
  const seed = hashString(`${bookSlug}_${chapter}_${motif.id}`);
  const rand = seededRandom(seed);
  const isRainbow = motif.id === 'covenant_renewal' || motif.id === 'rainbow_glory_vision';

  const defs = `<defs><linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${p.skyTop}"/><stop offset="56%" stop-color="${p.skyMid}"/><stop offset="100%" stop-color="${p.skyBot}"/></linearGradient><radialGradient id="celestialGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${p.sunColor}" stop-opacity="0.72"/><stop offset="45%" stop-color="${p.rayColor}" stop-opacity="0.22"/><stop offset="100%" stop-color="${p.skyBot}" stop-opacity="0"/></radialGradient><linearGradient id="rayGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${p.sunColor}" stop-opacity="0.85"/><stop offset="100%" stop-color="${p.rayColor}" stop-opacity="0"/></linearGradient><linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFF0B8"/><stop offset="48%" stop-color="${p.accentGold}"/><stop offset="100%" stop-color="#8A5E1B"/></linearGradient><linearGradient id="fireGrad" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#FFF1AD"/><stop offset="45%" stop-color="#F28A30"/><stop offset="100%" stop-color="#A82828"/></linearGradient><radialGradient id="vignette" cx="50%" cy="48%" r="72%"><stop offset="55%" stop-color="${p.darkTone}" stop-opacity="0"/><stop offset="100%" stop-color="${p.darkTone}" stop-opacity="0.46"/></radialGradient></defs>`;

  const sky = renderSkyAndRays(p, rand, isRainbow);
  const ridges = [
    makeMountainLayer(395 + rand() * 35, 95, 6, rand, p.ridgeFar, 0.72),
    makeMountainLayer(435 + rand() * 35, 110, 5, rand, p.ridgeMid, 0.84),
    makeMountainLayer(475 + rand() * 25, 85, 4, rand, p.ridgeNear, 0.92),
  ].join('');
  const focal = renderFocalMotif(motif.id, p);
  const fg = renderForegroundFraming(motif.id, p, rand);
  const ariaLabel = escapeXmlAttr(`${bookName} ${chapter} — ${motif.enLabel}`);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720" role="img" aria-label="${ariaLabel}">${defs}${sky}${ridges}${focal}${fg}</svg>`;
}

export function buildChapterSvgDataUrl(
  bookSlug: string,
  bookName: string,
  chapter: number,
  motifIndex: number,
  paletteIndex: number
): string {
  const svg = buildChapterSvgMarkup(bookSlug, bookName, chapter, motifIndex, paletteIndex);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
