import assert from 'node:assert/strict';
import test from 'node:test';
import { getAdjacentChapter } from '../src/data/bibleBooks';
import {
  getCachedChapterBundle,
  parseBibleReferenceQuery,
} from '../src/services/offlineDataService';
import {
  DEFAULT_STREAK_STATE,
  getLocalDateKey,
  recordTodayInStreak,
} from '../src/services/studyStorageService';
import {
  ensureChineseConverter,
  toSimplifiedChinese,
  toTraditionalChinese,
} from '../src/utils/chineseConverter';
import { parseChapterSessionFromUrl } from '../src/utils/deepLink';
import { buildPlainTextPassage } from '../src/utils/exportUtils';
import {
  buildSpokenChunks,
  findPositionForVerse,
  resolveDefaultAutoNext,
  splitTextForSpeech,
} from '../src/utils/speechHandoff';
import { findFittingPrefixLength, getTextSplitBoundaries } from '../src/utils/bookPagination';
import {
  canAttemptFullscreenToggle,
  shouldSyncNativeFullscreenExit,
  shouldUseNativeFullscreen,
} from '../src/utils/fullscreenState';
import { CurrentStudyState, mergeStudyBackup } from '../src/utils/studyBackup';
import {
  SOURCE_GITHUB_REPO_URL,
  buildCloningCertificate,
  getCloneAiPlaybook,
  suggestNextPatchVersion,
} from '../src/data/cloneGuideData';

test('parseBibleReferenceQuery resolves English, abbreviated, and CJK references', async () => {
  const john = parseBibleReferenceQuery('John 3:16');
  assert.ok(john);
  assert.equal(john.book.slug, 'john');
  assert.equal(john.chapter, 3);
  assert.equal(john.verse, 16);

  const psalm = parseBibleReferenceQuery('ps 23');
  assert.ok(psalm);
  assert.equal(psalm.book.slug, 'psalm');
  assert.equal(psalm.chapter, 23);
  assert.equal(psalm.verse, undefined);

  assert.equal(parseBibleReferenceQuery('Genesis 999'), null);
  assert.equal(parseBibleReferenceQuery(''), null);

  await ensureChineseConverter('t2cn');
  const tradGen = parseBibleReferenceQuery('創世記 1:1');
  assert.ok(tradGen);
  assert.equal(tradGen.book.slug, 'genesis');
  assert.equal(tradGen.chapter, 1);
  assert.equal(tradGen.verse, 1);
});

test('Chinese converter lazily loads OpenCC and converts both directions accurately', async () => {
  await ensureChineseConverter('both');
  const trad = toTraditionalChinese('起初神创造天地');
  assert.equal(trad, '起初神創造天地');
  const simp = toSimplifiedChinese(trad);
  assert.equal(simp, '起初神创造天地');
});

test('getAdjacentChapter handles intra-book, cross-book, and canon boundary navigation', () => {
  assert.equal(getAdjacentChapter('genesis', 1, 'prev'), null);
  assert.deepEqual(getAdjacentChapter('genesis', 50, 'next'), {
    bookSlug: 'exodus',
    chapter: 1,
  });
  assert.deepEqual(getAdjacentChapter('exodus', 1, 'prev'), {
    bookSlug: 'genesis',
    chapter: 50,
  });
  assert.equal(getAdjacentChapter('revelation', 22, 'next'), null);
});

