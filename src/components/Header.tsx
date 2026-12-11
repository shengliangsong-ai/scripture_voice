import { HelpCircle, Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun } from 'lucide-react';
import {
  DEFAULT_UI_LANGS,
  DEVOTIONAL_LENGTHS,
  SUPPORTED_LANGUAGES,
} from '../data/bibleBooks';
import { getUiStrings } from '../data/uiStrings';
import { DevotionalLength, SupportedLang } from '../types/scripture';
import { OS_AUTO_VOICE_ID, isAutoOsVoice } from '../utils/speechVoices';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  lang: SupportedLang;
  chineseScript: 'zh-CN' | 'zh';
  availableLangs?: SupportedLang[];
  onLangChange: (lang: SupportedLang) => void;
  onToggleChineseScript: () => void;
  onTogglePrimaryLang: () => void;
  devotionalLength: DevotionalLength;
  onLengthChange: (len: DevotionalLength) => void;
  osVoices: SpeechSynthesisVoice[];
  selectedVoiceURI: string;
  autoVoiceName?: string;
  onVoiceURIChange: (voiceURI: string) => void;
  viewMode: 'flashcards' | 'reader' | 'book';
  onOpenFlashcards: () => void;
  onOpenReader: () => void;
  onOpenBookView: () => void;
  onOpenGallery: () => void;
  onOpenReadingPlans: () => void;
  isSidebarOpen: boolean;
  onToggleDesktopSidebar: () => void;
  onOpenMobileSidebar: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenHistory: () => void;
  onOpenHowItWorks: () => void;
  libraryCount: number;
}

