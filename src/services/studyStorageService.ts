import {
  LastSessionState,
  ReadingHistoryItem,
  ReadingPlanProgressState,
  StudyStreakState,
  SupportedLang,
  VerseBookmark,
  VerseHighlight,
  VerseNote,
} from '../types/scripture';
import { getUiStrings } from '../data/uiStrings';

const DB_NAME = 'scripture_voice_study_db';
const DB_VERSION = 1;
const STORE_NAME = 'study_kv';

export const STUDY_STORAGE_KEYS = {
  history: 'scripture_voice_history_v1',
  bookmarks: 'scripture_voice_bookmarks_v1',
  highlights: 'scripture_voice_highlights_v1',
  notes: 'scripture_voice_notes_v1',
  readingPlans: 'scripture_voice_reading_plans_v1',
  streak: 'scripture_voice_streak_v1',
  lastSession: 'scripture_voice_last_session_v1',
} as const;

export type StudyKeyName = keyof typeof STUDY_STORAGE_KEYS;

export interface HydratedStudyLibrary {
  history?: ReadingHistoryItem[];
  bookmarks?: VerseBookmark[];
  highlights?: VerseHighlight[];
  notes?: VerseNote[];
  readingPlans?: ReadingPlanProgressState;
  streak?: StudyStreakState;
  lastSession?: LastSessionState;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;
let persistRequested = false;

function openStudyDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openStudyDb();
  if (!db) return undefined;
  return new Promise<T | undefined>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openStudyDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (persistRequested) return true;
  persistRequested = true;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      const already = (await navigator.storage.persisted?.()) ?? false;
      if (already) return true;
      return await navigator.storage.persist();
    }
  } catch {
    // Ignore unsupported environments
  }
  return false;
}

export function readLegacyLocalStorageKey<T>(key: StudyKeyName): T | undefined {
  try {
    const raw = localStorage.getItem(STUDY_STORAGE_KEYS[key]);
    if (!raw) return undefined;
    return JSON.parse(raw) as T;
  } catch {
    return undefined;
  }
}

export async function saveStudyKey<T>(key: StudyKeyName, value: T): Promise<void> {
  const storageKey = STUDY_STORAGE_KEYS[key];
  try {
    localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // Quota exceeded on localStorage; IndexedDB still stores full dataset
  }
  await idbSet(storageKey, value);
  if (key === 'notes' || key === 'bookmarks' || key === 'highlights') {
    void requestPersistentStorage();
  }
}

function mergeUniqueById<T extends { id: string }>(primary: T[], secondary: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of [...primary, ...secondary]) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