test('recordTodayInStreak initializes, continues consecutive days, and resets after gaps', () => {
  const today = getLocalDateKey(new Date());
  const yesterdayDt = new Date();
  yesterdayDt.setDate(yesterdayDt.getDate() - 1);
  const yesterday = getLocalDateKey(yesterdayDt);

  const day1 = recordTodayInStreak(DEFAULT_STREAK_STATE);
  assert.equal(day1.currentStreak, 1);
  assert.equal(day1.longestStreak, 1);
  assert.equal(day1.lastReadDate, today);

  // Calling again today should be a no-op
  assert.equal(recordTodayInStreak(day1), day1);

  // Consecutive day from yesterday increments streak
  const continued = recordTodayInStreak({
    currentStreak: 4,
    longestStreak: 6,
    lastReadDate: yesterday,
    activeDates: [yesterday],
  });
  assert.equal(continued.currentStreak, 5);
  assert.equal(continued.longestStreak, 6);

  // Gap resets currentStreak to 1 while retaining longestStreak
  const afterGap = recordTodayInStreak({
    currentStreak: 5,
    longestStreak: 12,
    lastReadDate: '2020-01-01',
    activeDates: ['2020-01-01'],
  });
  assert.equal(afterGap.currentStreak, 1);
  assert.equal(afterGap.longestStreak, 12);
});

test('mergeStudyBackup validates payloads, deduplicates records, and merges plans & streaks', () => {
  const baseState: CurrentStudyState = {
    history: [
      {
        id: 'john_3_en',
        bookSlug: 'john',
        chapter: 3,
        reference: 'John 3',
        lang: 'en',
        visitedAt: 1000,
      },
    ],
    bookmarks: [],
    highlights: [],
    notes: [],
    readingPlans: {
      activePlanId: 'gospels_30',
      completedDayKeys: ['gospels_30:1'],
      startedAt: 500,
    },
    streak: {
      currentStreak: 2,
      longestStreak: 4,
      lastReadDate: '2026-01-01',
      activeDates: ['2026-01-01'],
    },
  };

  assert.deepEqual(mergeStudyBackup('{bad json', baseState), { ok: false, count: 0 });
  assert.deepEqual(mergeStudyBackup(JSON.stringify({ version: 2 }), baseState), {
    ok: false,
    count: 0,
  });

  const payload = JSON.stringify({
    version: 1,
    history: [
      {
        id: 'john_3_en',
        bookSlug: 'john',
        chapter: 3,
        reference: 'John 3',
        lang: 'en',
        visitedAt: 2000,
      },
      {
        id: 'psalm_23_en',
        bookSlug: 'psalm',
        chapter: 23,
        reference: 'Psalms 23',
        lang: 'en',
        visitedAt: 3000,
      },
    ],
    bookmarks: [
      {
        id: 'psalm_23_1_en',
        bookSlug: 'psalm',
        chapter: 23,
        verse: 1,
        reference: 'Psalms 23:1',
        text: 'Yahweh is my shepherd.',
        lang: 'en',
        savedAt: 3000,
      },
    ],
    readingPlans: {
      activePlanId: 'psalms_proverbs_31',
      completedDayKeys: ['gospels_30:1', 'gospels_30:2'],
      startedAt: 900,
    },
    streak: {
      currentStreak: 5,
      longestStreak: 8,
      lastReadDate: '2026-02-01',
      activeDates: ['2026-01-01', '2026-02-01'],
    },
  });

  const merged = mergeStudyBackup(payload, baseState);
  assert.equal(merged.ok, true);
  assert.equal(merged.nextHistory?.length, 2);
  assert.equal(merged.nextHistory?.[0]?.visitedAt, 2000);
  assert.equal(merged.nextBookmarks?.length, 1);
  assert.deepEqual(merged.nextReadingPlans?.completedDayKeys, ['gospels_30:1', 'gospels_30:2']);
  assert.equal(merged.nextStreak?.longestStreak, 8);
  assert.equal(merged.nextStreak?.lastReadDate, '2026-02-01');
});

