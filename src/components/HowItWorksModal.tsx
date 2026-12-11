import { BookOpen, Cpu, Globe2, HardDrive, Headphones, Keyboard, RefreshCw, Search, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { getUiStrings } from '../data/uiStrings';
import { useAccessibleDialog } from '../hooks/useAccessibleDialog';
import { SupportedLang } from '../types/scripture';
import { reloadLatestAppVersion } from '../utils/appRefresh';

interface HowItWorksModalProps {
  lang: SupportedLang;
  isOpen: boolean;
  onClose: () => void;
}

export function HowItWorksModal({ lang, isOpen, onClose }: HowItWorksModalProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useAccessibleDialog(isOpen, onClose, dialogRef);
  if (!isOpen) return null;
  const ui = getUiStrings(lang);
  const hw = ui.howItWorks;
  const cardIcons = [BookOpen, Search, Headphones, HardDrive];

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await reloadLatestAppVersion();
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-bible-900/40 dark:bg-black/65 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-it-works-title"
        className="relative z-10 w-full max-w-2xl bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] rounded-xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className="px-6 py-4 border-b border-bible-200 dark:border-[#362e29] flex items-center justify-between bg-[#FAFAF9] dark:bg-[#161412]">
          <h2 id="how-it-works-title" className="font-display text-lg font-semibold text-bible-900 dark:text-[#f3ece6]">
            {hw.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={ui.closeDialogAria}
            className="inline-flex items-center justify-center w-9 h-9 rounded-md text-bible-700 dark:text-[#c7b5a8] hover:bg-bible-100 dark:hover:bg-[#2d2723] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto parchment-scrollbar space-y-5 text-sm text-bible-800 dark:text-[#dfd3c9] leading-relaxed">
          <p className="font-serif text-[15px] text-bible-900 dark:text-[#f3ece6]">
            {hw.leadBeforeBold}
            <strong>{hw.leadBold}</strong>
            {hw.leadAfterBold}
          </p>

          <div className="grid sm:grid-cols-2 gap-4">
            {hw.cards.map((card, idx) => {
              const Icon = cardIcons[idx] ?? BookOpen;
              return (
                <div
                  key={card.title}
                  className="p-4 bg-[#FAFAF9] dark:bg-[#161412] border border-bible-200 dark:border-[#362e29] rounded-lg space-y-1.5"
                >
                  <div className="flex items-center gap-2 font-semibold text-xs text-bible-900 dark:text-[#f3ece6]">
                    <Icon className="w-4 h-4 text-bible-700 dark:text-[#c7b5a8]" />
                    <span>{card.title}</span>
                  </div>
                  <p className="text-xs text-bible-700 dark:text-[#c7b5a8]">
                    {card.body}
                    {card.code && <code className="text-bible-900 dark:text-[#f3ece6]">{card.code}</code>}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="p-4 bg-[#FAFAF9] dark:bg-[#161412] border border-bible-200 dark:border-[#362e29] rounded-lg space-y-2.5">
            <div className="flex items-center gap-2 font-semibold text-xs text-bible-900 dark:text-[#f3ece6]">
              <Keyboard className="w-4 h-4 text-bible-700 dark:text-[#c7b5a8]" />
              <span>{hw.shortcutsTitle}</span>
            </div>
            <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
              {hw.shortcuts.map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-3">
                  <dt className="text-bible-700 dark:text-[#c7b5a8]">{item.label}</dt>
                  <dd className="flex items-center gap-1 shrink-0">
                    {item.keys.map((k, i) => (
                      <span key={k} className="inline-flex items-center gap-1">
                        {i > 0 && <span className="text-bible-400 dark:text-[#7c6b60]">/</span>}
                        <kbd className="inline-flex items-center justify-center min-w-[1.5rem] h-6 px-1.5 font-mono text-[11px] font-medium text-bible-900 dark:text-[#f3ece6] bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#3d342e] rounded shadow-2xs">
                          {k}
                        </kbd>
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="p-4 bg-[#FAFAF9] dark:bg-[#161412] border border-bible-200 dark:border-[#362e29] rounded-lg space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-xs text-bible-900 dark:text-[#f3ece6]">
              <Globe2 className="w-4 h-4 text-bible-700 dark:text-[#c7b5a8]" />
              <span>{hw.scopeTitle}</span>
            </div>
            <p className="text-xs text-bible-700 dark:text-[#c7b5a8]">{hw.scopeDesc}</p>
          </div>

          <div className="p-4 bg-bible-50 dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-lg space-y-2">
            <div className="flex items-center gap-2 font-semibold text-xs text-bible-900 dark:text-[#f3ece6]">
              <Cpu className="w-4 h-4 text-bible-700 dark:text-[#c7b5a8]" />
              <span>{hw.pipelineTitle}</span>
            </div>
            <p className="text-xs text-bible-700 dark:text-[#c7b5a8]">{hw.pipelineDesc}</p>
            <pre className="p-2.5 bg-white dark:bg-[#161412] border border-bible-200 dark:border-[#362e29] rounded text-xs text-bible-900 dark:text-[#f3ece6] overflow-x-auto">
              npm run pregenerate -- --chapters=genesis_1,psalm_23 --langs=en,zh-CN
            </pre>
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <span className="text-[11px] text-bible-500 dark:text-[#9c897c] font-mono tabular-nums">
              v{__APP_VERSION__} · {__BUILD_TIME__}
            </span>
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={isRefreshing}
              aria-label={ui.refreshAppAria}
              title={ui.refreshAppTooltip}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium text-bible-800 dark:text-[#e3d7cd] bg-bible-50 dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] hover:bg-bible-100 dark:hover:bg-[#2f2824] disabled:opacity-60 rounded-md transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8] ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? ui.refreshingAppLabel : ui.refreshAppButton}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
