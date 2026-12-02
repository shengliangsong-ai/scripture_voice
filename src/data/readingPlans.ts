import { BIBLE_BOOKS } from './bibleBooks';
import {
  ReadingPlanDay,
  ReadingPlanDefinition,
  ReadingPlanId,
} from '../types/scripture';

interface PassageRef {
  bookSlug: string;
  chapter: number;
}

function expandBooks(slugs: string[]): PassageRef[] {
  const list: PassageRef[] = [];
  for (const slug of slugs) {
    const book = BIBLE_BOOKS.find((b) => b.slug === slug);
    if (!book) continue;
    for (let ch = 1; ch <= book.chapters; ch++) {
      list.push({ bookSlug: book.slug, chapter: ch });
    }
  }
  return list;
}

function distributeAcrossDays(passages: PassageRef[], totalDays: number): ReadingPlanDay[] {
  const days: ReadingPlanDay[] = [];
  for (let d = 0; d < totalDays; d++) {
    const start = Math.floor((d * passages.length) / totalDays);
    const end = Math.floor(((d + 1) * passages.length) / totalDays);
    days.push({
      day: d + 1,
      passages: passages.slice(start, end),
    });
  }
  return days;
}

function buildPsalmsProverbsPlan(): ReadingPlanDay[] {
  const psalms = expandBooks(['psalm']);
  const proverbs = expandBooks(['proverbs']);
  const totalDays = 31;
  const days: ReadingPlanDay[] = [];
  for (let d = 0; d < totalDays; d++) {
    const pStart = Math.floor((d * psalms.length) / totalDays);
    const pEnd = Math.floor(((d + 1) * psalms.length) / totalDays);
    const prov = proverbs[d] ? [proverbs[d]] : [];
    days.push({
      day: d + 1,
      passages: [...psalms.slice(pStart, pEnd), ...prov],
    });
  }
  return days;
}

export const READING_PLANS: ReadingPlanDefinition[] = [
  {
    id: 'gospels_30',
    totalDays: 30,
    days: distributeAcrossDays(expandBooks(['matthew', 'mark', 'luke', 'john']), 30),
  },
  {
    id: 'psalms_proverbs_31',
    totalDays: 31,
    days: buildPsalmsProverbsPlan(),
  },
  {
    id: 'nt_90',
    totalDays: 90,
    days: distributeAcrossDays(
      expandBooks(BIBLE_BOOKS.filter((b) => b.testament === 'NT').map((b) => b.slug)),
      90
    ),
  },
  {
    id: 'bible_year',
    totalDays: 365,
    days: distributeAcrossDays(
      expandBooks(BIBLE_BOOKS.map((b) => b.slug)),
      365
    ),
  },
];

export function getReadingPlanById(id: ReadingPlanId): ReadingPlanDefinition {
  return READING_PLANS.find((p) => p.id === id) ?? READING_PLANS[0];
}