test('parseChapterSessionFromUrl and buildPlainTextPassage produce expected output', () => {
  const parsed = parseChapterSessionFromUrl('?book=1cor&chapter=13&verse=4&lang=zh&view=book');
  assert.deepEqual(parsed, {
    bookSlug: '1corinthians',
    chapter: 13,
    verse: 4,
    lang: 'zh',
    view: 'book',
  });

  const refParsed = parseChapterSessionFromUrl('?ref=Psalm%2023:1');
  assert.equal(refParsed.bookSlug, 'psalm');
  assert.equal(refParsed.chapter, 23);
  assert.equal(refParsed.verse, 1);

  const exported = buildPlainTextPassage(
    {
      bookSlug: 'psalm',
      bookName: 'Psalms',
      chapter: 23,
      lang: 'en',
      translation: 'WEB',
      isPreseeded: true,
      verses: [{ verse: 1, text: 'Yahweh is my shepherd.' }],
    },
    {
      length: 5,
      title: 'Led by the Shepherd',
      estimatedMinutes: 5,
      historicalBackground: 'Davidic psalm.',
      theologicalContext: 'Divine providence.',
      practicalApplication: 'Trust daily.',
      reflectionPrayer: 'Amen.',
    }
  );
  assert.match(exported, /Psalms 23 \(WEB\)/);
  assert.match(exported, /1\. Yahweh is my shepherd\./);
  assert.match(exported, /Led by the Shepherd/);
});

test('splitTextForSpeech preserves natural sentences and findPositionForVerse locates target verses', () => {
  const shortVerse = 'Yahweh is my shepherd, I shall lack nothing.';
  assert.deepEqual(splitTextForSpeech(shortVerse, false), [shortVerse]);

  // CJK verse up to 110 chars should stay whole without comma chopping
  const cjkVerse = '耶和華是我的牧者，我必不致缺乏。他使我躺臥在青草地上，領我在可安歇的水邊。';
  assert.deepEqual(splitTextForSpeech(cjkVerse, true), [cjkVerse]);

  // Long English verse splits cleanly on sentence/clause boundaries
  const longLatin =
    'For God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish, but have eternal life. ' +
    'For God did not send his Son into the world to judge the world, but that the world should be saved through him.';
  const splitLatin = splitTextForSpeech(longLatin, false);
  assert.ok(splitLatin.length >= 2);
  assert.ok(splitLatin.every((chunk) => chunk.length <= 220));

  const segs = [
    {
      part: 1,
      totalParts: 2,
      role: 'scripture' as const,
      voice: 'Voice',
      label: 'Part 1',
      durationSec: 20,
      bcp47: 'en-US',
      lang: 'en' as const,
      spokenLines: ['Psalms, chapter 23.', 'Yahweh is my shepherd.'],
      spokenVerseNumbers: [1, 1],
    },
    {
      part: 2,
      totalParts: 2,
      role: 'scripture' as const,
      voice: 'Voice',
      label: 'Part 2',
      durationSec: 20,
      bcp47: 'en-US',
      lang: 'en' as const,
      spokenLines: ['He restores my soul.', 'Even though I walk through the valley.'],
      spokenVerseNumbers: [3, 4],
    },
  ];
  assert.equal(buildSpokenChunks(segs[0]).length, 2);
  assert.deepEqual(findPositionForVerse(segs, 4), { segIndex: 1, chunkIndex: 1 });
  assert.deepEqual(findPositionForVerse(segs, undefined), { segIndex: 0, chunkIndex: 0 });
});

