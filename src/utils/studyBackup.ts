import {
  ReadingHistoryItem,
  ReadingPlanProgressState,
  StudyBackupPayload,
  StudyStreakState,
  VerseBookmark,
  VerseHighlight,
  VerseNote,
} from '../types/scripture';

export interface CurrentStudyState {
  history: ReadingHistoryItem[];
  bookmarks: VerseBookmark[];
  highlights: VerseHighlight[];
  notes: VerseNote[];
  readingPlans: ReadingPlanProgressState;
  streak: StudyStreakState;
}

export interface MergedStudyResult {
  ok: boolean;
  count: number;
  nextHistory?: ReadingHistoryItem[];
  nextBookmarks?: VerseBookmark[];
  nextHighlights?: VerseHighlight[];
  nextNotes?: VerseNote[];
  nextReadingPlans?: ReadingPlanProgressState;
  nextStreak?: StudyStreakState;
}

function dedupeById<T extends { id?: string }>(items: T[], limit: number): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

export function mergeStudyBackup(
  jsonText: string,
  current: CurrentStudyState
): MergedStudyResult {
  try {
    const parsed = JSON.parse(jsonText) as Partial<StudyBackupPayload>;
    if (!parsed || parsed.version !== 1) {
      return { ok: false, count: 0 };
    }

    let count = 0;
    const result: MergedStudyResult = { ok: true, count: 0 };

    if (Array.isArray(parsed.history)) {
      result.nextHistory = dedupeById([...parsed.history, ...current.history], 50);
      count += parsed.history.length;
    }

    if (Array.isArray(parsed.bookmarks)) {
      result.nextBookmarks = dedupeById([...parsed.bookmarks, ...current.bookmarks], 300);
      count += parsed.bookmarks.length;
    }

    if (Array.isArray(parsed.highlights)) {
      result.nextHighlights = dedupeById([...parsed.highlights, ...current.highlights], 500);
      count += parsed.highlights.length;
    }

    if (Array.isArray(parsed.notes)) {
      result.nextNotes = dedupeById([...parsed.notes, ...current.notes], 1000);
      count += parsed.notes.length;
    }

    if (parsed.readingPlans && Array.isArray(parsed.readingPlans.completedDayKeys)) {
      const mergedKeys = Array.from(
        new Set([
          ...current.readingPlans.completedDayKeys,
          ...parsed.readingPlans.completedDayKeys.filter((k): k is string => typeof k === 'string'),
        ])
      );
      result.nextReadingPlans = {
        activePlanId: parsed.readingPlans.activePlanId ?? current.readingPlans.activePlanId,
        completedDayKeys: mergedKeys,
        startedAt: parsed.readingPlans.startedAt ?? current.readingPlans.startedAt,
      };
      count += parsed.readingPlans.completedDayKeys.length;
    }

    if (parsed.streak && typeof parsed.streak.longestStreak === 'number') {
      const mergedDates = Array.from(
        new Set([...current.streak.activeDates, ...(parsed.streak.activeDates ?? [])])
      ).slice(-365);
      result.nextStreak = {
        currentStreak: Math.max(current.streak.currentStreak, parsed.streak.currentStreak ?? 0),
        longestStreak: Math.max(current.streak.longestStreak, parsed.streak.longestStreak ?? 0),
        lastReadDate:
          (parsed.streak.lastReadDate ?? '') > current.streak.lastReadDate
            ? parsed.streak.lastReadDate!
            : current.streak.lastReadDate,
        activeDates: mergedDates,
      };
    }

    result.count = count;
    return result;
  } catch {
    return { ok: false, count: 0 };
  }
}
