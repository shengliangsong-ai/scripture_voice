import assert from 'node:assert/strict';
import test from 'node:test';
import { getAdjacentChapter } from '../src/data/bibleBooks';
import { parseBibleReferenceQuery } from '../src/services/offlineDataService';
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
import { CurrentStudyState, mergeStudyBackup } from '../src/utils/studyBackup';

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
