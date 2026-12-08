import { getUiStrings } from '../data/uiStrings';
import { ChapterScripture, DevotionalVariant, SongLyrics, SupportedLang } from '../types/scripture';

export function buildPlainTextPassage(
  scripture: ChapterScripture,
  devotional: DevotionalVariant,
  lyrics?: SongLyrics,
  secondaryScripture?: ChapterScripture
): string {
  const ui = getUiStrings(scripture.lang);
  const ref = `${scripture.bookName} ${scripture.chapter}`;
  const secondaryMap = new Map(secondaryScripture?.verses.map((v) => [v.verse, v.text]) ?? []);
  const versesBlock = scripture.verses
    .map((v) => {
      const sec = secondaryMap.get(v.verse);
      return sec ? `${v.verse}. ${v.text}\n   ${sec}` : `${v.verse}. ${v.text}`;
    })
    .join('\n');

  const lines = [
    `${ref} (${scripture.translation}${secondaryScripture ? ` + ${secondaryScripture.translation}` : ''})`,
    '='.repeat(ref.length + 12),
    '',
    versesBlock,
    '',
    `${ui.devotionalExportLabel}: ${devotional.title} (${devotional.estimatedMinutes} ${ui.minuteUnit})`,
    '',
    `${ui.historicalBackground}:`,
    devotional.historicalBackground,
    '',
    `${ui.theologicalContext}:`,
    devotional.theologicalContext,
    '',
    `${ui.practicalApplication}:`,
    devotional.practicalApplication,
    '',
    `${ui.reflectionPrayer}:`,
    devotional.reflectionPrayer,
  ];

  if (lyrics) {
    lines.push(
      '',
      `${ui.lyricsExportLabel}: ${lyrics.title}`,
      ...lyrics.verse1,
      '',
      `[${ui.chorusLabel}]`,
      ...lyrics.chorus,
      '',
      ...lyrics.verse2,
      '',
      `[${ui.bridgeLabel}]`,
      ...lyrics.bridge
    );
  }

  return lines.join('\n');
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export async function copyRichPassageToClipboard(
  scripture: ChapterScripture,
  devotional: DevotionalVariant,
  artworkUrl?: string,
  secondaryScripture?: ChapterScripture
): Promise<boolean> {
  const ui = getUiStrings(scripture.lang);
  const ref = `${scripture.bookName} ${scripture.chapter}`;
  const plain = buildPlainTextPassage(scripture, devotional, undefined, secondaryScripture);
  const secondaryMap = new Map(secondaryScripture?.verses.map((v) => [v.verse, v.text]) ?? []);

  const versesHtml = scripture.verses
    .map((v) => {
      const sec = secondaryMap.get(v.verse);
      return `<p><sup>${v.verse}</sup> ${escapeHtml(v.text)}${
        sec ? `<br/><span style="color:#725548;font-size:0.92em;">${escapeHtml(sec)}</span>` : ''
      }</p>`;
    })
    .join('');

  const resolvedImgSrc = artworkUrl
    ? artworkUrl.startsWith('data:') || artworkUrl.startsWith('http')
      ? artworkUrl
      : window.location.origin + artworkUrl
    : '';
  const imgHtml = resolvedImgSrc
    ? `<p><img src="${escapeHtml(resolvedImgSrc)}" alt="${escapeHtml(ref)}" style="max-width:560px;border-radius:8px;" /></p>`
    : '';

  const html = `
    <div style="font-family: Georgia, serif; color: #4a362f; max-width: 680px;">
      <h2>${escapeHtml(ref)}</h2>
      <p style="color:#725548;font-size:13px;">${escapeHtml(scripture.translation)}${
        secondaryScripture ? ` · ${escapeHtml(secondaryScripture.translation)}` : ''
      }</p>
      ${imgHtml}
      <blockquote>${versesHtml}</blockquote>
      <h3>${escapeHtml(devotional.title)}</h3>
      <p><strong>${escapeHtml(ui.historicalBackground)}:</strong> ${escapeHtml(devotional.historicalBackground)}</p>
      <p><strong>${escapeHtml(ui.theologicalContext)}:</strong> ${escapeHtml(devotional.theologicalContext)}</p>
      <p><strong>${escapeHtml(ui.practicalApplication)}:</strong> ${escapeHtml(devotional.practicalApplication)}</p>
      <p><em>${escapeHtml(devotional.reflectionPrayer)}</em></p>
    </div>
  `;

  try {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      const item = new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([plain], { type: 'text/plain' }),
      });
      await navigator.clipboard.write([item]);
      return true;
    }
    await navigator.clipboard.writeText(plain);
    return true;
  } catch {
    return false;
  }
}