export async function hydrateStudyLibraryFromIndexedDb(): Promise<HydratedStudyLibrary> {
  const result: HydratedStudyLibrary = {};

  const [
    idbHistory,
    idbBookmarks,
    idbHighlights,
    idbNotes,
    idbPlans,
    idbStreak,
    idbLastSession,
  ] = await Promise.all([
    idbGet<ReadingHistoryItem[]>(STUDY_STORAGE_KEYS.history),
    idbGet<VerseBookmark[]>(STUDY_STORAGE_KEYS.bookmarks),
    idbGet<VerseHighlight[]>(STUDY_STORAGE_KEYS.highlights),
    idbGet<VerseNote[]>(STUDY_STORAGE_KEYS.notes),
    idbGet<ReadingPlanProgressState>(STUDY_STORAGE_KEYS.readingPlans),
    idbGet<StudyStreakState>(STUDY_STORAGE_KEYS.streak),
    idbGet<LastSessionState>(STUDY_STORAGE_KEYS.lastSession),
  ]);

  const lsHistory = readLegacyLocalStorageKey<ReadingHistoryItem[]>('history') ?? [];
  if (idbHistory && idbHistory.length > 0) {
    result.history = mergeUniqueById(idbHistory, lsHistory).slice(0, 50);
  } else if (lsHistory.length > 0) {
    result.history = lsHistory;
    await idbSet(STUDY_STORAGE_KEYS.history, lsHistory);
  }

  const lsBookmarks = readLegacyLocalStorageKey<VerseBookmark[]>('bookmarks') ?? [];
  if (idbBookmarks && idbBookmarks.length > 0) {
    result.bookmarks = mergeUniqueById(idbBookmarks, lsBookmarks).slice(0, 300);
  } else if (lsBookmarks.length > 0) {
    result.bookmarks = lsBookmarks;
    await idbSet(STUDY_STORAGE_KEYS.bookmarks, lsBookmarks);
  }

  const lsHighlights = readLegacyLocalStorageKey<VerseHighlight[]>('highlights') ?? [];
  if (idbHighlights && idbHighlights.length > 0) {
    result.highlights = mergeUniqueById(idbHighlights, lsHighlights).slice(0, 500);
  } else if (lsHighlights.length > 0) {
    result.highlights = lsHighlights;
    await idbSet(STUDY_STORAGE_KEYS.highlights, lsHighlights);
  }

  const lsNotes = readLegacyLocalStorageKey<VerseNote[]>('notes') ?? [];
  if (idbNotes && idbNotes.length > 0) {
    result.notes = mergeUniqueById(idbNotes, lsNotes).slice(0, 1000);
  } else if (lsNotes.length > 0) {
    result.notes = lsNotes;
    await idbSet(STUDY_STORAGE_KEYS.notes, lsNotes);
  }

  const lsPlans = readLegacyLocalStorageKey<ReadingPlanProgressState>('readingPlans');
  if (idbPlans) {
    result.readingPlans = idbPlans;
  } else if (lsPlans) {
    result.readingPlans = lsPlans;
    await idbSet(STUDY_STORAGE_KEYS.readingPlans, lsPlans);
  }

  const lsStreak = readLegacyLocalStorageKey<StudyStreakState>('streak');
  if (idbStreak) {
    result.streak = idbStreak;
  } else if (lsStreak) {
    result.streak = lsStreak;
    await idbSet(STUDY_STORAGE_KEYS.streak, lsStreak);
  }

  const lsLastSession = readLegacyLocalStorageKey<LastSessionState>('lastSession');
  if (idbLastSession) {
    result.lastSession = idbLastSession;
  } else if (lsLastSession) {
    result.lastSession = lsLastSession;
    await idbSet(STUDY_STORAGE_KEYS.lastSession, lsLastSession);
  }

  return result;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) - 1);
  return getLocalDateKey(dt);
}

export const DEFAULT_STREAK_STATE: StudyStreakState = {
  currentStreak: 0,
  longestStreak: 0,
  lastReadDate: '',
  activeDates: [],
};

export function recordTodayInStreak(prev: StudyStreakState): StudyStreakState {
  const today = getLocalDateKey();
  if (prev.lastReadDate === today && prev.currentStreak > 0) {
    return prev;
  }

  const yesterday = getPreviousDateKey(today);
  const nextCurrent =
    prev.lastReadDate === yesterday ? Math.max(1, prev.currentStreak + 1) : 1;
  const nextLongest = Math.max(prev.longestStreak, nextCurrent);
  const activeDates = prev.activeDates.includes(today)
    ? prev.activeDates
    : [...prev.activeDates, today].slice(-365);

  return {
    currentStreak: nextCurrent,
    longestStreak: nextLongest,
    lastReadDate: today,
    activeDates,
  };
}

export function buildStudyMarkdownExport({
  lang,
  notes,
  bookmarks,
  highlights,
}: {
  lang: SupportedLang;
  notes: VerseNote[];
  bookmarks: VerseBookmark[];
  highlights: VerseHighlight[];
}): string {
  const ui = getUiStrings(lang);
  const lines: string[] = [
    `# ${ui.appName} — ${ui.historyTitle}`,
    '',
    `Exported: ${new Date().toLocaleString()}`,
    '',
  ];

  lines.push(`## ${ui.notesTab} (${notes.length})`, '');
  if (notes.length === 0) {
    lines.push('_No study notes yet._', '');
  } else {
    for (const n of notes) {
      lines.push(`### ${n.reference} (${n.lang})`);
      lines.push(n.note);
      lines.push('');
    }
  }

  lines.push(`## ${ui.bookmarksTab} (${bookmarks.length})`, '');
  if (bookmarks.length === 0) {
    lines.push('_No bookmarks yet._', '');
  } else {
    for (const bm of bookmarks) {
      lines.push(`- **${bm.reference}** (${bm.lang}): "${bm.text}"`);
    }
    lines.push('');
  }

  lines.push(`## ${ui.highlightsTab} (${highlights.length})`, '');
  if (highlights.length === 0) {
    lines.push('_No highlights yet._', '');
  } else {
    for (const hl of highlights) {
      lines.push(`- **${hl.reference}** [${ui.highlightColors[hl.color]}]: "${hl.text}"`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
