import { CalendarCheck, Check, ChevronRight, X } from 'lucide-react';
import { useEffect } from 'react';
import { getBookBySlug, getBookName } from '../data/bibleBooks';
import { READING_PLANS, getReadingPlanById } from '../data/readingPlans';
import { getUiStrings } from '../data/uiStrings';
import {
  ReadingPlanId,
  ReadingPlanProgressState,
  StudyStreakState,
  SupportedLang,
} from '../types/scripture';

interface ReadingPlansModalProps {
  lang: SupportedLang;
  isOpen: boolean;
  progress: ReadingPlanProgressState;
  streak: StudyStreakState;
  onSelectPlan: (planId: ReadingPlanId) => void;
  onToggleDayCompleted: (planId: ReadingPlanId, day: number) => void;
  onOpenPassage: (bookSlug: string, chapter: number) => void;
  onClose: () => void;
}

export function ReadingPlansModal({
  lang,
  isOpen,
  progress,
  streak,
  onSelectPlan,
  onToggleDayCompleted,
  onOpenPassage,
  onClose,
}: ReadingPlansModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const ui = getUiStrings(lang);
  const activePlan = getReadingPlanById(progress.activePlanId);
  const completedSet = new Set(progress.completedDayKeys);

  const countCompletedForPlan = (planId: ReadingPlanId): number => {
    const prefix = `${planId}:`;
    let count = 0;
    for (const k of completedSet) {
      if (k.startsWith(prefix)) count += 1;
    }
    return count;
  };

  const activeDoneCount = countCompletedForPlan(activePlan.id);
  const activePercent = Math.min(
    100,
    Math.round((activeDoneCount / Math.max(1, activePlan.totalDays)) * 100)
  );
  const nextDay =
    activePlan.days.find((d) => !completedSet.has(`${activePlan.id}:${d.day}`)) ??
    activePlan.days[activePlan.days.length - 1];

  const formatPassageLabel = (bookSlug: string, chapter: number) => {
    const book = getBookBySlug(bookSlug);
    return `${book ? getBookName(book, lang) : bookSlug} ${chapter}`;
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-bible-900/40 dark:bg-black/65 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reading-plans-title"
        className="relative z-10 w-full max-w-2xl max-h-[88vh] bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] rounded-xl shadow-xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-bible-200 dark:border-[#362e29] flex items-start justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <CalendarCheck className="w-5 h-5 text-bible-700 dark:text-[#c7b5a8] mt-0.5 shrink-0" />
            <div>
              <h2
                id="reading-plans-title"
                className="font-display text-lg font-semibold text-bible-900 dark:text-[#f3ece6] text-balance"
              >
                {ui.readingPlansTitle}
              </h2>
              <p className="text-xs text-bible-600 dark:text-[#b8a597] mt-0.5">{ui.readingPlansSubtitle}</p>
              {streak.currentStreak > 0 && (
                <p className="text-xs text-bible-700 dark:text-[#c7b5a8] font-medium mt-1 tabular-nums">
                  {ui.streakDaysLabel(streak.currentStreak)} ·{' '}
                  {ui.longestStreakLabel(streak.longestStreak)}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ui.closeHistoryAria}
            className="inline-flex items-center justify-center w-9 h-9 rounded-md text-bible-700 dark:text-[#c7b5a8] hover:bg-bible-100 dark:hover:bg-[#2d2723] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto parchment-scrollbar p-6 space-y-6">
          {/* Plan Switcher */}
          <div className="grid sm:grid-cols-2 gap-2.5">
            {READING_PLANS.map((plan) => {
              const meta = ui.planMetadata[plan.id];
              const isSelected = plan.id === activePlan.id;
              const done = countCompletedForPlan(plan.id);
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => onSelectPlan(plan.id)}
                  aria-label={ui.planSelectAria(meta.title)}
                  aria-pressed={isSelected}
                  className={`text-left p-3.5 rounded-lg border transition-colors ${
                    isSelected
                      ? 'bg-bible-50 dark:bg-[#241f1c] border-bible-700 dark:border-[#8e6a59]'
                      : 'bg-white dark:bg-[#161412] border-bible-200 dark:border-[#362e29] hover:bg-[#FAFAF9] dark:hover:bg-[#201c19]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-bible-900 dark:text-[#f3ece6]">
                      {meta.title}
                    </span>
                    <span className="text-[11px] font-medium text-bible-600 dark:text-[#b8a597] tabular-nums shrink-0">
                      {done}/{plan.totalDays}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-bible-600 dark:text-[#b8a597] leading-snug">{meta.subtitle}</p>
                </button>
              );
            })}
          </div>

          {/* Active Plan Progress & Up Next */}
          <div className="p-4 bg-[#FAFAF9] dark:bg-[#161412] border border-bible-200 dark:border-[#362e29] rounded-lg space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-bible-500 dark:text-[#9c897c] font-medium">
                  {ui.planNextUpLabel} · {ui.planDayLabel(nextDay.day)}
                </p>
                <p className="text-xs font-medium text-bible-800 dark:text-[#e3d7cd] mt-0.5 tabular-nums">
                  {ui.planProgressSummary(activeDoneCount, activePlan.totalDays)} ({activePercent}%)
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleDayCompleted(activePlan.id, nextDay.day)}
                className={`inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                  completedSet.has(`${activePlan.id}:${nextDay.day}`)
                    ? 'bg-bible-800 border-bible-800 dark:bg-[#7c5c4c] dark:border-[#7c5c4c] text-white hover:bg-bible-900 dark:hover:bg-[#8e6a59]'
                    : 'bg-white dark:bg-[#241f1c] border-bible-300 dark:border-[#493e37] text-bible-900 dark:text-[#f3ece6] hover:bg-bible-100 dark:hover:bg-[#2d2723]'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {completedSet.has(`${activePlan.id}:${nextDay.day}`)
                    ? ui.planCompletedBadge
                    : ui.planMarkDone}
                </span>
              </button>
            </div>

            <div className="w-full h-1.5 bg-bible-200 dark:bg-[#2d2723] rounded-full overflow-hidden">
              <div
                className="h-full bg-bible-800 dark:bg-[#8e6a59] transition-all duration-200"
                style={{ width: `${activePercent}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {nextDay.passages.map((p) => (
                <button
                  key={`${p.bookSlug}_${p.chapter}`}
                  type="button"
                  onClick={() => {
                    onOpenPassage(p.bookSlug, p.chapter);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] hover:bg-bible-100 dark:hover:bg-[#2d2723] rounded-md transition-colors whitespace-nowrap"
                >
                  <span>{formatPassageLabel(p.bookSlug, p.chapter)}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-bible-500 dark:text-[#9c897c]" />
                </button>
              ))}
            </div>
          </div>

          {/* Full Daily Schedule */}
          <div className="border border-bible-200 dark:border-[#362e29] rounded-lg divide-y divide-bible-100 dark:divide-[#2a2420] max-h-72 overflow-y-auto parchment-scrollbar">
            {activePlan.days.map((d) => {
              const isDone = completedSet.has(`${activePlan.id}:${d.day}`);
              return (
                <div
                  key={d.day}
                  className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#1c1917] hover:bg-[#FAFAF9] dark:hover:bg-[#241f1c]"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => onToggleDayCompleted(activePlan.id, d.day)}
                      aria-label={`${ui.planDayLabel(d.day)} ${ui.planMarkDone}`}
                      aria-pressed={isDone}
                      className={`inline-flex items-center justify-center w-6 h-6 rounded border transition-colors shrink-0 ${
                        isDone
                          ? 'bg-bible-800 border-bible-800 dark:bg-[#7c5c4c] dark:border-[#7c5c4c] text-white'
                          : 'bg-white dark:bg-[#241f1c] border-bible-300 dark:border-[#493e37] text-transparent hover:border-bible-600 dark:hover:border-[#8e6a59]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-semibold text-bible-900 dark:text-[#f3ece6] tabular-nums w-16 shrink-0">
                      {ui.planDayLabel(d.day)}
                    </span>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      {d.passages.map((p) => (
                        <button
                          key={`${d.day}_${p.bookSlug}_${p.chapter}`}
                          type="button"
                          onClick={() => {
                            onOpenPassage(p.bookSlug, p.chapter);
                            onClose();
                          }}
                          className={`text-xs hover:underline underline-offset-4 whitespace-nowrap ${
                            isDone
                              ? 'text-bible-500 dark:text-[#8c7a6e]'
                              : 'text-bible-800 dark:text-[#e3d7cd] font-medium'
                          }`}
                        >
                          {formatPassageLabel(p.bookSlug, p.chapter)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