export interface StudySheetPdfOptions {
  scripture: ChapterScripture;
  secondaryScripture?: ChapterScripture;
  devotional: DevotionalVariant;
  artworkUrl?: string;
  artworkCaption?: string;
  lyrics?: SongLyrics;
  filename: string;
}

async function resolveSafeRasterDataUrl(url?: string): Promise<string | null> {
  if (!url) return null;
  let objectUrl: string | null = null;
  try {
    let imgSrc = url;
    if (!url.startsWith('data:')) {
      const absoluteUrl = new URL(url, window.location.origin).toString();
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 3000);
      const res = await fetch(absoluteUrl, { signal: controller.signal }).finally(() =>
        window.clearTimeout(timer)
      );
      if (!res.ok) return null;

      const blob = await res.blob();
      objectUrl = URL.createObjectURL(blob);
      imgSrc = objectUrl;
    }

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image decode failed'));
        el.src = imgSrc;
      });

      const targetWidth = 960;
      const targetHeight = 540; // Exact 16:9 match for webpage aspect-[16/9] object-cover

      const srcW = img.naturalWidth || targetWidth;
      const srcH = img.naturalHeight || targetHeight;
      const srcAspect = srcW / srcH;
      const dstAspect = targetWidth / targetHeight;

      let sx = 0;
      let sy = 0;
      let sw = srcW;
      let sh = srcH;
      if (srcAspect > dstAspect) {
        sw = srcH * dstAspect;
        sx = (srcW - sw) / 2;
      } else if (srcAspect < dstAspect) {
        sh = srcW / dstAspect;
        sy = (srcH - sh) / 2;
      }

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);
      return canvas.toDataURL('image/jpeg', 0.9);
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return null;
  }
}

function buildStudySheetBlocksHtml(
  options: StudySheetPdfOptions,
  safeArtworkDataUrl: string | null
): string[] {
  const { scripture, secondaryScripture, devotional, artworkCaption, lyrics } = options;
  const ui = getUiStrings(scripture.lang);
  const ref = `${scripture.bookName} ${scripture.chapter}`;
  const secondaryMap = new Map(secondaryScripture?.verses.map((v) => [v.verse, v.text]) ?? []);
  const blocks: string[] = [];

  // 1. Clean editorial header
  blocks.push(`
    <div class="pdf-block pdf-header">
      <div class="pdf-kicker">${escapeHtml(ui.appName)} · ${escapeHtml(scripture.translation)}${
        secondaryScripture ? ` + ${escapeHtml(secondaryScripture.translation)}` : ''
      }</div>
      <h1 class="pdf-title">${escapeHtml(ref)}${
        secondaryScripture ? ` / ${escapeHtml(secondaryScripture.bookName)} ${secondaryScripture.chapter}` : ''
      }</h1>
      <div class="pdf-meta">
        <span>${scripture.verses.length} ${escapeHtml(ui.versesUnit)}</span>
        <span>·</span>
        <span>${devotional.estimatedMinutes} ${escapeHtml(ui.reflectionUnit)}</span>
      </div>
    </div>
  `);

  // 2. Optional artwork plate
  if (safeArtworkDataUrl) {
    blocks.push(`
      <div class="pdf-block pdf-artwork">
        <img src="${safeArtworkDataUrl}" alt="${escapeHtml(ref)}" />
        ${artworkCaption ? `<div class="pdf-caption">${escapeHtml(artworkCaption)}</div>` : ''}
      </div>
    `);
  }

  // 3. Individual numbered verses (never split mid-verse across pages)
  for (const v of scripture.verses) {
    const secText = secondaryMap.get(v.verse);
    blocks.push(`
      <div class="pdf-block pdf-verse">
        <span class="pdf-verse-num">${v.verse}</span>
        <span class="pdf-verse-text">
          <span>${escapeHtml(v.text)}</span>
          ${secText ? `<span class="pdf-verse-secondary">${escapeHtml(secText)}</span>` : ''}
        </span>
      </div>
    `);
  }

  // 4. Devotional reflection header + subsections
  blocks.push(`
    <div class="pdf-block pdf-section-head">
      <div class="pdf-section-kicker">${escapeHtml(ui.devotionalKicker)}</div>
      <h2 class="pdf-section-title">${escapeHtml(devotional.title)}</h2>
    </div>
  `);

  const devotionalSections: Array<{ label: string; body: string; isPrayer?: boolean }> = [
    { label: ui.historicalBackground, body: devotional.historicalBackground },
    { label: ui.theologicalContext, body: devotional.theologicalContext },
    { label: ui.practicalApplication, body: devotional.practicalApplication },
    { label: ui.reflectionPrayer, body: devotional.reflectionPrayer, isPrayer: true },
  ];

  for (const sec of devotionalSections) {
    if (!sec.body?.trim()) continue;
    blocks.push(`
      <div class="pdf-block ${sec.isPrayer ? 'pdf-prayer-box' : 'pdf-dev-box'}">
        <div class="pdf-box-label">${escapeHtml(sec.label)}</div>
        <div class="pdf-box-body">${escapeHtml(sec.body)}</div>
      </div>
    `);
  }

  // 5. Optional worship lyrics section
  if (lyrics) {
    const stanzas: Array<{ label: string; lines: string[] }> = [
      { label: ui.verse1Label, lines: lyrics.verse1 },
      { label: ui.chorusLabel, lines: lyrics.chorus },
      { label: ui.verse2Label, lines: lyrics.verse2 },
      { label: ui.bridgeLabel, lines: lyrics.bridge },
    ].filter((s) => s.lines && s.lines.length > 0);

    blocks.push(`
      <div class="pdf-block pdf-section-head">
        <div class="pdf-section-kicker">${escapeHtml(ui.hymnKicker)}</div>
        <h2 class="pdf-section-title">${escapeHtml(lyrics.title)}</h2>
        ${lyrics.tempoNote ? `<div class="pdf-tempo">${escapeHtml(lyrics.tempoNote)}</div>` : ''}
      </div>
    `);

    for (const st of stanzas) {
      blocks.push(`
        <div class="pdf-block pdf-lyric-stanza">
          <div class="pdf-box-label">${escapeHtml(st.label)}</div>
          <div class="pdf-lyric-lines">${st.lines.map((line) => `<div>${escapeHtml(line)}</div>`).join('')}</div>
        </div>
      `);
    }
  }

  return blocks;
}

