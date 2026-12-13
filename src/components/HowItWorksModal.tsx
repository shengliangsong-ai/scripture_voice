import {
  Award,
  BookOpen,
  Bot,
  Check,
  Copy,
  Cpu,
  Globe2,
  HardDrive,
  Headphones,
  Keyboard,
  RefreshCw,
  Rocket,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildCloningCertificate,
  getCloneAiPlaybook,
  getCloneGuideStrings,
  suggestNextPatchVersion,
} from '../data/cloneGuideData';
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
  const [activeTab, setActiveTab] = useState<'overview' | 'clone'>('overview');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'ai' | 'cert' | null>(null);

  const [builderName, setBuilderName] = useState('');
  const [forkRepoUrl, setForkRepoUrl] = useState('');
  const [liveSiteUrl, setLiveSiteUrl] = useState('');
  const [clonedVersion, setClonedVersion] = useState(() =>
    suggestNextPatchVersion(__APP_VERSION__)
  );

  const copyTimerRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useAccessibleDialog(isOpen, onClose, dialogRef);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const aiPlaybook = useMemo(() => getCloneAiPlaybook(__APP_VERSION__), []);
  const certificateText = useMemo(
    () =>
      buildCloningCertificate({
        recipientName: builderName,
        forkedRepoUrl: forkRepoUrl,
        liveAppUrl: liveSiteUrl,
        newVersion: clonedVersion,
      }),
    [builderName, forkRepoUrl, liveSiteUrl, clonedVersion]
  );

  if (!isOpen) return null;

  const ui = getUiStrings(lang);
  const hw = ui.howItWorks;
  const cg = getCloneGuideStrings(lang);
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

  const handleCopyText = async (text: string, key: 'ai' | 'cert') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedKey(null);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      // Clipboard unavailable in restricted context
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
        className="relative z-10 w-full max-w-3xl bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] rounded-xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className="px-6 py-4 border-b border-bible-200 dark:border-[#362e29] flex items-center justify-between gap-3 bg-[#FAFAF9] dark:bg-[#161412]">
          <h2
            id="how-it-works-title"
            className="font-display text-lg font-semibold text-bible-900 dark:text-[#f3ece6] truncate"
          >
            {activeTab === 'overview' ? hw.title : cg.tabCloneGuide}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={ui.closeDialogAria}
            className="inline-flex items-center justify-center w-9 h-9 rounded-md text-bible-700 dark:text-[#c7b5a8] hover:bg-bible-100 dark:hover:bg-[#2d2723] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label={hw.title}
          className="px-6 pt-3 pb-2 border-b border-bible-200 dark:border-[#362e29] bg-[#FAFAF9]/70 dark:bg-[#161412]/70 flex items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'overview'}
            onClick={() => setActiveTab('overview')}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-bible-800 dark:bg-[#7c5c4c] text-white'
                : 'text-bible-700 dark:text-[#c7b5a8] hover:bg-bible-100 dark:hover:bg-[#2d2723]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{cg.tabOverview}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'clone'}
            onClick={() => setActiveTab('clone')}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'clone'
                ? 'bg-bible-800 dark:bg-[#7c5c4c] text-white'
                : 'text-bible-700 dark:text-[#c7b5a8] hover:bg-bible-100 dark:hover:bg-[#2d2723]'
            }`}
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>{cg.tabCloneGuide}</span>
          </button>
        </div>

        <div className="p-6 overflow-y-auto parchment-scrollbar space-y-5 text-sm text-bible-800 dark:text-[#dfd3c9] leading-relaxed">
          {activeTab === 'overview' ? (
            <>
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
                        {card.code && (
                          <code className="text-bible-900 dark:text-[#f3ece6]">{card.code}</code>
                        )}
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
                            {i > 0 && (
                              <span className="text-bible-400 dark:text-[#7c6b60]">/</span>
                            )}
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
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <h3 className="font-display text-base font-semibold text-bible-900 dark:text-[#f3ece6]">
                  {cg.humanSectionTitle}
                </h3>
                <p className="text-xs text-bible-700 dark:text-[#c7b5a8]">
                  {cg.humanSectionSubtitle}
                </p>
              </div>

              <ol className="space-y-3">
                {cg.steps.map((step) => (
                  <li
                    key={step.number}
                    className="p-4 bg-[#FAFAF9] dark:bg-[#161412] border border-bible-200 dark:border-[#362e29] rounded-lg space-y-1.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-bible-800 dark:bg-[#7c5c4c] text-white text-xs font-semibold shrink-0 tabular-nums">
                        {step.number}
                      </span>
                      <span className="font-semibold text-xs sm:text-sm text-bible-900 dark:text-[#f3ece6]">
                        {step.title}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-bible-700 dark:text-[#d5c3b5] pl-8">
                      {step.summary}
                    </p>
                    <ul className="list-disc pl-12 space-y-1 text-xs text-bible-700 dark:text-[#c7b5a8]">
                      {step.bullets.map((bullet, idx) => (
                        <li key={idx}>{bullet}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>

              {/* Claude / AI Assistant Copyable Playbook */}
              <div className="p-4 bg-bible-50 dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-lg space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-xs text-bible-900 dark:text-[#f3ece6]">
                    <Bot className="w-4 h-4 text-bible-700 dark:text-[#c7b5a8]" />
                    <span>{cg.aiSectionTitle}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyText(aiPlaybook, 'ai')}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-bible-800 hover:bg-bible-900 dark:bg-[#7c5c4c] dark:hover:bg-[#8e6a59] text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    {copiedKey === 'ai' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'ai' ? cg.copiedLabel : cg.copyAiPromptButton}</span>
                  </button>
                </div>
                <p className="text-xs text-bible-700 dark:text-[#c7b5a8]">
                  {cg.aiSectionSubtitle}
                </p>
                <pre className="p-3 bg-white dark:bg-[#161412] border border-bible-200 dark:border-[#362e29] rounded-lg text-[11px] font-mono text-bible-900 dark:text-[#f3ece6] whitespace-pre-wrap max-h-64 overflow-y-auto parchment-scrollbar">
                  {aiPlaybook}
                </pre>
              </div>

              {/* Interactive Certificate of Web App Cloning */}
              <div className="p-4 bg-[#FAFAF9] dark:bg-[#161412] border border-bible-200 dark:border-[#362e29] rounded-lg space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-xs text-bible-900 dark:text-[#f3ece6]">
                    <Award className="w-4 h-4 text-bible-700 dark:text-[#c7b5a8]" />
                    <span>{cg.certSectionTitle}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyText(certificateText, 'cert')}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-bible-800 hover:bg-bible-900 dark:bg-[#7c5c4c] dark:hover:bg-[#8e6a59] text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    {copiedKey === 'cert' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'cert' ? cg.copiedLabel : cg.copyCertButton}</span>
                  </button>
                </div>
                <p className="text-xs text-bible-700 dark:text-[#c7b5a8]">
                  {cg.certSectionSubtitle}
                </p>

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="block font-medium text-bible-800 dark:text-[#e3d7cd]">
                      {cg.fieldNameLabel}
                    </span>
                    <input
                      type="text"
                      value={builderName}
                      onChange={(e) => setBuilderName(e.target.value)}
                      placeholder={cg.fieldNamePlaceholder}
                      className="w-full h-9 px-2.5 rounded-md border border-bible-200 dark:border-[#362e29] bg-white dark:bg-[#241f1c] text-bible-900 dark:text-[#f3ece6]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block font-medium text-bible-800 dark:text-[#e3d7cd]">
                      {cg.fieldVersionLabel}
                    </span>
                    <input
                      type="text"
                      value={clonedVersion}
                      onChange={(e) => setClonedVersion(e.target.value)}
                      placeholder="1.4.1"
                      className="w-full h-9 px-2.5 rounded-md border border-bible-200 dark:border-[#362e29] bg-white dark:bg-[#241f1c] text-bible-900 dark:text-[#f3ece6] font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block font-medium text-bible-800 dark:text-[#e3d7cd]">
                      {cg.fieldForkLabel}
                    </span>
                    <input
                      type="url"
                      value={forkRepoUrl}
                      onChange={(e) => setForkRepoUrl(e.target.value)}
                      placeholder="https://github.com/username/scripture-voice"
                      className="w-full h-9 px-2.5 rounded-md border border-bible-200 dark:border-[#362e29] bg-white dark:bg-[#241f1c] text-bible-900 dark:text-[#f3ece6]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block font-medium text-bible-800 dark:text-[#e3d7cd]">
                      {cg.fieldLiveUrlLabel}
                    </span>
                    <input
                      type="url"
                      value={liveSiteUrl}
                      onChange={(e) => setLiveSiteUrl(e.target.value)}
                      placeholder="https://your-live-app.run.app"
                      className="w-full h-9 px-2.5 rounded-md border border-bible-200 dark:border-[#362e29] bg-white dark:bg-[#241f1c] text-bible-900 dark:text-[#f3ece6]"
                    />
                  </label>
                </div>

                <pre className="p-3 bg-white dark:bg-[#1e1916] border border-amber-300/70 dark:border-amber-700/50 rounded-lg text-[11px] font-mono text-bible-900 dark:text-[#f3ece6] overflow-x-auto leading-relaxed">
                  {certificateText}
                </pre>
              </div>
            </>
          )}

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
              <RefreshCw
                className={`w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8] ${
                  isRefreshing ? 'animate-spin' : ''
                }`}
              />
              <span>{isRefreshing ? ui.refreshingAppLabel : ui.refreshAppButton}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