test('bookPagination splits overflowing verses cleanly without breaking words or punctuation', () => {
  const english = 'In the beginning God created the heavens and the earth.';
  const latinBounds = getTextSplitBoundaries(english, false);
  const segments = latinBounds.map((end, idx) =>
    english.slice(idx === 0 ? 0 : latinBounds[idx - 1], end).trim()
  );
  assert.ok(segments.every((word) => !word.includes(' ')));
  assert.equal(latinBounds[latinBounds.length - 1], english.length);

  // Mock layout measurer: each line fits 22 chars at 24px/line; page room allows 2 lines (48px)
  const fitLen = findFittingPrefixLength(english, latinBounds, 48, (candidate) => {
    const lines = Math.max(1, Math.ceil(candidate.length / 22));
    return lines * 24;
  });
  const head = english.slice(0, fitLen).trimEnd();
  const tail = english.slice(fitLen).trimStart();
  assert.ok(head.length > 0 && head.length <= 44);
  // Split index lands cleanly before whitespace so words are never broken mid-word
  assert.equal(english.charAt(fitLen), ' ');
  assert.equal(`${head} ${tail}`, english);
  assert.equal(
    findFittingPrefixLength(english, latinBounds, 10, () => 24),
    0
  );

  // CJK keeps closing punctuation attached to the preceding character instead of orphaning on the next page
  const chinese = '起初，神創造天地。';
  const cjkBounds = getTextSplitBoundaries(chinese, true);
  assert.ok(!cjkBounds.includes(2)); // Index 2 is right before '，'
  assert.ok(cjkBounds.includes(3)); // Keeps '，' attached to '起初'
  assert.ok(!cjkBounds.includes(8)); // Index 8 is right before '。'
  assert.equal(cjkBounds[cjkBounds.length - 1], chinese.length);
});

test('continuous audiobook defaults autoNext to true unless explicitly disabled', () => {
  assert.equal(resolveDefaultAutoNext(undefined), true);
  assert.equal(resolveDefaultAutoNext(true), true);
  assert.equal(resolveDefaultAutoNext(false), false);
  assert.equal(getCachedChapterBundle('genesis', 1, 'en'), null);
});

test('fullscreen state avoids native WebKit loop on iOS/standalone PWA and guards rapid transitions', () => {
  assert.equal(
    shouldUseNativeFullscreen({ isIos: true, isStandalone: false, hasNativeApi: true }),
    false
  );
  assert.equal(
    shouldUseNativeFullscreen({ isIos: false, isStandalone: true, hasNativeApi: true }),
    false
  );
  assert.equal(
    shouldUseNativeFullscreen({ isIos: false, isStandalone: false, hasNativeApi: true }),
    true
  );

  // Cooldown & in-flight transition lock prevent double-tap / ghost-click oscillation
  assert.equal(
    canAttemptFullscreenToggle({ now: 1200, lastToggleAt: 1000, inFlight: false }),
    false
  );
  assert.equal(
    canAttemptFullscreenToggle({ now: 1500, lastToggleAt: 1000, inFlight: true }),
    false
  );
  assert.equal(
    canAttemptFullscreenToggle({ now: 1500, lastToggleAt: 1000, inFlight: false }),
    true
  );

  // Mid-transition fullscreenchange must not bounce state back to false
  assert.equal(
    shouldSyncNativeFullscreenExit({
      currentIsFullScreen: true,
      enteredNativeFs: true,
      hasFullscreenElement: false,
      inFlight: true,
    }),
    false
  );
  assert.equal(
    shouldSyncNativeFullscreenExit({
      currentIsFullScreen: true,
      enteredNativeFs: true,
      hasFullscreenElement: false,
      inFlight: false,
    }),
    true
  );
});

test('clone guide increments version and formats certificate and AI playbook cleanly', () => {
  assert.equal(suggestNextPatchVersion('1.4.0'), '1.4.1');
  assert.equal(suggestNextPatchVersion('v2.0.9'), '2.0.10');

  const playbook = getCloneAiPlaybook('1.4.0');
  assert.ok(playbook.includes(SOURCE_GITHUB_REPO_URL));
  assert.ok(playbook.includes('1.4.1'));

  const cert = buildCloningCertificate({
    recipientName: 'Alex Rivera',
    forkedRepoUrl: 'https://github.com/alex/scripture_voice',
    liveAppUrl: 'https://alex-bible.run.app',
    newVersion: '1.4.1',
    issuedDate: '2026-12-13',
  });
  assert.match(cert, /CERTIFICATE OF WEB APP CLONING/);
  assert.match(cert, /Alex Rivera/);
  assert.match(cert, /v1\.4\.1/);
  assert.ok(cert.includes(SOURCE_GITHUB_REPO_URL));
  assert.ok(cert.includes('https://alex-bible.run.app'));
});
