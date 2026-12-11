/**
 * Computes safe character split indices for flowing long scripture verses across
 * paginated book leaves without breaking Latin words in half.
 */
export function getTextSplitBoundaries(text: string, isCjk: boolean): number[] {
  const len = text.length;
  if (len === 0) return [];

  const boundaries: number[] = [];
  if (isCjk) {
    // Prefer splitting after punctuation or character boundaries (excluding orphan closing quotes/punctuation)
    const leadingNoStart = /^[，。、；：！？）」』》〉】.,;:!?)\]"']/;
    for (let i = 1; i < len; i++) {
      const nextChar = text[i];
      if (!leadingNoStart.test(nextChar)) {
        boundaries.push(i);
      }
    }
    if (boundaries.length === 0 || boundaries[boundaries.length - 1] !== len) {
      boundaries.push(len);
    }
    return boundaries;
  }

  // Latin / spaced scripts: only break at whitespace transitions
  let inSpace = false;
  for (let i = 1; i < len; i++) {
    const isWs = /\s/.test(text[i]);
    if (isWs && !inSpace) {
      boundaries.push(i);
    }
    inSpace = isWs;
  }
  if (boundaries.length === 0 || boundaries[boundaries.length - 1] !== len) {
    boundaries.push(len);
  }
  return boundaries;
}

/**
 * Binary-searches the longest prefix from `boundaries` whose rendered DOM height
 * stays at or below `maxHeight`. Returns the split index or `0` if even the first unit overflows.
 */
export function findFittingPrefixLength(
  text: string,
  boundaries: number[],
  maxHeight: number,
  measurePrefixHeight: (candidateText: string) => number
): number {
  if (!text || boundaries.length === 0 || maxHeight <= 0) return 0;

  let lo = 0;
  let hi = boundaries.length - 1;
  let best = 0;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const endIdx = boundaries[mid];
    const candidate = text.slice(0, endIdx).trimEnd();
    if (!candidate) {
      lo = mid + 1;
      continue;
    }
    const h = measurePrefixHeight(candidate);
    if (h <= maxHeight) {
      best = endIdx;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  return best;
}