/**
 * Generates a reader-friendly multi-page A4 PDF inside an isolated offscreen iframe
 * using pure hex/rgb styling (completely avoiding Tailwind v4 oklch/color-mix rules
 * that cause html2canvas to fail) and packing verses cleanly between page boundaries.
 */
export async function exportStudySheetToPdf(options: StudySheetPdfOptions): Promise<void> {
  const safeArtworkDataUrl = await resolveSafeRasterDataUrl(options.artworkUrl);
  const blocksHtml = buildStudySheetBlocksHtml(options, safeArtworkDataUrl);

  const isCjk =
    options.scripture.lang === 'zh' ||
    options.scripture.lang === 'zh-CN' ||
    options.scripture.lang === 'ja' ||
    options.scripture.lang === 'ko';

  const bodyFont = isCjk
    ? '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", "Heiti SC", sans-serif'
    : '"Georgia", "Merriweather", "Times New Roman", serif';

  const sansFont = isCjk
    ? '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'
    : '-apple-system, BlinkMacSystemFont, "Inter", "Helvetica Neue", Arial, sans-serif';

  const pageWidthPx = 760;
  const pageMinHeightPx = 1074;
  const maxContentHeightPx = 950;

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = `${pageWidthPx + 40}px`;
  iframe.style.height = '1400px';
  iframe.style.pointerEvents = 'none';
  iframe.style.border = '0';

  document.body.appendChild(iframe);

  try {
    const doc = iframe.contentDocument;
    if (!doc) {
      throw new Error('Unable to initialize PDF print frame');
    }

    doc.open();
    doc.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      * {
        box-sizing: border-box;
      }
      html, body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        color: #3a2a24;
        font-family: ${bodyFont};
        -webkit-font-smoothing: antialiased;
      }
      .pdf-measure {
        width: ${pageWidthPx - 96}px;
        padding: 0;
      }
      .pdf-page {
        width: ${pageWidthPx}px;
        min-height: ${pageMinHeightPx}px;
        padding: 40px 48px 30px 48px;
        background: #ffffff;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }
      .pdf-page-body {
        width: 100%;
      }
      .pdf-block {
        margin: 0;
      }
      .pdf-header {
        padding-bottom: 14px;
        margin-bottom: 18px;
        border-bottom: 2px solid #eaddd7;
      }
      .pdf-kicker {
        font-family: ${sansFont};
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.04em;
        color: #725548;
        margin-bottom: 6px;
      }
      .pdf-title {
        margin: 0;
        font-size: 28px;
        line-height: 1.25;
        font-weight: 700;
        color: #3a2a24;
      }
      .pdf-meta {
        margin-top: 6px;
        font-family: ${sansFont};
        font-size: 11.5px;
        color: #8c6a5c;
        display: flex;
        gap: 8px;
      }
      .pdf-artwork {
        margin-bottom: 20px;
        border: 1px solid #eaddd7;
        border-radius: 8px;
        overflow: hidden;
        background: #fdf8f6;
      }
      .pdf-artwork img {
        display: block;
        width: 100%;
        height: auto;
      }
      .pdf-caption {
        padding: 7px 12px;
        font-family: ${sansFont};
        font-size: 10.5px;
        color: #725548;
        border-top: 1px solid #eaddd7;
        background: #fdf8f6;
      }
      .pdf-verse {
        display: flex;
        align-items: baseline;
        gap: 12px;
        margin-bottom: 10px;
        font-size: ${isCjk ? '15px' : '14.5px'};
        line-height: ${isCjk ? '1.88' : '1.78'};
        color: #2f221d;
      }
      .pdf-verse-num {
        font-family: ${sansFont};
        width: 26px;
        flex-shrink: 0;
        text-align: right;
        font-size: 11.5px;
        font-weight: 700;
        color: #8c6252;
      }
      .pdf-verse-text {
        flex: 1;
      }
      .pdf-verse-secondary {
        display: block;
        margin-top: 3px;
        padding-left: 8px;
        border-left: 2px solid #eaddd7;
        font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, sans-serif;
        font-size: 13.5px;
        line-height: 1.72;
        color: #725548;
      }
      .pdf-section-head {
        margin-top: 18px;
        margin-bottom: 12px;
        padding-top: 14px;
        border-top: 1px solid #eaddd7;
      }
      .pdf-section-kicker {
        font-family: ${sansFont};
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: #8c6252;
        margin-bottom: 4px;
      }
      .pdf-section-title {
        margin: 0;
        font-size: 18px;
        line-height: 1.35;
        font-weight: 700;
        color: #3a2a24;
      }
      .pdf-tempo {
        margin-top: 3px;
        font-family: ${sansFont};
        font-size: 11px;
        color: #8c6a5c;
      }
      .pdf-dev-box,
      .pdf-prayer-box {
        padding: 11px 14px;
        margin-bottom: 10px;
        border-radius: 6px;
        border: 1px solid #eaddd7;
        background: #fdf8f6;
      }
      .pdf-prayer-box {
        border-left: 3px solid #725548;
        background: #f9f1ee;
      }
      .pdf-box-label {
        font-family: ${sansFont};
        font-size: 11px;
        font-weight: 700;
        color: #725548;
        margin-bottom: 4px;
      }
      .pdf-box-body {
        font-size: 13px;
        line-height: ${isCjk ? '1.8' : '1.68'};
        color: #3a2a24;
      }
      .pdf-lyric-stanza {
        margin-bottom: 10px;
        padding: 9px 12px;
        border-left: 2px solid #d2bab0;
        background: #faf7f5;
      }
      .pdf-lyric-lines {
        font-size: 13px;
        line-height: 1.72;
        color: #3a2a24;
      }
      .pdf-footer {
        margin-top: 18px;
        padding-top: 10px;
        border-top: 1px solid #ece3de;
        font-family: ${sansFont};
        font-size: 10px;
        color: #8c6a5c;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
    </style>
  </head>
  <body>
    <div id="pdf-measure" class="pdf-measure">${blocksHtml.join('')}</div>
    <div id="pdf-pages"></div>
  </body>
</html>`);
    doc.close();

    // Allow layout + any embedded data-URL image to settle
    await new Promise<void>((resolve) => window.setTimeout(resolve, 60));

    const measureEl = doc.getElementById('pdf-measure');
    const pagesHost = doc.getElementById('pdf-pages');
    if (!measureEl || !pagesHost) {
      throw new Error('PDF container initialization failed');
    }

    const blockEls = Array.from(measureEl.children) as HTMLElement[];
    const pages: HTMLElement[][] = [];
    let currentPage: HTMLElement[] = [];
    let currentHeight = 0;

    for (const block of blockEls) {
      const style = iframe.contentWindow?.getComputedStyle(block);
      const marginTop = style ? Number.parseFloat(style.marginTop) || 0 : 0;
      const marginBottom = style ? Number.parseFloat(style.marginBottom) || 0 : 0;
      const blockHeight = block.offsetHeight + marginTop + marginBottom;

      if (currentPage.length > 0 && currentHeight + blockHeight > maxContentHeightPx) {
        pages.push(currentPage);
        currentPage = [block];
        currentHeight = blockHeight;
      } else {
        currentPage.push(block);
        currentHeight += blockHeight;
      }
    }
    if (currentPage.length > 0) {
      pages.push(currentPage);
    }

    measureEl.remove();

    const ref = `${options.scripture.bookName} ${options.scripture.chapter}`;
    const totalPages = pages.length;
    const pageElements: HTMLElement[] = [];

    for (let idx = 0; idx < pages.length; idx++) {
      const pageEl = doc.createElement('div');
      pageEl.className = 'pdf-page';

      const bodyEl = doc.createElement('div');
      bodyEl.className = 'pdf-page-body';
      for (const block of pages[idx]) {
        bodyEl.appendChild(block);
      }

      const footerEl = doc.createElement('div');
      footerEl.className = 'pdf-footer';
      footerEl.innerHTML = `<span>${escapeHtml(ref)} · ${escapeHtml(options.scripture.translation)}</span><span>${idx + 1} / ${totalPages}</span>`;

      pageEl.appendChild(bodyEl);
      pageEl.appendChild(footerEl);
      pagesHost.appendChild(pageEl);
      pageElements.push(pageEl);
    }

    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import('html2canvas'),
      import('jspdf'),
    ]);

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'pt',
      format: 'a4',
    });

    const a4Width = pdf.internal.pageSize.getWidth();
    const a4Height = pdf.internal.pageSize.getHeight();
    const marginX = 20;
    const marginY = 18;
    const usableWidth = a4Width - marginX * 2;
    const usableHeight = a4Height - marginY * 2;

    let addedFirstPage = false;

    for (const pageEl of pageElements) {
      const canvas = await html2canvas(pageEl, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.94);
      const renderedHeight = (canvas.height * usableWidth) / canvas.width;

      if (renderedHeight <= usableHeight + 4) {
        if (addedFirstPage) pdf.addPage();
        pdf.addImage(imgData, 'JPEG', marginX, marginY, usableWidth, renderedHeight);
        addedFirstPage = true;
      } else {
        // Fallback slice only if a single oversized block exceeded one page
        let remaining = renderedHeight;
        let offsetY = marginY;
        while (remaining > 0) {
          if (addedFirstPage) pdf.addPage();
          pdf.addImage(imgData, 'JPEG', marginX, offsetY, usableWidth, renderedHeight);
          addedFirstPage = true;
          remaining -= usableHeight;
          offsetY -= usableHeight;
        }
      }
    }

    pdf.save(options.filename);
  } finally {
    iframe.remove();
  }
}

export interface CompleteBookPdfOptions {
  bookName: string;
  secondaryBookName?: string;
  translation: string;
  secondaryTranslation?: string;
  lang: SupportedLang;
  chapters: ChapterScripture[];
  secondaryChapters?: ChapterScripture[];
  coverArtworkUrl?: string;
  filename: string;
  onProgress?: (donePages: number, totalPages: number) => void;
}

const CJK_CHAR_RE =
  /[\u3000-\u303f\u3040-\u309f\u30a0-\u30ff\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef\uac00-\ud7af]/;
const NO_LINE_START_RE = /^[,\.;:!?\)\]}>，。；：！？、）」》”’…—]+$/;
const NO_LINE_END_RE = /^[(\[{<（「《“‘]+$/;

function tokenizeForWrap(text: string): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  const rawTokens: string[] = [];
  let latinBuf = '';

  for (const ch of normalized) {
    if (ch === ' ') {
      if (latinBuf) {
        rawTokens.push(latinBuf);
        latinBuf = '';
      }
      if (rawTokens[rawTokens.length - 1] !== ' ') {
        rawTokens.push(' ');
      }
    } else if (CJK_CHAR_RE.test(ch)) {
      if (latinBuf) {
        rawTokens.push(latinBuf);
        latinBuf = '';
      }
      rawTokens.push(ch);
    } else {
      latinBuf += ch;
    }
  }
  if (latinBuf) {
    rawTokens.push(latinBuf);
  }

  // Merge punctuation according to kinsoku / typographic line-breaking rules
  const merged: string[] = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const tok = rawTokens[i];
    if (NO_LINE_START_RE.test(tok) && merged.length > 0 && merged[merged.length - 1] !== ' ') {
      merged[merged.length - 1] += tok;
      continue;
    }
    if (NO_LINE_END_RE.test(tok) && i + 1 < rawTokens.length && rawTokens[i + 1] !== ' ') {
      rawTokens[i + 1] = tok + rawTokens[i + 1];
      continue;
    }
    merged.push(tok);
  }
  return merged;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const tokens = tokenizeForWrap(text);
  if (tokens.length === 0) return [];

  const lines: string[] = [];
  let current = '';

  const pushOversizedToken = (token: string) => {
    if (current.trim()) {
      lines.push(current.trimEnd());
      current = '';
    }
    let chunk = '';
    for (const ch of token) {
      const test = chunk + ch;
      if (chunk && ctx.measureText(test).width > maxWidth) {
        lines.push(chunk);
        chunk = ch;
      } else {
        chunk = test;
      }
    }
    current = chunk;
  };

  for (const tok of tokens) {
    if (tok === ' ' && !current) continue;
    const candidate = current + tok;
    if (current && ctx.measureText(candidate.trimEnd()).width > maxWidth) {
      lines.push(current.trimEnd());
      if (tok === ' ') {
        current = '';
      } else if (ctx.measureText(tok).width > maxWidth) {
        current = '';
        pushOversizedToken(tok);
      } else {
        current = tok;
      }
    } else if (!current && ctx.measureText(tok).width > maxWidth) {
      pushOversizedToken(tok);
    } else {
      current = candidate;
    }
  }

  if (current.trim()) {
    lines.push(current.trimEnd());
  }
  return lines;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

type BookPageOp =
  | {
      type: 'cover';
      kicker: string;
      titleLines: string[];
      statsLine: string;
      y: number;
      artRect: { x: number; y: number; w: number; h: number } | null;
      dividerY: number;
    }
  | {
      type: 'chapterHeader';
      title: string;
      y: number;
      ruleY: number;
    }
  | {
      type: 'verse';
      verseNum: string;
      primaryLines: string[];
      secondaryLines: string[];
      y: number;
      secondaryTopY: number;
      secondaryBottomY: number;
    };

export async function exportCompleteBookToPdf(
  options: CompleteBookPdfOptions
): Promise<void> {
  if (options.chapters.length === 0) {
    throw new Error('No chapters available to export');
  }

  const ui = getUiStrings(options.lang);
  const isCjk =
    options.lang === 'zh' ||
    options.lang === 'zh-CN' ||
    options.lang === 'ja' ||
    options.lang === 'ko';

  const bodyFontFamily = isCjk
    ? '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", "Heiti SC", sans-serif'
    : 'Georgia, "Times New Roman", serif';
  const sansFontFamily =
    '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Arial, sans-serif';
  const secondaryFontFamily =
    '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", Georgia, sans-serif';

  const PAGE_W = 1190;
  const PAGE_H = 1684;
  const PAD_X = 88;
  const TOP_Y = 78;
  const BOTTOM_LIMIT = 1572;
  const FOOTER_RULE_Y = 1598;
  const FOOTER_TEXT_Y = 1628;
  const CONTENT_W = PAGE_W - PAD_X * 2;
  const GUTTER_W = 50;
  const VERSE_TEXT_W = CONTENT_W - GUTTER_W;
  const SEC_INDENT = 16;
  const SEC_TEXT_W = VERSE_TEXT_W - SEC_INDENT;

  const PRIMARY_FONT_PX = isCjk ? 23 : 22;
  const PRIMARY_LINE_H = isCjk ? 38 : 34;
  const SEC_FONT_PX = 19;
  const SEC_LINE_H = 30;
  const VERSE_GAP_AFTER = 12;

  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // Resolve optional cover artwork once
  const safeArtDataUrl = await resolveSafeRasterDataUrl(options.coverArtworkUrl);
  let coverImage: HTMLImageElement | null = null;
  if (safeArtDataUrl) {
    try {
      coverImage = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Artwork decode failed'));
        img.src = safeArtDataUrl;
      });
    } catch {
      coverImage = null;
    }
  }

  // Secondary chapter lookup map
  const secondaryChapterMap = new Map<number, Map<number, string>>();
  if (options.secondaryChapters) {
    for (const secCh of options.secondaryChapters) {
      const vMap = new Map<number, string>();
      for (const v of secCh.verses) {
        vMap.set(v.verse, v.text);
      }
      secondaryChapterMap.set(secCh.chapter, vMap);
    }
  }

  // Pass 1: Measure & paginate cleanly across A4 pages
  const pages: BookPageOp[][] = [];
  let currentOps: BookPageOp[] = [];
  let curY = TOP_Y;

  const pushNewPage = () => {
    if (currentOps.length > 0) {
      pages.push(currentOps);
      currentOps = [];
    }
    curY = TOP_Y;
  };

  // Cover block on Page 1
  const totalVerses = options.chapters.reduce((sum, ch) => sum + ch.verses.length, 0);
  const kicker = `${ui.appName}  ·  ${options.translation}${
    options.secondaryTranslation ? ` + ${options.secondaryTranslation}` : ''
  }`;
  const fullBookTitle =
    options.secondaryBookName && options.secondaryBookName !== options.bookName
      ? `${options.bookName}  /  ${options.secondaryBookName}`
      : options.bookName;

  ctx.font = `700 46px ${bodyFontFamily}`;
  const titleLines = wrapCanvasText(ctx, fullBookTitle, CONTENT_W);
  const statsLine = `${ui.chapterCountShort(options.chapters.length)}  ·  ${totalVerses} ${ui.versesUnit}`;

  let coverCursorY = curY;
  coverCursorY += 34; // kicker
  coverCursorY += titleLines.length * 56 + 10;
  coverCursorY += 34; // stats line

  let artRect: { x: number; y: number; w: number; h: number } | null = null;
  if (coverImage) {
    const artW = 680;
    const artH = Math.round((artW * 9) / 16); // 382
    coverCursorY += 12;
    artRect = { x: PAD_X, y: coverCursorY, w: artW, h: artH };
    coverCursorY += artH + 22;
  } else {
    coverCursorY += 10;
  }

  const dividerY = coverCursorY;
  curY = dividerY + 34;

  currentOps.push({
    type: 'cover',
    kicker,
    titleLines,
    statsLine,
    y: TOP_Y,
    artRect,
    dividerY,
  });

  // Pre-wrap and pack chapters + verses
  for (let chIdx = 0; chIdx < options.chapters.length; chIdx++) {
    const ch = options.chapters[chIdx];
    const secMap = secondaryChapterMap.get(ch.chapter);
    const chapterHeading = `${ch.bookName} ${ch.chapter}`;

    const preppedVerses = ch.verses.map((v) => {
      ctx.font = `${PRIMARY_FONT_PX}px ${bodyFontFamily}`;
      const primaryLines = wrapCanvasText(ctx, v.text, VERSE_TEXT_W);

      const secText = secMap?.get(v.verse);
      let secondaryLines: string[] = [];
      if (secText) {
        ctx.font = `${SEC_FONT_PX}px ${secondaryFontFamily}`;
        secondaryLines = wrapCanvasText(ctx, secText, SEC_TEXT_W);
      }

      const primaryHeight = Math.max(1, primaryLines.length) * PRIMARY_LINE_H;
      const secondaryHeight =
        secondaryLines.length > 0 ? 6 + secondaryLines.length * SEC_LINE_H : 0;
      const totalHeight = primaryHeight + secondaryHeight + VERSE_GAP_AFTER;

      return {
        verseNum: String(v.verse),
        primaryLines,
        secondaryLines,
        primaryHeight,
        totalHeight,
      };
    });

    const headerTopPad = chIdx === 0 ? 4 : 26;
    const headerHeight = headerTopPad + 54;
    const firstVerseHeight = preppedVerses[0]?.totalHeight ?? 0;

    // Keep chapter heading attached to at least its first verse
    if (
      currentOps.length > 0 &&
      curY + headerHeight + firstVerseHeight > BOTTOM_LIMIT
    ) {
      pushNewPage();
    }

    const headingY = curY + (curY === TOP_Y ? 4 : headerTopPad);
    const ruleY = headingY + 40;
    currentOps.push({
      type: 'chapterHeader',
      title: chapterHeading,
      y: headingY,
      ruleY,
    });
    curY = ruleY + 26;

    for (const pv of preppedVerses) {
      if (currentOps.length > 0 && curY + pv.totalHeight > BOTTOM_LIMIT) {
        pushNewPage();
      }

      const secondaryTopY = curY + pv.primaryHeight + 4;
      const secondaryBottomY =
        pv.secondaryLines.length > 0
          ? secondaryTopY + pv.secondaryLines.length * SEC_LINE_H - 4
          : secondaryTopY;

      currentOps.push({
        type: 'verse',
        verseNum: pv.verseNum,
        primaryLines: pv.primaryLines,
        secondaryLines: pv.secondaryLines,
        y: curY,
        secondaryTopY,
        secondaryBottomY,
      });

      curY += pv.totalHeight;
    }

    if (chIdx % 10 === 9) {
      await new Promise<void>((r) => window.setTimeout(r, 0));
    }
  }

  if (currentOps.length > 0) {
    pages.push(currentOps);
  }

  // Pass 2: Render each page onto the reused single canvas and write to jsPDF
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });
  const a4W = pdf.internal.pageSize.getWidth();
  const a4H = pdf.internal.pageSize.getHeight();
  const totalPages = pages.length;
  const footerLeft = `${options.bookName} · ${options.translation}${
    options.secondaryTranslation ? ` + ${options.secondaryTranslation}` : ''
  }`;

  for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    ctx.textBaseline = 'top';

    const ops = pages[pageIdx];
    for (const op of ops) {
      if (op.type === 'cover') {
        let cy = op.y;
        ctx.fillStyle = '#8c6252';
        ctx.font = `600 19px ${sansFontFamily}`;
        ctx.fillText(op.kicker, PAD_X, cy);
        cy += 34;

        ctx.fillStyle = '#3a2a24';
        ctx.font = `700 46px ${bodyFontFamily}`;
        for (const line of op.titleLines) {
          ctx.fillText(line, PAD_X, cy);
          cy += 56;
        }
        cy += 10;

        ctx.fillStyle = '#725548';
        ctx.font = `500 20px ${sansFontFamily}`;
        ctx.fillText(op.statsLine, PAD_X, cy);

        if (op.artRect && coverImage) {
          const { x, y, w, h } = op.artRect;
          ctx.save();
          drawRoundedRectPath(ctx, x, y, w, h, 10);
          ctx.clip();
          ctx.drawImage(coverImage, x, y, w, h);
          ctx.restore();

          ctx.strokeStyle = '#eaddd7';
          ctx.lineWidth = 2;
          drawRoundedRectPath(ctx, x, y, w, h, 10);
          ctx.stroke();
        }

        ctx.strokeStyle = '#eaddd7';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(PAD_X, op.dividerY);
        ctx.lineTo(PAGE_W - PAD_X, op.dividerY);
        ctx.stroke();
      } else if (op.type === 'chapterHeader') {
        ctx.fillStyle = '#3a2a24';
        ctx.font = `700 30px ${bodyFontFamily}`;
        ctx.fillText(op.title, PAD_X, op.y);

        ctx.strokeStyle = '#d2bab0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(PAD_X, op.ruleY);
        ctx.lineTo(PAD_X + 76, op.ruleY);
        ctx.stroke();
      } else if (op.type === 'verse') {
        ctx.fillStyle = '#8c6252';
        ctx.font = `700 17px ${sansFontFamily}`;
        ctx.textAlign = 'right';
        ctx.fillText(op.verseNum, PAD_X + GUTTER_W - 14, op.y + 4);
        ctx.textAlign = 'left';

        ctx.fillStyle = '#2f221d';
        ctx.font = `${PRIMARY_FONT_PX}px ${bodyFontFamily}`;
        let vy = op.y;
        for (const line of op.primaryLines) {
          ctx.fillText(line, PAD_X + GUTTER_W, vy);
          vy += PRIMARY_LINE_H;
        }

        if (op.secondaryLines.length > 0) {
          ctx.fillStyle = '#eaddd7';
          ctx.fillRect(
            PAD_X + GUTTER_W + 2,
            op.secondaryTopY + 2,
            3,
            Math.max(16, op.secondaryBottomY - op.secondaryTopY)
          );

          ctx.fillStyle = '#725548';
          ctx.font = `${SEC_FONT_PX}px ${secondaryFontFamily}`;
          let sy = op.secondaryTopY;
          for (const sline of op.secondaryLines) {
            ctx.fillText(sline, PAD_X + GUTTER_W + SEC_INDENT, sy);
            sy += SEC_LINE_H;
          }
        }
      }
    }

    // Page footer
    ctx.strokeStyle = '#ece3de';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PAD_X, FOOTER_RULE_Y);
    ctx.lineTo(PAGE_W - PAD_X, FOOTER_RULE_Y);
    ctx.stroke();

    ctx.fillStyle = '#8c6a5c';
    ctx.font = `500 17px ${sansFontFamily}`;
    ctx.fillText(footerLeft, PAD_X, FOOTER_TEXT_Y);

    ctx.textAlign = 'right';
    ctx.fillText(`${pageIdx + 1} / ${totalPages}`, PAGE_W - PAD_X, FOOTER_TEXT_Y);
    ctx.textAlign = 'left';

    const pageImg = canvas.toDataURL('image/jpeg', 0.84);
    if (pageIdx > 0) {
      pdf.addPage();
    }
    pdf.addImage(pageImg, 'JPEG', 0, 0, a4W, a4H);

    options.onProgress?.(pageIdx + 1, totalPages);
    if (pageIdx % 5 === 4) {
      await new Promise<void>((r) => window.setTimeout(r, 0));
    }
  }

  pdf.save(options.filename);
}