export function Header({
  lang,
  chineseScript,
  availableLangs = DEFAULT_UI_LANGS,
  onLangChange,
  onToggleChineseScript,
  onTogglePrimaryLang,
  devotionalLength,
  onLengthChange,
  osVoices,
  selectedVoiceURI,
  autoVoiceName,
  onVoiceURIChange,
  viewMode,
  onOpenFlashcards,
  onOpenReader,
  onOpenBookView,
  onOpenGallery,
  onOpenReadingPlans,
  isSidebarOpen,
  onToggleDesktopSidebar,
  onOpenMobileSidebar,
  isDarkMode,
  onToggleDarkMode,
  onOpenHistory,
  onOpenHowItWorks,
  libraryCount,
}: HeaderProps) {
  const ui = getUiStrings(lang);
  const visibleLanguages = SUPPORTED_LANGUAGES.filter(
    (opt) => availableLangs.includes(opt.code) || opt.code === lang
  );
  const effectiveVoiceURI =
    isAutoOsVoice(selectedVoiceURI) || osVoices.some((v) => v.voiceURI === selectedVoiceURI)
      ? isAutoOsVoice(selectedVoiceURI)
        ? OS_AUTO_VOICE_ID
        : selectedVoiceURI
      : OS_AUTO_VOICE_ID;
  const autoVoiceLabel = autoVoiceName
    ? `${ui.voicePickerAuto} · ${autoVoiceName}`
    : ui.voicePickerAuto;

  return (
    <>
      {/* 3-Zone Top Bar Contract: [Brand title] — [5 single-line nav links] — [1 primary action] */}
      <header className="no-print sticky top-0 z-30 h-14 bg-white/95 dark:bg-[#1a1715]/95 backdrop-blur-md border-b border-bible-200 dark:border-[#362e29]">
        <div className="max-w-[1440px] mx-auto h-full px-4 lg:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Sidebar Trigger + Single-Line Brand Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenMobileSidebar}
              aria-label={ui.openIndexAria}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-bible-800 dark:text-[#e3d7cd] hover:bg-bible-100 dark:hover:bg-[#2d2723] transition-colors focus-visible:outline-2 focus-visible:outline-bible-700"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onToggleDesktopSidebar}
              aria-label={isSidebarOpen ? ui.collapseIndexAria : ui.expandIndexAria}
              title={isSidebarOpen ? ui.collapseIndexAria : ui.expandIndexAria}
              className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-lg text-bible-700 dark:text-[#c7b5a8] hover:bg-bible-100 dark:hover:bg-[#2d2723] transition-colors focus-visible:outline-2 focus-visible:outline-bible-700"
            >
              {isSidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenFlashcards}
              className="font-display text-lg font-semibold tracking-wide text-bible-900 dark:text-[#f3ece6] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-bible-700 rounded"
            >
              {ui.appName}
            </button>
          </div>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label={ui.appName}
            className="hidden md:flex items-center gap-4 lg:gap-6 text-sm font-medium text-bible-700 dark:text-[#c7b5a8]"
          >
            <button
              type="button"
              onClick={onOpenFlashcards}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors underline-offset-8 ${
                viewMode === 'flashcards'
                  ? 'text-bible-900 dark:text-[#f3ece6] font-semibold underline decoration-bible-800 dark:decoration-[#c7b5a8]'
                  : 'hover:text-bible-900 dark:hover:text-[#f3ece6] hover:underline decoration-bible-400'
              }`}
            >
              {ui.nav.flashcards}
            </button>

            <button
              type="button"
              onClick={onOpenBookView}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors underline-offset-8 ${
                viewMode === 'book'
                  ? 'text-bible-900 dark:text-[#f3ece6] font-semibold underline decoration-bible-800 dark:decoration-[#c7b5a8]'
                  : 'hover:text-bible-900 dark:hover:text-[#f3ece6] hover:underline decoration-bible-400'
              }`}
            >
              {ui.nav.book}
            </button>

            <button
              type="button"
              onClick={onOpenReader}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors underline-offset-8 ${
                viewMode === 'reader'
                  ? 'text-bible-900 dark:text-[#f3ece6] font-semibold underline decoration-bible-800 dark:decoration-[#c7b5a8]'
                  : 'hover:text-bible-900 dark:hover:text-[#f3ece6] hover:underline decoration-bible-400'
              }`}
            >
              {ui.nav.reader}
            </button>

            <button
              type="button"
              onClick={onOpenGallery}
              className="py-1 whitespace-nowrap shrink-0 hover:text-bible-900 dark:hover:text-[#f3ece6] hover:underline decoration-bible-400 underline-offset-8 transition-colors"
            >
              {ui.nav.gallery}
            </button>

            <button
              type="button"
              onClick={onOpenReadingPlans}
              className="py-1 whitespace-nowrap shrink-0 hover:text-bible-900 dark:hover:text-[#f3ece6] hover:underline decoration-bible-400 underline-offset-8 transition-colors"
            >
              {ui.nav.plans}
            </button>

            <button
              type="button"
              onClick={onOpenHistory}
              className="py-1 whitespace-nowrap shrink-0 hover:text-bible-900 dark:hover:text-[#f3ece6] hover:underline decoration-bible-400 underline-offset-8 transition-colors tabular-nums"
            >
              {ui.nav.library}
              {libraryCount > 0 ? ` (${libraryCount})` : ''}
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={viewMode === 'book' ? onOpenReader : onOpenBookView}
              className="h-9 px-4 text-xs font-semibold text-white bg-bible-800 hover:bg-bible-900 dark:bg-[#7c5c4c] dark:hover:bg-[#8e6a59] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-bible-700"
            >
              {viewMode === 'book' ? ui.nav.reader : ui.nav.book}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Quick View Tabs (consistent across flashcards, book, and reader) */}
      <nav
        aria-label={ui.appName}
        className="no-print md:hidden h-9 px-4 bg-[#F5F5F4]/95 dark:bg-[#161412] border-b border-bible-200 dark:border-[#362e29] flex items-center gap-3.5 text-xs font-medium text-bible-700 dark:text-[#c7b5a8] overflow-x-auto no-scrollbar"
      >
        <button
          type="button"
          onClick={onOpenFlashcards}
          aria-current={viewMode === 'flashcards' ? 'page' : undefined}
          className={`whitespace-nowrap shrink-0 underline-offset-4 ${
            viewMode === 'flashcards'
              ? 'text-bible-900 dark:text-[#f3ece6] font-semibold underline'
              : 'hover:text-bible-900 dark:hover:text-[#f3ece6]'
          }`}
        >
          {ui.nav.flashcards}
        </button>
        <button
          type="button"
          onClick={onOpenBookView}
          aria-current={viewMode === 'book' ? 'page' : undefined}
          className={`whitespace-nowrap shrink-0 underline-offset-4 ${
            viewMode === 'book'
              ? 'text-bible-900 dark:text-[#f3ece6] font-semibold underline'
              : 'hover:text-bible-900 dark:hover:text-[#f3ece6]'
          }`}
        >
          {ui.nav.book}
        </button>
        <button
          type="button"
          onClick={onOpenReader}
          aria-current={viewMode === 'reader' ? 'page' : undefined}
          className={`whitespace-nowrap shrink-0 underline-offset-4 ${
            viewMode === 'reader'
              ? 'text-bible-900 dark:text-[#f3ece6] font-semibold underline'
              : 'hover:text-bible-900 dark:hover:text-[#f3ece6]'
          }`}
        >
          {ui.nav.reader}
        </button>
        <button
          type="button"
          onClick={onOpenGallery}
          className="whitespace-nowrap shrink-0 hover:text-bible-900 dark:hover:text-[#f3ece6]"
        >
          {ui.nav.gallery}
        </button>
        <button
          type="button"
          onClick={onOpenReadingPlans}
          className="whitespace-nowrap shrink-0 hover:text-bible-900 dark:hover:text-[#f3ece6]"
        >
          {ui.nav.plans}
        </button>
        <button
          type="button"
          onClick={onOpenHistory}
          className="whitespace-nowrap shrink-0 tabular-nums hover:text-bible-900 dark:hover:text-[#f3ece6]"
        >
          {ui.nav.library}
          {libraryCount > 0 ? ` (${libraryCount})` : ''}
        </button>
      </nav>

      {/* Non-sticky Study Utility Ribbon (controls, language, voice, theme) */}
      {viewMode === 'reader' && (
      <div className="no-print bg-[#F5F5F4]/90 dark:bg-[#161412] border-b border-bible-200 dark:border-[#362e29]">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-2 flex flex-wrap items-center justify-between gap-3">
          {/* Study Selectors */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* One-Click English <-> Chinese (2 options) + Simplified/Traditional Toggle */}
            <div className="flex items-center gap-1.5">
              <div
                role="group"
                aria-label={ui.languageLabel}
                className="inline-flex items-center p-0.5 bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-md"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (lang !== 'en') onTogglePrimaryLang();
                  }}
                  aria-pressed={lang === 'en'}
                  className={`h-7 px-2.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    lang === 'en'
                      ? 'bg-bible-800 dark:bg-[#7c5c4c] text-white font-semibold'
                      : 'text-bible-700 dark:text-[#c7b5a8] hover:text-bible-900 dark:hover:text-[#f3ece6]'
                  }`}
                >
                  {ui.englishSwitchLabel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (lang === 'en') onTogglePrimaryLang();
                  }}
                  aria-pressed={lang === 'zh' || lang === 'zh-CN'}
                  className={`h-7 px-2.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    lang === 'zh' || lang === 'zh-CN'
                      ? 'bg-bible-800 dark:bg-[#7c5c4c] text-white font-semibold'
                      : 'text-bible-700 dark:text-[#c7b5a8] hover:text-bible-900 dark:hover:text-[#f3ece6]'
                  }`}
                >
                  {ui.chineseSwitchLabel}
                </button>
              </div>

              <button
                type="button"
                onClick={onToggleChineseScript}
                aria-pressed={chineseScript === 'zh'}
                aria-label={ui.scriptToggleAria(chineseScript === 'zh')}
                title={ui.scriptToggleAria(chineseScript === 'zh')}
                className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-md hover:border-bible-400 dark:hover:border-[#63544b] focus-visible:outline-2 focus-visible:outline-bible-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span
                  className={
                    chineseScript === 'zh-CN'
                      ? 'font-bold text-bible-900 dark:text-amber-200 underline decoration-2 underline-offset-2'
                      : 'text-bible-400 dark:text-[#7c6d63]'
                  }
                >
                  {ui.scriptSimplifiedShort}
                </span>
                <span aria-hidden="true" className="text-bible-300 dark:text-[#52463e]">/</span>
                <span
                  className={
                    chineseScript === 'zh'
                      ? 'font-bold text-bible-900 dark:text-amber-200 underline decoration-2 underline-offset-2'
                      : 'text-bible-400 dark:text-[#7c6d63]'
                  }
                >
                  {ui.scriptTraditionalShort}
                </span>
              </button>

              {visibleLanguages.some(
                (opt) => opt.code !== 'en' && opt.code !== 'zh' && opt.code !== 'zh-CN'
              ) && (
                <select
                  aria-label={ui.languageLabel}
                  value={lang}
                  onChange={(e) => onLangChange(e.target.value as SupportedLang)}
                  className="h-8 pl-2 pr-6 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-md"
                >
                  {visibleLanguages.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.nativeLabel}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <label className="flex items-center gap-1.5 text-xs text-bible-700 dark:text-[#c7b5a8] whitespace-nowrap">
              <span className="hidden sm:inline font-medium text-bible-500 dark:text-[#9c897c]">
                {ui.lengthLabel}
              </span>
              <select
                aria-label={ui.lengthLabel}
                value={devotionalLength}
                onChange={(e) => onLengthChange(Number(e.target.value) as DevotionalLength)}
                className="h-8 pl-2.5 pr-7 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-md hover:border-bible-400 dark:hover:border-[#63544b] focus-visible:outline-2 focus-visible:outline-bible-700 transition-colors cursor-pointer tabular-nums"
              >
                {DEVOTIONAL_LENGTHS.map((min) => (
                  <option key={min} value={min}>
                    {min} {ui.minuteUnit}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-1.5 text-xs text-bible-700 dark:text-[#c7b5a8] whitespace-nowrap">
              <span className="hidden sm:inline font-medium text-bible-500 dark:text-[#9c897c]">
                {ui.narratorLabel}
              </span>
              <select
                aria-label={ui.voicePickerAria}
                value={effectiveVoiceURI}
                onChange={(e) => onVoiceURIChange(e.target.value)}
                className="h-8 max-w-[195px] pl-2.5 pr-7 text-xs font-medium text-bible-900 dark:text-[#f3ece6] bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-md hover:border-bible-400 dark:hover:border-[#63544b] focus-visible:outline-2 focus-visible:outline-bible-700 transition-colors cursor-pointer truncate"
              >
                <option value={OS_AUTO_VOICE_ID}>{autoVoiceLabel}</option>
                {osVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <PWAInstallButton lang={lang} />

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={isDarkMode ? ui.themeLightAria : ui.themeDarkAria}
              aria-pressed={isDarkMode}
              title={isDarkMode ? ui.themeLightAria : ui.themeDarkAria}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium text-bible-800 dark:text-[#e3d7cd] hover:bg-bible-100 dark:hover:bg-[#2d2723] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-bible-700"
            >
              {isDarkMode ? (
                <Sun className="w-3.5 h-3.5 text-amber-300" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-bible-700" />
              )}
              <span className="hidden sm:inline">
                {isDarkMode ? ui.themeLightLabel : ui.themeDarkLabel}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenHowItWorks}
              aria-label={ui.howItWorksButton}
              title={ui.howItWorksButton}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium text-bible-800 dark:text-[#e3d7cd] hover:bg-bible-100 dark:hover:bg-[#2d2723] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-bible-700"
            >
              <HelpCircle className="w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8]" />
              <span className="hidden sm:inline">{ui.howItWorksButton}</span>
            </button>
          </div>
        </div>
      </div>
      )}
    </>
  );
}
