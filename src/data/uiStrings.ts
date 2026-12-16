import { NarratorVoice, SupportedLang } from '../types/scripture';

export interface HowItWorksStrings {
  title: string;
  leadBeforeBold: string;
  leadBold: string;
  leadAfterBold: string;
  cards: Array<{ title: string; body: string; code?: string }>;
  shortcutsTitle: string;
  shortcuts: Array<{ keys: string[]; label: string }>;
  pipelineTitle: string;
  pipelineDesc: string;
  scopeTitle: string;
  scopeDesc: string;
}

export interface IosGuideStrings {
  title: string;
  step1Before: string;
  step1Bold: string;
  step1After: string;
  step2Before: string;
  step2Bold: string;
  step2After: string;
  step3Before: string;
  step3Bold: string;
  desc: string;
  gotIt: string;
}

export interface DesktopInstallGuideStrings {
  modalTitle: string;
  tabDesktop: string;
  tabMobile: string;
  safariTitle: string;
  safariStep1: string;
  safariStep2: string;
  chromeTitle: string;
  chromeStep1: string;
  chromeStep2: string;
  desktopTip: string;
  iframeNotice: string;
  openNewTab: string;
}

export interface UiStrings {
  appName: string;
  languageLabel: string;
  lengthLabel: string;
  narratorLabel: string;
  minuteUnit: string;
  historyButton: string;
  bookmarksButton: string;
  howItWorksButton: string;
  themeDarkAria: string;
  themeLightAria: string;
  themeDarkLabel: string;
  themeLightLabel: string;
  readingProgressAria: string;
  jumpToVerseLabel: string;
  jumpToVerseAria: string;
  verseOptionLabel: (verse: number) => string;
  openIndexAria: string;
  collapseIndexAria: string;
  expandIndexAria: string;
  closeIndexAria: string;
  canonicalIndexTitle: string;
  booksCountLabel: string;
  chapterCountShort: (count: number) => string;
  filterBooksPlaceholder: string;
  clearFilterAria: string;
  filterAll: string;
  filterOld: string;
  filterNew: string;
  filterIllustratedOnly: string;
  illustratedTooltip: string;
  filterSavedOnly: string;
  savedFilterTooltip: string;
  noSavedChaptersHint: string;
  galleryButton: string;
  galleryTitle: string;
  gallerySubtitle: (illustratedCount: number, totalChapters: number) => string;
  galleryAllBooks: string;
  gallerySearchPlaceholder: string;
  galleryEmpty: string;
  closeGalleryAria: string;
  galleryFilterFeatured: string;
  galleryFilterBookmarked: string;
  galleryBackToGrid: string;
  galleryOpenChapter: string;
  galleryOpenBookButton: string;
  galleryDownloadPlate: string;
  galleryBookmarkButton: string;
  galleryBookmarkedButton: string;
  galleryPrevAria: string;
  galleryNextAria: string;
  sidebarFooterHint: string;
  noMatchingBooks: (filter: string) => string;
  featuredChapterTooltip: (ref: string, isFeatured: boolean) => string;
  searchPlaceholder: string;
  tryLabel: string;
  starterQueries: string[];
  listeningLabel: string;
  searchingLabel: string;
  searchScopeLabel: string;
  searchScopeAll: string;
  searchScopeBook: (bookName: string) => string;
  noSearchResults: string;
  loadingBookLabel: (bookName: string) => string;
  bookLoadError: (bookName: string) => string;
  retryButton: string;
  speechUnsupportedNotice: string;
  speechMicErrorNotice: string;
  clearSearchAria: string;
  voiceSearchAria: string;
  stopVoiceSearchAria: string;
  featuredEditionsLabel: string;
  offlineArchiveBadge: string;
  prevButton: string;
  nextButton: string;
  prevChapterAria: string;
  nextChapterAria: string;
  versesUnit: string;
  reflectionUnit: string;
  voiceLabel: string;
  playPodcastButton: string;
  viewLyricsButton: string;
  hideLyricsButton: string;
  shareExportButton: string;
  downloadPdfButton: string;
  exportingLabel: string;
  copyRichText: string;
  copyPlainText: string;
  shareViaDevice: string;
  copyLinkButton: string;
  copySessionLink: string;
  copiedLinkNotice: (url: string) => string;
  exportPdf: string;
  downloadBookPdfButton: string;
  exportBookPdf: (bookName: string) => string;
  exportingBookProgress: (done: number, total: number) => string;
  copiedRichNotice: string;
  copiedPlainNotice: string;
  clipboardUnavailableNotice: string;
  pdfExportedNotice: string;
  bookPdfExportedNotice: (bookName: string) => string;
  pdfFailedNotice: string;
  devotionalKicker: string;
  devotionalExportLabel: string;
  lyricsExportLabel: string;
  historicalBackground: string;
  theologicalContext: string;
  practicalApplication: string;
  reflectionPrayer: string;
  hymnKicker: string;
  readLyricsButton: string;
  copyLyricsButton: string;
  copiedLabel: string;
  verse1Label: string;
  chorusLabel: string;
  verse2Label: string;
  bridgeLabel: string;
  figurePrefix: string;
  offlinePlateLabel: string;
  archivalPlateSubtitle: (translation: string) => string;
  paintingViewButton: string;
  videoSceneButton: string;
  downloadVideoButton: string;
  videoSceneCaption: string;
  videoNarrateOnLabel: string;
  videoNarrateOffLabel: string;
  videoNarrateAria: string;
  loadingArchive: string;
  podcastLabel: string;
  lyricsModeLabel: string;
  scripturePartLabel: (part: number, voice: string) => string;
  devotionalPartLabel: (voice: string, isSecond: boolean) => string;
  lyricsReadingLabel: (voice: string) => string;
  partProgress: (part: number, total: number) => string;
  playingPartProgress: (part: number, total: number, label: string) => string;
  audioFallbackError: string;
  audioSynthUnavailable: (bcp47: string) => string;
  voicePickerAuto: string;
  voicePickerAria: string;
  studioVoiceGroupLabel: string;
  deviceVoiceGroupLabel: string;
  studioVoiceOptionLabel: (name: string) => string;
  fontSizeAria: string;
  fontSizes: Record<'sm' | 'md' | 'lg', string>;
  cacheBookButton: string;
  cachingBookLabel: string;
  bookCachedNotice: (bookName: string, count: number) => string;
  bookmarkVerseAria: (verse: number, saved: boolean) => string;
  playFromVerseAria: (verse: number) => string;
  bilingualButton: string;
  bilingualTooltip: string;
  bilingualTooltipDynamic: (chineseScript: 'zh-CN' | 'zh') => string;
  bilingualHeaderLabel: (translation: string) => string;
  chineseSwitchLabel: string;
  englishSwitchLabel: string;
  scriptSimplifiedShort: string;
  scriptTraditionalShort: string;
  scriptSimplifiedLabel: string;
  scriptTraditionalLabel: string;
  scriptToggleAria: (isTraditional: boolean) => string;
  langToggleAria: (isEnglish: boolean, chineseScript: 'zh-CN' | 'zh') => string;
  audioModeFull: string;
  audioModeScripture: string;
  autoNextLabel: string;
  sleepTimerOff: string;
  sleepTimerChapter: string;
  sleepTimerActive: (minutes: number) => string;
  sleepTimerAria: string;
  downloadAllBooksButton: string;
  downloadTextOnlyButton: string;
  downloadFullArchiveButton: string;
  downloadingAllProgress: (done: number, total: number) => string;
  allBooksCachedLabel: string;
  allBooksTextCachedLabel: string;
  allBooksCachedNotice: (count: number) => string;
  storageAvailableLabel: (freeLabel: string) => string;
  readingPlansButton: string;
  readingPlansTitle: string;
  readingPlansSubtitle: string;
  planDayLabel: (day: number) => string;
  planProgressSummary: (done: number, total: number) => string;
  planNextUpLabel: string;
  planMarkDone: string;
  planCompletedBadge: string;
  planSelectAria: (title: string) => string;
  planMetadata: Record<'gospels_30' | 'psalms_proverbs_31' | 'nt_90' | 'bible_year', { title: string; subtitle: string }>;
  noteVerseAria: (verse: number, hasNote: boolean) => string;
  notePlaceholder: string;
  saveNoteButton: string;
  deleteNoteButton: string;
  cancelNoteButton: string;
  personalNoteLabel: string;
  notesTab: string;
  emptyNotes: string;
  clearNotesAria: string;
  removeNoteAria: string;
  exportBackupButton: string;
  importBackupButton: string;
  backupExportedNotice: string;
  backupImportedNotice: (itemsCount: number) => string;
  backupInvalidNotice: string;
  seoChapterDescription: (ref: string, translation: string) => string;
  historyTab: string;
  bookmarksTab: string;
  highlightsTab: string;
  emptyBookmarks: string;
  emptyHighlights: string;
  clearBookmarksAria: string;
  clearHighlightsAria: string;
  removeBookmarkAria: string;
  removeHighlightAria: string;
  highlightVerseAria: (verse: number) => string;
  highlightColors: Record<'amber' | 'sage' | 'sky', string>;
  clearHighlightLabel: string;
  copyVerseAria: (verse: number) => string;
  copiedVerseNotice: string;
  filterLibraryPlaceholder: string;
  noMatchingLibraryItems: string;
  exportMarkdownButton: string;
  markdownExportedNotice: string;
  wakeLockLabel: string;
  wakeLockActiveAria: string;
  wakeLockInactiveAria: string;
  streakDaysLabel: (days: number) => string;
  longestStreakLabel: (days: number) => string;
  continueReadingPrefix: string;
  resumeReadingButton: string;
  dismissBannerAria: string;
  historyTitle: string;
  emptyHistory: string;
  clearHistoryAria: string;
  confirmClearPrompt: (tabLabel: string) => string;
  confirmClearButton: string;
  closeHistoryAria: string;
  closeDialogAria: string;
  offlineBanner: string;
  installApp: string;
  addToHome: string;
  refreshAppButton: string;
  refreshingAppLabel: string;
  refreshAppAria: string;
  refreshAppTooltip: string;
  voiceTimbres: Record<NarratorVoice, string>;
  howItWorks: HowItWorksStrings;
  iosGuide: IosGuideStrings;
  desktopGuide: DesktopInstallGuideStrings;
  unseeded: {
    referenceTopic: string;
    searchTitle: (ref: string) => string;
    searchSnippet: (ref: string) => string;
    otLabel: string;
    ntLabel: string;
    verse1: (ref: string, testament: string, chapters: number) => string;
    verse2: (ref: string, key: string) => string;
    devTitle: (ref: string) => string;
    historicalBackground: (bookName: string, bookId: number, testament: string) => string;
    theologicalContext: () => string;
    practicalApplication: (ref: string) => string;
    reflectionPrayer: (ref: string) => string;
    songTitle: (ref: string) => string;
    tempoNote: string;
    songVerse1: (ref: string) => string[];
    songChorus: string[];
    songVerse2: string[];
    songBridge: string[];
  };
  nav: {
    flashcards: string;
    reader: string;
    book: string;
    gallery: string;
    plans: string;
    library: string;
  };
  bookView: {
    title: string;
    spreadLabel: string;
    singlePageLabel: string;
    paperParchment: string;
    paperLinen: string;
    paperNight: string;
    turnSoundOn: string;
    turnSoundOff: string;
    prevPageAria: string;
    nextPageAria: string;
    pageOf: (page: number, total: number) => string;
    spreadOf: (left: number, right: number, total: number) => string;
    chapterColophon: (nextRef?: string) => string;
    flipHint: string;
    indexButton: string;
    studyViewButton: string;
    listenButton: string;
    stopListenButton: string;
    ribbonSavedAria: string;
    ribbonSaveAria: string;
    fontSizeLabel: string;
    chapterSelectAria: string;
    bookSelectAria: string;
    endOfBibleNotice: string;
    enterFullScreenLabel: string;
    exitFullScreenLabel: string;
    enterFullScreenAria: string;
    exitFullScreenAria: string;
    searchButton: string;
    searchModalTitle: string;
    moreMenuButton: string;
    moreMenuAria: string;
    viewsSectionLabel: string;
    toolsSectionLabel: string;
    noteActionLabel: string;
    editNoteActionLabel: string;
    resumedFromBookmark: (ref: string, page?: number) => string;
    coverButton: string;
    openBookCoverButton: string;
    coverEditionKicker: string;
    coverOpenHint: string;
  };
  flashcards: {
    eyebrow: string;
    headingNT: string;
    headingOT: string;
    headingAll: string;
    headingBookmarked: string;
    subtitle: string;
    scopeNew: string;
    scopeOld: string;
    scopeAll: string;
    scopeBookmarked: string;
    sectionAllNT: string;
    sectionAllOT: string;
    sectionGospels: string;
    sectionActs: string;
    sectionPaul: string;
    sectionGeneral: string;
    sectionRevelation: string;
    studyMode: string;
    quizMode: string;
    shuffleLabel: string;
    orderedLabel: string;
    resetMastery: string;
    flipCard: string;
    showFront: string;
    listenCard: string;
    stopAudio: string;
    markMastered: string;
    masteredLabel: string;
    reviewAgain: string;
    openChapter: string;
    upNextHeading: string;
    progressLabel: string;
    deckBooksHeading: string;
    deckBooksSubtitle: string;
    cardsUnit: string;
    keyVerseLabel: string;
    takeawayLabel: string;
    contextLabel: string;
    prayerLabel: string;
    quizPromptTitle: string;
    quizPromptHint: string;
    bilingualToggle: string;
    cardOfTotal: (current: number, total: number) => string;
    masteredFraction: (mastered: number, total: number) => string;
    bookChaptersSummary: (chapters: number, mastered: number) => string;
    keyboardHint: string;
    emptyDeckTitle: string;
    emptyDeckHint: string;
    resetFiltersButton: string;
    loadingCardText: string;
    shortsFilterTitle: string;
    shortsDeckButton: string;
    shortsAudioButton: string;
    shortsSaveButton: string;
    shortsSavedButton: string;
    shortsOpenDetailButton: string;
    shortsPrevAria: string;
    shortsNextAria: string;
    shortsCloseFilterAria: string;
    shortsCaptionsButton: string;
    shortsStopButton: string;
    shortsResumeButton: string;
    shortsIndexButton: string;
    shortsIndexAria: string;
    shortsIndexBanner: string;
    shortsChapterPickerLabel: string;
  };
}

const EN_STRINGS: UiStrings = {
  appName: 'Scripture Voice',
  languageLabel: 'Language',
  lengthLabel: 'Length',
  narratorLabel: 'Narrator',
  minuteUnit: 'min',
  historyButton: 'History',
  bookmarksButton: 'Bookmarks',
  howItWorksButton: 'How it works',
  themeDarkAria: 'Switch to evening reading mode',
  themeLightAria: 'Switch to daylight reading mode',
  themeDarkLabel: 'Evening',
  themeLightLabel: 'Daylight',
  readingProgressAria: 'Chapter reading progress',
  jumpToVerseLabel: 'Verse',
  jumpToVerseAria: 'Jump to verse',
  verseOptionLabel: (verse) => `v.${verse}`,
  openIndexAria: 'Open Bible index',
  collapseIndexAria: 'Collapse Bible index',
  expandIndexAria: 'Expand Bible index',
  closeIndexAria: 'Close Bible index',
  canonicalIndexTitle: 'Canonical Index',
  booksCountLabel: '66 Books',
  chapterCountShort: (count) => `${count} ch`,
  filterBooksPlaceholder: 'Filter books...',
  clearFilterAria: 'Clear book filter',
  filterAll: 'All',
  filterOld: 'Old',
  filterNew: 'New',
  filterIllustratedOnly: 'Illustrated',
  illustratedTooltip: 'All 66 books & 1,189 chapters feature custom oil paintings',
  filterSavedOnly: 'Saved',
  savedFilterTooltip: 'Filter to chapters with bookmarks, highlights, or study notes',
  noSavedChaptersHint: 'No saved chapters yet. Bookmark a verse, highlight text, or add a study note while reading.',
  galleryButton: 'Gallery',
  galleryTitle: 'Classical Study Gallery',
  gallerySubtitle: (illustratedCount, totalChapters) =>
    `${illustratedCount.toLocaleString()} of ${totalChapters.toLocaleString()} chapters · Complete Classical Collection`,
  galleryAllBooks: 'All Books',
  gallerySearchPlaceholder: 'Search paintings by book or scene...',
  galleryEmpty: 'No matching chapter paintings found.',
  closeGalleryAria: 'Close artwork gallery',
  galleryFilterFeatured: 'Featured',
  galleryFilterBookmarked: 'Saved',
  galleryBackToGrid: 'Back to Gallery',
  galleryOpenChapter: 'Open Chapter',
  galleryOpenBookButton: 'Bible Book',
  galleryDownloadPlate: 'Download',
  galleryBookmarkButton: 'Save',
  galleryBookmarkedButton: 'Saved',
  galleryPrevAria: 'Previous painting',
  galleryNextAria: 'Next painting',
  sidebarFooterHint: 'All 66 books (1,189 chapters) include offline scripture, classical oil paintings, lyrics, and multi-length devotionals.',
  noMatchingBooks: (filter) => `No books match "${filter}".`,
  featuredChapterTooltip: (ref, isFeatured) =>
    isFeatured ? `${ref} (Full pre-generated bundle)` : ref,
  searchPlaceholder: 'Search scripture, themes, or references (e.g. John 3:16, comfort in anxiety)...',
  tryLabel: 'Try:',
  starterQueries: ['Comfort in anxiety', 'Strength for today', 'Love is patient', 'John 3:16', 'Psalm 23'],
  listeningLabel: 'Listening',
  searchingLabel: 'Searching…',
  searchScopeLabel: 'Scope:',
  searchScopeAll: 'Full Bible',
  searchScopeBook: (bookName) => `${bookName} only`,
  noSearchResults: 'No matching passages in the local index. Try a theme like "peace" or a book reference like "Psalm 23".',
  loadingBookLabel: (bookName) => `Loading ${bookName}…`,
  bookLoadError: (bookName) => `Could not load ${bookName}. Please check your connection and try again.`,
  retryButton: 'Retry',
  speechUnsupportedNotice: 'Voice search requires Chrome, Edge, or Safari Web Speech support.',
  speechMicErrorNotice: 'Could not capture microphone audio. You can type your query above.',
  clearSearchAria: 'Clear search',
  voiceSearchAria: 'Search by voice',
  stopVoiceSearchAria: 'Stop voice search',
  featuredEditionsLabel: 'Featured editions:',
  offlineArchiveBadge: '100% Local Static Archive',
  prevButton: 'Prev',
  nextButton: 'Next',
  prevChapterAria: 'Previous chapter',
  nextChapterAria: 'Next chapter',
  versesUnit: 'verses',
  reflectionUnit: 'min reflection',
  voiceLabel: 'Voice',
  playPodcastButton: 'Play Podcast',
  viewLyricsButton: 'View Song Lyrics',
  hideLyricsButton: 'Hide Song Lyrics',
  shareExportButton: 'Share / Export',
  downloadPdfButton: 'Download PDF',
  exportingLabel: 'Exporting…',
  copyRichText: 'Copy Rich Text & Image',
  copyPlainText: 'Copy Plain Text',
  shareViaDevice: 'Share via Device…',
  copyLinkButton: 'Copy Link',
  copySessionLink: 'Copy Session Link (URI)',
  copiedLinkNotice: (url) => `Copied shareable link: ${url}`,
  exportPdf: 'Export Study Sheet (PDF)',
  downloadBookPdfButton: 'Book PDF',
  exportBookPdf: (bookName) => `Download Complete ${bookName} (PDF)`,
  exportingBookProgress: (done, total) => (total > 0 ? `Book PDF ${done}/${total}` : 'Preparing Book…'),
  copiedRichNotice: 'Copied formatted passage to clipboard.',
  copiedPlainNotice: 'Copied plain text passage.',
  clipboardUnavailableNotice: 'Clipboard permission unavailable.',
  pdfExportedNotice: 'Exported PDF study sheet.',
  bookPdfExportedNotice: (bookName) => `Downloaded complete ${bookName} PDF.`,
  pdfFailedNotice: 'PDF export failed in this browser.',
  devotionalKicker: 'Devotional Study',
  devotionalExportLabel: 'DEVOTIONAL',
  lyricsExportLabel: 'SONG LYRICS',
  historicalBackground: 'Historical Background',
  theologicalContext: 'Theological Context',
  practicalApplication: 'Practical Application',
  reflectionPrayer: 'Reflection Prayer',
  hymnKicker: 'Hymn & Worship Transcript',
  readLyricsButton: 'Read Lyrics',
  copyLyricsButton: 'Copy Lyrics',
  copiedLabel: 'Copied',
  verse1Label: 'Verse 1',
  chorusLabel: 'Chorus',
  verse2Label: 'Verse 2',
  bridgeLabel: 'Bridge',
  figurePrefix: 'Fig.',
  offlinePlateLabel: 'Offline Canonical Plate',
  archivalPlateSubtitle: (translation) => `Archival study plate · ${translation}`,
  paintingViewButton: 'Painting',
  videoSceneButton: 'Animated Video',
  downloadVideoButton: 'Download MP4',
  videoSceneCaption: 'Offline Animated Devotional Scene',
  videoNarrateOnLabel: 'Voice Sync: On',
  videoNarrateOffLabel: 'Voice Sync: Off',
  videoNarrateAria: 'Toggle synchronized voice narration with video',
  loadingArchive: 'Loading local scripture archive…',
  podcastLabel: 'Podcast',
  lyricsModeLabel: 'Worship Lyrics',
  scripturePartLabel: (part, voice) => `Scripture Reading · Part ${part} (${voice})`,
  devotionalPartLabel: (voice, isSecond) =>
    isSecond ? `Reflection & Application (${voice})` : `Devotional Context (${voice})`,
  lyricsReadingLabel: (voice) => `Worship Lyrics Reading (${voice})`,
  partProgress: (part, total) => `Part ${part}/${total}`,
  playingPartProgress: (part, total, label) => `Playing part ${part} / ${total} · ${label}`,
  audioFallbackError: 'Unable to load fallback audio segment.',
  audioSynthUnavailable: (bcp47) => `Voice synthesis unavailable for ${bcp47} in this browser.`,
  voicePickerAuto: 'Auto (Best OS Voice)',
  voicePickerAria: 'Select voice',
  studioVoiceGroupLabel: 'Shared Voice (iPhone & Mac)',
  deviceVoiceGroupLabel: 'Device Voices (Offline)',
  studioVoiceOptionLabel: (name) => `Shared · ${name}`,
  fontSizeAria: 'Reading text size',
  fontSizes: {
    sm: 'Compact',
    md: 'Standard',
    lg: 'Large',
  },
  cacheBookButton: 'Save Book Offline',
  cachingBookLabel: 'Saving…',
  bookCachedNotice: (bookName, count) => `Cached ${count} chapter(s) of ${bookName} for offline reading.`,
  bookmarkVerseAria: (verse, saved) => (saved ? `Remove bookmark for verse ${verse}` : `Bookmark verse ${verse}`),
  playFromVerseAria: (verse) => `Play audio from verse ${verse}`,
  bilingualButton: 'Bilingual',
  bilingualTooltip: 'Compare English & Chinese side-by-side',
  bilingualTooltipDynamic: (chineseScript) =>
    chineseScript === 'zh'
      ? 'Compare English & Traditional Chinese side-by-side'
      : 'Compare English & Simplified Chinese side-by-side',
  bilingualHeaderLabel: (translation) => `Parallel: ${translation}`,
  chineseSwitchLabel: '中文',
  englishSwitchLabel: 'EN',
  scriptSimplifiedShort: '简',
  scriptTraditionalShort: '繁',
  scriptSimplifiedLabel: 'Simplified (简)',
  scriptTraditionalLabel: 'Traditional (繁)',
  scriptToggleAria: (isTraditional) =>
    isTraditional
      ? 'Switch Chinese script to Simplified (简体)'
      : 'Switch Chinese script to Traditional (繁體)',
  langToggleAria: (isEnglish, chineseScript) =>
    isEnglish
      ? `Switch primary language to ${chineseScript === 'zh' ? 'Traditional Chinese' : 'Simplified Chinese'}`
      : 'Switch primary language to English',
  audioModeFull: 'Full Guide',
  audioModeScripture: 'Scripture Only',
  autoNextLabel: 'Auto-Next',
  sleepTimerOff: 'Sleep',
  sleepTimerChapter: 'End of Ch.',
  sleepTimerActive: (minutes) => `${minutes}m`,
  sleepTimerAria: 'Sleep timer',
  downloadAllBooksButton: 'Download All 66 Books Offline',
  downloadTextOnlyButton: 'Text Only (~47 MB)',
  downloadFullArchiveButton: 'Text + 1,189 Paintings (~175 MB)',
  downloadingAllProgress: (done, total) => `Caching ${done} / ${total}…`,
  allBooksCachedLabel: 'All 66 Books Saved Offline',
  allBooksTextCachedLabel: 'All 66 Books Text Saved Offline',
  allBooksCachedNotice: (count) => `Cached ${count} offline archive files across all 66 books.`,
  storageAvailableLabel: (freeLabel) => `${freeLabel} free on device`,
  readingPlansButton: 'Reading Plans',
  readingPlansTitle: 'Guided Reading Plans',
  readingPlansSubtitle: 'Follow a structured daily schedule across the offline archive. Progress stays private in your browser.',
  planDayLabel: (day) => `Day ${day}`,
  planProgressSummary: (done, total) => `${done} / ${total} days completed`,
  planNextUpLabel: 'Up next',
  planMarkDone: 'Mark Complete',
  planCompletedBadge: 'Completed',
  planSelectAria: (title) => `Select reading plan ${title}`,
  planMetadata: {
    gospels_30: { title: 'Gospels in 30 Days', subtitle: 'Matthew, Mark, Luke & John (~3 chapters/day)' },
    psalms_proverbs_31: { title: 'Psalms & Proverbs Daily', subtitle: 'All 150 Psalms & 31 Proverbs in a month' },
    nt_90: { title: 'New Testament in 90 Days', subtitle: 'Matthew through Revelation (~3 chapters/day)' },
    bible_year: { title: 'Whole Bible in 365 Days', subtitle: 'All 66 books & 1,189 chapters in one year' },
  },
  noteVerseAria: (verse, hasNote) => (hasNote ? `Edit study note for verse ${verse}` : `Add study note for verse ${verse}`),
  notePlaceholder: 'Write a personal study reflection or cross-reference…',
  saveNoteButton: 'Save Note',
  deleteNoteButton: 'Delete',
  cancelNoteButton: 'Cancel',
  personalNoteLabel: 'Study Note',
  notesTab: 'Notes',
  emptyNotes: 'Click the note icon next to any verse to record personal study reflections privately in your browser.',
  clearNotesAria: 'Clear all study notes',
  removeNoteAria: 'Remove study note',
  exportBackupButton: 'Export Backup (.json)',
  importBackupButton: 'Import Backup',
  backupExportedNotice: 'Study library backup exported as JSON.',
  backupImportedNotice: (count) => `Restored ${count} study items from backup.`,
  backupInvalidNotice: 'Invalid backup file. Please choose a Scripture Voice JSON backup.',
  seoChapterDescription: (ref, translation) =>
    `Read ${ref} (${translation}), explore multi-length devotionals, listen with on-device voice narration, and take offline study notes in Scripture Voice.`,
  historyTab: 'History',
  bookmarksTab: 'Bookmarks',
  highlightsTab: 'Highlights',
  emptyBookmarks: 'Click the bookmark icon next to any verse to save favorite passages in IndexedDB.',
  emptyHighlights: 'Click the highlight icon next to any verse to color-mark key scripture.',
  clearBookmarksAria: 'Clear all bookmarks',
  clearHighlightsAria: 'Clear all highlights',
  removeBookmarkAria: 'Remove bookmark',
  removeHighlightAria: 'Remove highlight',
  highlightVerseAria: (verse) => `Highlight verse ${verse}`,
  highlightColors: {
    amber: 'Warm Gold',
    sage: 'Olive Sage',
    sky: 'Slate Blue',
  },
  clearHighlightLabel: 'Clear',
  copyVerseAria: (verse) => `Copy verse ${verse} and link`,
  copiedVerseNotice: 'Copied verse & direct link to clipboard.',
  filterLibraryPlaceholder: 'Filter notes, bookmarks, highlights…',
  noMatchingLibraryItems: 'No saved entries match your filter.',
  exportMarkdownButton: 'Export Notes (.md)',
  markdownExportedNotice: 'Study notes & highlights exported as Markdown.',
  wakeLockLabel: 'Screen On',
  wakeLockActiveAria: 'Screen wake lock active during playback (click to turn off)',
  wakeLockInactiveAria: 'Keep screen awake during playback (click to turn on)',
  streakDaysLabel: (days) => `${days}-day streak`,
  longestStreakLabel: (days) => `Best: ${days}d`,
  continueReadingPrefix: 'Continue reading:',
  resumeReadingButton: 'Resume',
  dismissBannerAria: 'Dismiss continue reading banner',
  historyTitle: 'Study Library',
  emptyHistory: 'Your reading history will appear here as you explore chapters, saved locally in IndexedDB.',
  clearHistoryAria: 'Clear reading history',
  confirmClearPrompt: (tabLabel) => `Clear all ${tabLabel}?`,
  confirmClearButton: 'Clear All',
  closeHistoryAria: 'Close study library drawer',
  closeDialogAria: 'Close dialog',
  offlineBanner: 'Offline Mode · Using local cached scripture',
  installApp: 'Install App',
  addToHome: 'Add to Home',
  refreshAppButton: 'Refresh',
  refreshingAppLabel: 'Updating…',
  refreshAppAria: 'Reload latest app version',
  refreshAppTooltip: 'Check for updates and reload the latest version',
  voiceTimbres: {
    Fenrir: 'Warm Baritone',
    Kore: 'Clear Alto',
    Puck: 'Bright Tenor',
    Charon: 'Deep Bass',
    Zephyr: 'Gentle Soprano',
  },
  howItWorks: {
    title: 'How Scripture Voice Works Offline',
    leadBeforeBold: 'Scripture Voice operates ',
    leadBold: '100% locally on static Bible text and pre-generated bundles',
    leadAfterBold: '—with zero runtime LLM, cloud translation, or image API calls.',
    cards: [
      {
        title: 'Build-Time Static Corpus',
        body: 'Public-domain scripture, multi-length devotionals, and song lyrics are pre-compiled at build time into JSON bundles under ',
        code: '/data/',
      },
      {
        title: 'Client-Side BM25 & Voice Search',
        body: 'Lazy-loaded book files and full-Bible TF-IDF search resolve locally via ',
        code: 'books/*.json',
      },
      {
        title: 'On-Device Spoken Voice',
        body: 'Readings speak in real time using your OS and browser speech voices directly from chapter text via ',
        code: 'speechSynthesis',
      },
      {
        title: 'PWA Offline Caching',
        body: 'Workbox precaches app bundles, artwork, and JSON data locally for full offline and Home Screen use.',
      },
    ],
    shortcutsTitle: 'Desktop Keyboard Shortcuts',
    shortcuts: [
      { keys: ['←', '→'], label: 'Previous or next chapter' },
      { keys: ['Space'], label: 'Play or pause spoken narration' },
      { keys: ['/'], label: 'Jump to scripture & topic search' },
      { keys: ['B'], label: 'Bookmark active or opening verse' },
      { keys: ['Esc'], label: 'Close open modal or study drawer' },
    ],
    pipelineTitle: 'Build-Time Pre-Generation Pipeline',
    pipelineDesc: 'Expand the offline archive with additional translations or chapters by running:',
    scopeTitle: 'Offline Language Coverage',
    scopeDesc:
      'English (WEB) and Simplified Chinese (CUV) are bundled by default across all 66 books (1,189 chapters) with scripture, devotionals, worship lyrics, and voice reading. Generate additional languages anytime via npm run pregenerate -- --langs=<codes>.',
  },
  iosGuide: {
    title: 'Install on iPhone / iPad',
    step1Before: 'Open this site in ',
    step1Bold: 'Safari',
    step1After: ' on your iPhone or iPad.',
    step2Before: 'Tap the ',
    step2Bold: 'Share',
    step2After: ' button in Safari’s toolbar.',
    step3Before: 'Scroll down and tap ',
    step3Bold: 'Add to Home Screen',
    desc: 'Once added, Scripture Voice launches full-screen and works offline with cached scripture, devotionals, lyrics, and artwork.',
    gotIt: 'Got it',
  },
  desktopGuide: {
    modalTitle: 'Install Scripture Voice App',
    tabDesktop: 'MacBook / Desktop',
    tabMobile: 'iPhone / iPad',
    safariTitle: 'MacBook Safari',
    safariStep1: 'Click File → Add to Dock… in the menu bar (or click Share in Safari’s toolbar → Add to Dock).',
    safariStep2: 'Click Add to create a standalone Scripture Voice app.',
    chromeTitle: 'MacBook / Desktop Chrome or Edge',
    chromeStep1: 'Click the Install icon on the right side of the address bar, or open menu ⋮ → Cast, save, and share → Install Scripture Voice…',
    chromeStep2: 'Click Install. It appears in Applications / Chrome Apps and opens in its own window.',
    desktopTip: 'Tip: Drag the installed app (or Make Alias) from Applications / Chrome Apps onto your Mac Desktop for one-click launch.',
    iframeNotice: 'You are viewing inside an embedded frame. Open directly in a browser tab to install.',
    openNewTab: 'Open App in New Tab',
  },
  unseeded: {
    referenceTopic: 'reference',
    searchTitle: (ref) => `${ref} · Canonical Chapter`,
    searchSnippet: (ref) => `Open ${ref} in the offline reader.`,
    otLabel: 'Old Testament',
    ntLabel: 'New Testament',
    verse1: (ref, testament, chapters) =>
      `${ref} belongs to the ${testament} canon (${chapters} chapters total). This chapter has not yet been compiled for the selected language pack.`,
    verse2: (ref, key) =>
      `Switch to English (WEB) or Simplified Chinese (CUV) for full offline text, or generate ${ref} for this language via: npm run pregenerate -- --chapters=${key}`,
    devTitle: (ref) => `${ref} — Canonical Archive Entry`,
    historicalBackground: (bookName, bookId, testament) =>
      `${bookName} is Book ${bookId} of the 66-book biblical canon (${testament}). Full offline commentary is generated at build time via scripts/pregenerate.ts.`,
    theologicalContext: () =>
      'All 66 books and 1,189 chapters are pre-compiled offline in English (WEB) and Simplified Chinese (CUV), including multi-length devotionals, worship lyrics, and chapter study plates.',
    practicalApplication: (ref) =>
      `Run the offline pre-generation script to add additional languages for ${ref}. Audio plays live through your device's built-in speech engine with zero runtime AI or network APIs.`,
    reflectionPrayer: (ref) =>
      `Lord, grant us quiet attentiveness as we study ${ref} and walk in the truth of your word. Amen.`,
    songTitle: (ref) => `Meditation on ${ref}`,
    tempoNote: 'Quiet study · Unseeded chapter',
    songVerse1: (ref) => [
      `Words of ${ref} stand ready in the canon,`,
      'Waiting to be gathered into offline song;',
    ],
    songChorus: [
      'Pre-generate the chapter bundle locally,',
      'And sing the timeless promise all day long.',
    ],
    songVerse2: [
      'Zero runtime servers, zero cloud delay,',
      'Static scripture archives built to guide your way.',
    ],
    songBridge: ['Run npm run pregenerate to compile this chapter.'],
  },
  nav: {
    flashcards: 'Flash Cards',
    reader: 'Reader',
    book: 'Bible Book',
    gallery: 'Gallery',
    plans: 'Plans',
    library: 'Library',
  },
  bookView: {
    title: 'Holy Bible · Archival Book Edition',
    spreadLabel: '2-Page Spread',
    singlePageLabel: 'Single Page',
    paperParchment: 'Parchment',
    paperLinen: 'Warm Ivory',
    paperNight: 'Candlelight',
    turnSoundOn: 'Page sound on',
    turnSoundOff: 'Page sound off',
    prevPageAria: 'Flip to previous page',
    nextPageAria: 'Flip to next page',
    pageOf: (page, total) => `Page ${page} of ${total}`,
    spreadOf: (left, right, total) => `Pages ${left}–${right} of ${total}`,
    chapterColophon: (nextRef) =>
      nextRef ? `Turn page to continue into ${nextRef}` : 'End of Canon · Selah',
    flipHint: 'Drag page edge, tap sides, or use Left / Right arrows to flip pages',
    indexButton: 'Books',
    studyViewButton: 'Study View',
    listenButton: 'Listen',
    stopListenButton: 'Stop',
    ribbonSavedAria: 'Remove chapter ribbon bookmark',
    ribbonSaveAria: 'Place crimson ribbon bookmark on this chapter',
    fontSizeLabel: 'Type',
    chapterSelectAria: 'Jump to chapter',
    bookSelectAria: 'Select book',
    endOfBibleNotice: 'Revelation 22 · End of Scripture',
    enterFullScreenLabel: 'Full Screen',
    exitFullScreenLabel: 'Exit Full Screen',
    enterFullScreenAria: 'Enter full screen reading view',
    exitFullScreenAria: 'Exit full screen reading view',
    searchButton: 'Search',
    searchModalTitle: 'Offline Bible Search',
    moreMenuButton: 'Views & Tools',
    moreMenuAria: 'Open views, study tools, and narrator voice menu',
    viewsSectionLabel: 'Switch Reading View',
    toolsSectionLabel: 'Offline Study Tools',
    noteActionLabel: 'Note',
    editNoteActionLabel: 'Edit Note',
    resumedFromBookmark: (ref, page) =>
      page && page > 1 ? `Picked up at ${ref} · p. ${page}` : `Picked up at ${ref}`,
    coverButton: 'Cover',
    openBookCoverButton: 'Open Holy Bible',
    coverEditionKicker: '66 Books · 1,189 Illustrated Chapters',
    coverOpenHint: 'Tap the cover to open to your current chapter',
  },
  flashcards: {
    eyebrow: 'Interactive Study Deck',
    headingNT: 'New Testament Flash Cards',
    headingOT: 'Old Testament Flash Cards',
    headingAll: 'Complete Illustrated Bible Deck',
    headingBookmarked: 'Bookmarked Chapter Cards',
    subtitle: 'All 1,189 chapter paintings, key scripture verses, and devotional takeaways arranged for daily recall.',
    scopeNew: 'New Testament',
    scopeOld: 'Old Testament',
    scopeAll: 'All 66 Books',
    scopeBookmarked: 'Bookmarked',
    sectionAllNT: 'All 27 NT Books',
    sectionAllOT: 'All 39 OT Books',
    sectionGospels: 'Gospels (Matthew – John)',
    sectionActs: 'Acts of the Apostles',
    sectionPaul: 'Paul’s Letters',
    sectionGeneral: 'General Letters',
    sectionRevelation: 'Revelation',
    studyMode: 'Study',
    quizMode: 'Recall Quiz',
    shuffleLabel: 'Shuffle',
    orderedLabel: 'In Order',
    resetMastery: 'Reset Progress',
    flipCard: 'Flip Card',
    showFront: 'Show Front',
    listenCard: 'Listen',
    stopAudio: 'Stop',
    markMastered: 'Got It',
    masteredLabel: 'Mastered',
    reviewAgain: 'Review Again',
    openChapter: 'Open Full Chapter',
    upNextHeading: 'Up Next in Deck',
    progressLabel: 'Deck Mastery',
    deckBooksHeading: 'Browse Books in Deck',
    deckBooksSubtitle: 'Select any book to focus your flashcard session from chapter 1.',
    cardsUnit: 'cards',
    keyVerseLabel: 'Key Verse',
    takeawayLabel: 'Practical Takeaway',
    contextLabel: 'Historical & Theological Context',
    prayerLabel: 'Reflection Prayer',
    quizPromptTitle: 'Recall This Chapter',
    quizPromptHint: 'Study the painting and verse below, then flip the card to check the book and chapter.',
    bilingualToggle: 'EN / 中文',
    cardOfTotal: (current, total) => `Card ${current} of ${total}`,
    masteredFraction: (mastered, total) => `${mastered} / ${total} mastered`,
    bookChaptersSummary: (chapters, mastered) =>
      mastered > 0 ? `${chapters} chapters · ${mastered} mastered` : `${chapters} chapters`,
    keyboardHint: 'Space to flip · Left / Right arrows to step · A to listen',
    emptyDeckTitle: 'No cards in this selection yet',
    emptyDeckHint: 'Bookmark verses while reading or switch back to the full New Testament deck.',
    resetFiltersButton: 'Show New Testament Deck',
    loadingCardText: 'Loading chapter insight…',
    shortsFilterTitle: 'Deck & Display',
    shortsDeckButton: 'Deck',
    shortsAudioButton: 'Listen',
    shortsSaveButton: 'Save',
    shortsSavedButton: 'Saved',
    shortsOpenDetailButton: 'Read',
    shortsPrevAria: 'Previous chapter card',
    shortsNextAria: 'Next chapter card',
    shortsCloseFilterAria: 'Close deck options',
    shortsCaptionsButton: 'Words',
    shortsStopButton: 'Stop',
    shortsResumeButton: 'Resume',
    shortsIndexButton: 'Index',
    shortsIndexAria: 'Open 66-book Bible index to jump to a flashcard',
    shortsIndexBanner: 'Pick a book & chapter to jump to its flashcard',
    shortsChapterPickerLabel: 'Jump to chapter',
  },
};

const ZH_TW_STRINGS: UiStrings = {
  appName: '聖經之音',
  languageLabel: '語言',
  lengthLabel: '篇幅',
  narratorLabel: '朗讀',
  minuteUnit: '分鐘',
  historyButton: '閱讀紀錄',
  bookmarksButton: '書籤',
  howItWorksButton: '離線原理',
  themeDarkAria: '切換至夜間深色閱讀模式',
  themeLightAria: '切換至日間明亮閱讀模式',
  themeDarkLabel: '夜間模式',
  themeLightLabel: '日間模式',
  readingProgressAria: '本章閱讀進度',
  jumpToVerseLabel: '跳至經節',
  jumpToVerseAria: '快速跳至指定經節',
  verseOptionLabel: (verse) => `第 ${verse} 節`,
  openIndexAria: '開啟聖經目錄',
  collapseIndexAria: '收合聖經目錄',
  expandIndexAria: '展開聖經目錄',
  closeIndexAria: '關閉聖經目錄',
  canonicalIndexTitle: '聖經書卷目錄',
  booksCountLabel: '66 卷書',
  chapterCountShort: (count) => `${count} 章`,
  filterBooksPlaceholder: '搜尋書卷名稱...',
  clearFilterAria: '清除書卷篩選',
  filterAll: '全部',
  filterOld: '舊約',
  filterNew: '新約',
  filterIllustratedOnly: '已繪插畫',
  illustratedTooltip: '全本 66 卷共 1,189 章皆已繪製專屬古典油畫',
  filterSavedOnly: '已收藏',
  savedFilterTooltip: '僅顯示含書籤、高光標註或研經筆記的書卷與章節',
  noSavedChaptersHint: '尚無已收藏章節。閱讀時為經文加入書籤、標註或寫下筆記，即可在此快速篩選。',
  galleryButton: '畫廊',
  galleryTitle: '聖經古典油畫畫廊',
  gallerySubtitle: (illustratedCount, totalChapters) =>
    `全本 ${illustratedCount.toLocaleString()} / ${totalChapters.toLocaleString()} 章古典油畫完整典藏`,
  galleryAllBooks: '全部書卷',
  gallerySearchPlaceholder: '依書卷或畫面主題搜尋油畫...',
  galleryEmpty: '找不到符合條件的章節油畫。',
  closeGalleryAria: '關閉油畫畫廊',
  galleryFilterFeatured: '精選',
  galleryFilterBookmarked: '已收藏',
  galleryBackToGrid: '返回畫廊',
  galleryOpenChapter: '前往閱讀本章',
  galleryOpenBookButton: '翻頁聖經',
  galleryDownloadPlate: '下載油畫',
  galleryBookmarkButton: '收藏',
  galleryBookmarkedButton: '已收藏',
  galleryPrevAria: '上一幅油畫',
  galleryNextAria: '下一幅油畫',
  sidebarFooterHint: '全本 66 卷（1,189 章）皆已完備離線經文、古典油畫、詩歌與多篇幅靈修解析。',
  noMatchingBooks: (filter) => `找不到符合「${filter}」的書卷。`,
  featuredChapterTooltip: (ref, isFeatured) => (isFeatured ? `${ref}（完整預製離線章節）` : ref),
  searchPlaceholder: '搜尋經文、主題或章節（例如：約翰福音 3:16、焦慮中的安慰）...',
  tryLabel: '試試看：',
  starterQueries: ['焦慮中的安慰', '今日的力量', '愛是恆久忍耐', '約翰福音 3:16', '詩篇 23'],
  listeningLabel: '正在聆聽',
  searchingLabel: '搜尋中…',
  searchScopeLabel: '範圍：',
  searchScopeAll: '整本聖經',
  searchScopeBook: (bookName) => `僅 ${bookName}`,
  noSearchResults: '本地索引中找不到相符經文，請試著搜尋主題（如「平安」）或書卷章節（如「詩篇 23」）。',
  loadingBookLabel: (bookName) => `正在載入 ${bookName}…`,
  bookLoadError: (bookName) => `無法載入 ${bookName} 資料，請檢查網路後重試。`,
  retryButton: '重試',
  speechUnsupportedNotice: '語音搜尋需要 Chrome、Edge 或 Safari 瀏覽器的語音辨識支援。',
  speechMicErrorNotice: '無法擷取麥克風音訊，您也可以直接在上方輸入關鍵字搜尋。',
  clearSearchAria: '清除搜尋',
  voiceSearchAria: '語音搜尋',
  stopVoiceSearchAria: '停止語音搜尋',
  featuredEditionsLabel: '精選預製章節：',
  offlineArchiveBadge: '100% 本地離線靜態資料庫',
  prevButton: '上一章',
  nextButton: '下一章',
  prevChapterAria: '上一章',
  nextChapterAria: '下一章',
  versesUnit: '節經文',
  reflectionUnit: '分鐘靈修',
  voiceLabel: '聲線',
  playPodcastButton: '播放語音導讀',
  viewLyricsButton: '查看詩歌歌詞',
  hideLyricsButton: '隱藏詩歌歌詞',
  shareExportButton: '分享 / 匯出',
  downloadPdfButton: '下載 PDF',
  exportingLabel: '匯出中…',
  copyRichText: '複製富文本與插畫',
  copyPlainText: '複製純文字',
  shareViaDevice: '透過裝置分享…',
  copyLinkButton: '複製連結',
  copySessionLink: '複製章節分享連結 (URI)',
  copiedLinkNotice: (url) => `已複製章節分享連結：${url}`,
  exportPdf: '匯出靈修講義 (PDF)',
  downloadBookPdfButton: '整卷 PDF',
  exportBookPdf: (bookName) => `下載完整《${bookName}》(PDF)`,
  exportingBookProgress: (done, total) => (total > 0 ? `整卷 PDF ${done}/${total}` : '正在準備整卷…'),
  copiedRichNotice: '已複製完整經文與圖片至剪貼簿。',
  copiedPlainNotice: '已複製純文字經文與靈修內容。',
  clipboardUnavailableNotice: '瀏覽器未允許存取剪貼簿。',
  pdfExportedNotice: '已匯出 PDF 靈修講義。',
  bookPdfExportedNotice: (bookName) => `已下載完整《${bookName}》PDF。`,
  pdfFailedNotice: '此瀏覽器無法匯出 PDF。',
  devotionalKicker: '靈修默想',
  devotionalExportLabel: '靈修默想',
  lyricsExportLabel: '敬拜詩歌歌詞',
  historicalBackground: '歷史背景',
  theologicalContext: '神學脈絡',
  practicalApplication: '生活應用',
  reflectionPrayer: '默想禱告',
  hymnKicker: '敬拜詩歌歌詞',
  readLyricsButton: '朗讀歌詞',
  copyLyricsButton: '複製歌詞',
  copiedLabel: '已複製',
  verse1Label: '第一段',
  chorusLabel: '副歌',
  verse2Label: '第二段',
  bridgeLabel: '橋段',
  figurePrefix: '圖版',
  offlinePlateLabel: '離線經典研經圖版',
  archivalPlateSubtitle: (translation) => `典藏研經圖版 · ${translation}`,
  paintingViewButton: '靜態油畫',
  videoSceneButton: '動畫短片',
  downloadVideoButton: '下載 MP4',
  videoSceneCaption: '離線古典動畫短片',
  videoNarrateOnLabel: '人聲同步：開',
  videoNarrateOffLabel: '人聲同步：關',
  videoNarrateAria: '切換短片人聲同步朗讀',
  loadingArchive: '正在載入本地離線經文資料庫…',
  podcastLabel: '語音導讀',
  lyricsModeLabel: '敬拜詩歌',
  scripturePartLabel: (part, voice) => `經文朗讀 · 第 ${part} 段（${voice}）`,
  devotionalPartLabel: (voice, isSecond) =>
    isSecond ? `生活應用與禱告（${voice}）` : `歷史與神學解析（${voice}）`,
  lyricsReadingLabel: (voice) => `詩歌歌詞朗讀（${voice}）`,
  partProgress: (part, total) => `第 ${part}/${total} 段`,
  playingPartProgress: (part, total, label) => `正在播放第 ${part}/${total} 段 · ${label}`,
  audioFallbackError: '無法載入備用語音音檔。',
  audioSynthUnavailable: (bcp47) => `此瀏覽器尚未安裝 ${bcp47} 語音合成聲線。`,
  voicePickerAuto: '自動（最佳系統聲線）',
  voicePickerAria: '選擇朗讀聲線',
  studioVoiceGroupLabel: '跨裝置共享聲線（iPhone 與 Mac 一致）',
  deviceVoiceGroupLabel: '裝置內建聲線（離線）',
  studioVoiceOptionLabel: (name) => `共享聲線 · ${name}`,
  fontSizeAria: '閱讀字體大小',
  fontSizes: {
    sm: '小',
    md: '標準',
    lg: '大',
  },
  cacheBookButton: '離線快取本卷',
  cachingBookLabel: '快取中…',
  bookCachedNotice: (bookName, count) => `已將 ${bookName} 的 ${count} 個章節快取至離線儲存區。`,
  bookmarkVerseAria: (verse, saved) => (saved ? `取消第 ${verse} 節書籤` : `收藏第 ${verse} 節經文`),
  playFromVerseAria: (verse) => `從第 ${verse} 節開始朗讀`,
  bilingualButton: '雙語對照',
  bilingualTooltip: '並排對照英文與中文經文',
  bilingualTooltipDynamic: (chineseScript) =>
    chineseScript === 'zh' ? '並排對照英文與繁體中文經文' : '並排對照英文與簡體中文經文',
  bilingualHeaderLabel: (translation) => `對照譯本：${translation}`,
  chineseSwitchLabel: '中文',
  englishSwitchLabel: 'EN',
  scriptSimplifiedShort: '简',
  scriptTraditionalShort: '繁',
  scriptSimplifiedLabel: '簡體中文',
  scriptTraditionalLabel: '繁體中文',
  scriptToggleAria: (isTraditional) =>
    isTraditional ? '一鍵切換為簡體中文' : '一鍵切換為繁體中文',
  langToggleAria: (isEnglish) =>
    isEnglish ? '切換為中文介面與經文' : '切換為英文介面與經文',
  audioModeFull: '完整導讀',
  audioModeScripture: '僅讀經文',
  autoNextLabel: '連播下一章',
  sleepTimerOff: '定時',
  sleepTimerChapter: '本章結束',
  sleepTimerActive: (minutes) => `${minutes}分`,
  sleepTimerAria: '睡眠定時器',
  downloadAllBooksButton: '下載全本 66 卷離線',
  downloadTextOnlyButton: '僅文字 (~47 MB)',
  downloadFullArchiveButton: '含 1,189 幅油畫 (~175 MB)',
  downloadingAllProgress: (done, total) => `正在快取 ${done} / ${total}…`,
  allBooksCachedLabel: '全本 66 卷已離線儲存',
  allBooksTextCachedLabel: '全本 66 卷經文已離線儲存',
  allBooksCachedNotice: (count) => `已完成全本 66 卷共 ${count} 份離線檔案快取。`,
  storageAvailableLabel: (freeLabel) => `裝置可用空間 ${freeLabel}`,
  readingPlansButton: '讀經計畫',
  readingPlansTitle: '每日讀經計畫',
  readingPlansSubtitle: '依照系統化進度離線研讀聖經，所有打卡進度皆私密儲存在您的瀏覽器本機。',
  planDayLabel: (day) => `第 ${day} 天`,
  planProgressSummary: (done, total) => `已完成 ${done} / ${total} 天`,
  planNextUpLabel: '今日進度',
  planMarkDone: '標記完成',
  planCompletedBadge: '已完成',
  planSelectAria: (title) => `選擇讀經計畫：${title}`,
  planMetadata: {
    gospels_30: { title: '30 天四福音書', subtitle: '馬太、馬可、路加、約翰福音（每日約 3 章）' },
    psalms_proverbs_31: { title: '31 天詩篇與箴言', subtitle: '一個月讀完 150 篇詩篇與 31 章箴言' },
    nt_90: { title: '90 天新約全書', subtitle: '馬太福音至啟示錄（每日約 3 章）' },
    bible_year: { title: '365 天全年讀經', subtitle: '一年讀遍全本 66 卷、1,189 章聖經' },
  },
  noteVerseAria: (verse, hasNote) => (hasNote ? `編輯第 ${verse} 節研經筆記` : `新增第 ${verse} 節研經筆記`),
  notePlaceholder: '寫下本節經文的個人靈修筆記或串珠參考…',
  saveNoteButton: '儲存筆記',
  deleteNoteButton: '刪除',
  cancelNoteButton: '取消',
  personalNoteLabel: '研經筆記',
  notesTab: '筆記',
  emptyNotes: '點擊任意經節旁的筆記圖示，即可在本機瀏覽器私密保存個人研經心得。',
  clearNotesAria: '清除所有筆記',
  removeNoteAria: '移除筆記',
  exportBackupButton: '匯出備份 (.json)',
  importBackupButton: '匯入備份',
  backupExportedNotice: '已將閱讀紀錄、書籤、筆記與讀經計畫匯出為 JSON 備份。',
  backupImportedNotice: (count) => `已從備份檔還原 ${count} 筆研經資料。`,
  backupInvalidNotice: '備份檔格式無效，請選擇聖經之音匯出的 JSON 檔案。',
  seoChapterDescription: (ref, translation) =>
    `在聖經之音離線閱讀 ${ref}（${translation}）、多篇幅靈修導讀、裝置自然語音朗讀與個人研經筆記。`,
  historyTab: '紀錄',
  bookmarksTab: '書籤',
  highlightsTab: '螢光標註',
  emptyBookmarks: '點擊任意經節旁的書籤圖示，即可於瀏覽器 IndexedDB 私密收藏喜愛的經文。',
  emptyHighlights: '點擊任意經節旁的螢光筆圖示，即可標記重點經文色彩。',
  clearBookmarksAria: '清除所有書籤',
  clearHighlightsAria: '清除所有標註',
  removeBookmarkAria: '移除書籤',
  removeHighlightAria: '移除標註',
  highlightVerseAria: (verse) => `為第 ${verse} 節標記重點色彩`,
  highlightColors: {
    amber: '暖金',
    sage: '青綠',
    sky: '藍灰',
  },
  clearHighlightLabel: '清除',
  copyVerseAria: (verse) => `複製第 ${verse} 節經文與直達連結`,
  copiedVerseNotice: '已複製該節經文與直達分享連結。',
  filterLibraryPlaceholder: '搜尋筆記、書籤或標註內容…',
  noMatchingLibraryItems: '找不到符合條件的紀錄。',
  exportMarkdownButton: '匯出筆記 (.md)',
  markdownExportedNotice: '已將筆記、書籤與標註匯出為 Markdown 文件。',
  wakeLockLabel: '螢幕常亮',
  wakeLockActiveAria: '播放期間保持螢幕常亮中（點擊關閉）',
  wakeLockInactiveAria: '播放期間保持螢幕常亮（點擊開啟）',
  streakDaysLabel: (days) => `連續研讀 ${days} 天`,
  longestStreakLabel: (days) => `最佳 ${days} 天`,
  continueReadingPrefix: '繼續上次閱讀：',
  resumeReadingButton: '繼續閱讀',
  dismissBannerAria: '關閉繼續閱讀提示',
  historyTitle: '研經紀錄與書籤',
  emptyHistory: '瀏覽過的章節將會儲存在瀏覽器 IndexedDB 本地資料庫中，完全離線私密保存。',
  clearHistoryAria: '清除閱讀紀錄',
  confirmClearPrompt: (tabLabel) => `確定清除全部「${tabLabel}」？`,
  confirmClearButton: '確認清除',
  closeHistoryAria: '關閉研經抽屜',
  closeDialogAria: '關閉視窗',
  offlineBanner: '離線模式 · 正在使用本地快取經文',
  installApp: '安裝應用程式',
  addToHome: '加入主畫面',
  refreshAppButton: '重新整理',
  refreshingAppLabel: '更新中…',
  refreshAppAria: '檢查並重新載入最新版本',
  refreshAppTooltip: '檢查應用程式更新並重新載入最新版本',
  voiceTimbres: {
    Fenrir: '沉穩男中音',
    Kore: '清澈女中音',
    Puck: '明亮男高音',
    Charon: '渾厚男低音',
    Zephyr: '溫柔女高音',
  },
  howItWorks: {
    title: '聖經之音如何 100% 離線運作',
    leadBeforeBold: '聖經之音全程採用',
    leadBold: '本地公版聖經文本與建置時期預先產生的靜態資料包',
    leadAfterBold: '——執行期間完全不呼叫任何雲端大語言模型（LLM）、線上翻譯或生成式 API。',
    cards: [
      {
        title: '建置時預先編譯靜態書庫',
        body: '各語言經文、不同篇幅的靈修解析與詩歌歌詞，都在建置時預先寫入靜態 JSON 檔案：',
        code: '/data/',
      },
      {
        title: '本地端 BM25 與語音搜尋',
        body: '依書卷延遲載入詞頻索引檔與全文搜尋，零延遲離線完成：',
        code: 'books/*.json',
      },
      {
        title: '裝置端自然人聲朗讀',
        body: '語音播放直接由您的作業系統與瀏覽器內建聲線即時逐句朗讀經文，無須下載音檔：',
        code: 'speechSynthesis',
      },
      {
        title: 'PWA 離線快取與主畫面安裝',
        body: '透過 Workbox Service Worker 將網頁、插畫與靜態資料庫快取於手機本地，支援 iOS 加入主畫面離線開啟。',
      },
    ],
    shortcutsTitle: '桌面鍵盤快捷鍵',
    shortcuts: [
      { keys: ['←', '→'], label: '切換上一章或下一章' },
      { keys: ['Space'], label: '播放或暫停語音導讀' },
      { keys: ['/'], label: '快速聚焦經文搜尋列' },
      { keys: ['B'], label: '收藏目前朗讀節或首節書籤' },
      { keys: ['Esc'], label: '關閉目前的對話框或側邊抽屜' },
    ],
    pipelineTitle: '建置時離線資料產生腳本',
    pipelineDesc: '如需擴充更多語言或章節靜態檔，可於本機執行：',
    scopeTitle: '各語言離線涵蓋說明',
    scopeDesc:
      '預設收錄英文 (WEB) 與簡體中文 (和合本) 共 66 卷書、1,189 章完整經文、五種篇幅靈修、敬拜詩歌與語音朗讀。如需其他語言，可隨時執行 npm run pregenerate -- --langs=<語言代碼> 擴充。',
  },
  iosGuide: {
    title: '安裝到 iPhone / iPad 主畫面',
    step1Before: '請使用 iPhone 或 iPad 上的 ',
    step1Bold: 'Safari',
    step1After: ' 瀏覽器開啟本網站。',
    step2Before: '點擊 Safari 工具列上的 ',
    step2Bold: '分享',
    step2After: ' 圖示。',
    step3Before: '向下捲動選單並點擊 ',
    step3Bold: '加入主畫面',
    desc: '加入後即可像原生 App 一樣全螢幕啟動，並離線閱讀已快取的經文、靈修、詩歌與插畫。',
    gotIt: '知道了',
  },
  desktopGuide: {
    modalTitle: '安裝聖經之音應用程式',
    tabDesktop: 'MacBook / 電腦桌面',
    tabMobile: 'iPhone / iPad 主畫面',
    safariTitle: 'MacBook Safari 瀏覽器',
    safariStep1: '在頂部選單點擊「檔案」→「加入 Dock…」（或點擊 Safari 工具列「分享」圖示 →「加入 Dock」）。',
    safariStep2: '點擊「加入」，即可建立獨立視窗運行的桌面應用程式。',
    chromeTitle: 'MacBook / 電腦 Chrome 或 Edge',
    chromeStep1: '點擊網址列右側的「安裝」圖示，或點選右上角選單 ⋮ →「投放、儲存及分享」→「安裝聖經之音…」。',
    chromeStep2: '確認「安裝」後即可從「應用程式」或 Dock 啟動；若要放桌面可拖曳替身至 Mac 桌面。',
    desktopTip: '提示：安裝完成後，可從 Mac「應用程式」資料夾建立替身（Alias）放在桌面上隨時開啟。',
    iframeNotice: '目前位於內嵌預覽框架中，請先在新分頁直接開啟本頁再執行瀏覽器安裝。',
    openNewTab: '在新分頁開啟以安裝',
  },
  unseeded: {
    referenceTopic: '章節索引',
    searchTitle: (ref) => `${ref} · 正典章節`,
    searchSnippet: (ref) => `在離線閱讀器中開啟 ${ref}。`,
    otLabel: '舊約聖經',
    ntLabel: '新約聖經',
    verse1: (ref, testament, chapters) =>
      `${ref} 收錄於${testament}正典（全卷共 ${chapters} 章）。此語言套件尚未編譯此章節的靜態資料。`,
    verse2: (ref, key) =>
      `您可切換至英文 (WEB) 或簡體中文 (和合本) 閱讀完整 1,189 章內容，或執行 npm run pregenerate -- --chapters=${key} 產生此語言的 ${ref}。`,
    devTitle: (ref) => `${ref} — 離線正典收錄說明`,
    historicalBackground: (bookName, bookId, testament) =>
      `${bookName}為六十六卷聖經正典的第 ${bookId} 卷書（${testament}）。完整離線導讀內容係於建置時期透過 scripts/pregenerate.ts 預先編譯產生，而非執行時動態生成。`,
    theologicalContext: () =>
      '本應用已預先在英文 (WEB) 與簡體中文 (和合本) 中完整收錄全本 66 卷、1,189 章聖經經文、五種篇幅靈修與敬拜詩歌，並可完全離線使用。',
    practicalApplication: (ref) =>
      `本程式完全離線運作，零雲端 LLM 或即時翻譯呼叫。您可執行預先生成腳本為其他語言補充 ${ref} 的靜態檔案。`,
    reflectionPrayer: (ref) =>
      `主啊，當我們研讀 ${ref} 與思想祢的話語時，求祢賜下安靜專注的心，引導我們行在祢的真理之中。阿們。`,
    songTitle: (ref) => `${ref} 默想詩歌`,
    tempoNote: '安靜研讀 · 尚未預製此章完整曲詞',
    songVerse1: (ref) => [
      `${ref} 的話語存留於正典之中，`,
      '靜候匯入離線聖經書庫與詩歌；',
    ],
    songChorus: [
      '於建置時預先編譯靜態篇章，',
      '無須連網亦能每日頌讚主恩言。',
    ],
    songVerse2: [
      '不依賴雲端模型即時生成，',
      '本地典藏經文時時伴隨同行。',
    ],
    songBridge: ['執行 npm run pregenerate 即可為本章建立完整離線詩歌與導讀。'],
  },
  nav: {
    flashcards: '閃卡首頁',
    reader: '經文閱讀',
    book: '翻頁聖經',
    gallery: '油畫畫廊',
    plans: '讀經計畫',
    library: '研經庫',
  },
  bookView: {
    title: '典藏翻頁聖經',
    spreadLabel: '雙頁對開',
    singlePageLabel: '單頁精讀',
    paperParchment: '羊皮古紙',
    paperLinen: '象牙紙白',
    paperNight: '燭光夜讀',
    turnSoundOn: '翻頁紙聲已開',
    turnSoundOff: '翻頁紙聲已關',
    prevPageAria: '向前翻頁',
    nextPageAria: '向後翻頁',
    pageOf: (page, total) => `第 ${page} / ${total} 頁`,
    spreadOf: (left, right, total) => `第 ${left}–${right} 頁 / 共 ${total} 頁`,
    chapterColophon: (nextRef) => (nextRef ? `向後翻頁續讀 ${nextRef}` : '全書終 · 細拉'),
    flipHint: '拖曳書頁邊緣、輕點左右頁側或按方向鍵即可真實翻頁',
    indexButton: '書卷目錄',
    studyViewButton: '研經詳解',
    listenButton: '語音朗讀',
    stopListenButton: '停止朗讀',
    ribbonSavedAria: '取下本章紅絲帶書籤',
    ribbonSaveAria: '夾上本章紅絲帶書籤',
    fontSizeLabel: '字體',
    chapterSelectAria: '切換章節',
    bookSelectAria: '選擇書卷',
    endOfBibleNotice: '啟示錄 22 章 · 聖經正典終章',
    enterFullScreenLabel: '全螢幕',
    exitFullScreenLabel: '結束全螢幕',
    enterFullScreenAria: '進入全螢幕閱讀',
    exitFullScreenAria: '結束全螢幕閱讀',
    searchButton: '搜尋',
    searchModalTitle: '離線聖經全文搜尋',
    moreMenuButton: '功能與切換',
    moreMenuAria: '開啟檢視切換、研經工具與朗讀聲線選單',
    viewsSectionLabel: '切換閱讀模式',
    toolsSectionLabel: '離線研經工具',
    noteActionLabel: '筆記',
    editNoteActionLabel: '編輯筆記',
    resumedFromBookmark: (ref, page) =>
      page && page > 1 ? `接續書籤位置：${ref} · 第 ${page} 頁` : `接續書籤位置：${ref}`,
    coverButton: '封面',
    openBookCoverButton: '翻開典藏聖經',
    coverEditionKicker: '全本 66 卷 · 1,189 章古典油畫典藏版',
    coverOpenHint: '輕觸聖經封面即可翻開至目前章節',
  },
  flashcards: {
    eyebrow: '互動式研經閃卡',
    headingNT: '新約聖經閃卡',
    headingOT: '舊約聖經閃卡',
    headingAll: '全本 66 卷典藏油畫閃卡',
    headingBookmarked: '書籤收藏閃卡',
    subtitle: '匯集全本 1,189 章古典油畫、核心金句與靈修精華，隨時翻卡默想或自我測驗。',
    scopeNew: '新約聖經',
    scopeOld: '舊約聖經',
    scopeAll: '全本 66 卷',
    scopeBookmarked: '書籤章節',
    sectionAllNT: '新約全 27 卷',
    sectionAllOT: '舊約全 39 卷',
    sectionGospels: '四福音書（馬太至約翰）',
    sectionActs: '使徒行傳',
    sectionPaul: '保羅書信',
    sectionGeneral: '大公書信與希伯來書',
    sectionRevelation: '啟示錄',
    studyMode: '研讀模式',
    quizMode: '記憶測驗',
    shuffleLabel: '隨機洗牌',
    orderedLabel: '依序排列',
    resetMastery: '重設進度',
    flipCard: '翻面查看解析',
    showFront: '翻回正面',
    listenCard: '朗讀閃卡',
    stopAudio: '停止朗讀',
    markMastered: '已掌握',
    masteredLabel: '已掌握',
    reviewAgain: '稍後複習',
    openChapter: '開啟完整章節',
    upNextHeading: '接下來待複習',
    progressLabel: '本組掌握進度',
    deckBooksHeading: '依書卷瀏覽閃卡',
    deckBooksSubtitle: '點選任意書卷，立即從第一章開始該書卷閃卡練習。',
    cardsUnit: '張閃卡',
    keyVerseLabel: '核心經文',
    takeawayLabel: '生活應用摘要',
    contextLabel: '歷史與神學背景',
    prayerLabel: '默想禱告',
    quizPromptTitle: '猜猜這是哪一卷與哪一章？',
    quizPromptHint: '先觀察古典油畫與下方經文線索，再翻卡核對書卷章數。',
    bilingualToggle: '中英對照',
    cardOfTotal: (current, total) => `第 ${current} / ${total} 張`,
    masteredFraction: (mastered, total) => `已掌握 ${mastered} / ${total}`,
    bookChaptersSummary: (chapters, mastered) =>
      mastered > 0 ? `共 ${chapters} 章 · 已掌握 ${mastered}` : `共 ${chapters} 章`,
    keyboardHint: '空白鍵翻卡 · 左右方向鍵切換 · A 鍵朗讀',
    emptyDeckTitle: '此分類尚無閃卡',
    emptyDeckHint: '您可先在閱讀時收藏書籤經節，或切回新約聖經預設閃卡組。',
    resetFiltersButton: '回到新約閃卡組',
    loadingCardText: '正在載入本章靈修精華…',
    shortsFilterTitle: '書卷篩選與設定',
    shortsDeckButton: '書卷',
    shortsAudioButton: '朗讀',
    shortsSaveButton: '收藏',
    shortsSavedButton: '已藏',
    shortsOpenDetailButton: '詳情',
    shortsPrevAria: '上一張閃卡',
    shortsNextAria: '下一張閃卡',
    shortsCloseFilterAria: '關閉篩選視窗',
    shortsCaptionsButton: '經文',
    shortsStopButton: '停止',
    shortsResumeButton: '繼續',
    shortsIndexButton: '目錄',
    shortsIndexAria: '開啟 66 卷聖經目錄以選擇閃卡',
    shortsIndexBanner: '點選書卷與章節，立即跳轉對應閃卡',
    shortsChapterPickerLabel: '選擇章節閃卡',
  },
};

const ZH_CN_STRINGS: UiStrings = {
  appName: '圣经之音',
  languageLabel: '语言',
  lengthLabel: '篇幅',
  narratorLabel: '朗读',
  minuteUnit: '分钟',
  historyButton: '阅读记录',
  bookmarksButton: '书签',
  howItWorksButton: '离线原理',
  themeDarkAria: '切换至夜间深色阅读模式',
  themeLightAria: '切换至日间明亮阅读模式',
  themeDarkLabel: '夜间模式',
  themeLightLabel: '日间模式',
  readingProgressAria: '本章阅读进度',
  jumpToVerseLabel: '跳至经节',
  jumpToVerseAria: '快速跳至指定经节',
  verseOptionLabel: (verse) => `第 ${verse} 节`,
  openIndexAria: '打开圣经目录',
  collapseIndexAria: '收起圣经目录',
  expandIndexAria: '展开圣经目录',
  closeIndexAria: '关闭圣经目录',
  canonicalIndexTitle: '圣经书卷目录',
  booksCountLabel: '66 卷书',
  chapterCountShort: (count) => `${count} 章`,
  filterBooksPlaceholder: '搜索书卷名称...',
  clearFilterAria: '清除书卷筛选',
  filterAll: '全部',
  filterOld: '旧约',
  filterNew: '新约',
  filterIllustratedOnly: '已绘插画',
  illustratedTooltip: '全本 66 卷共 1,189 章皆已绘制专属古典油画',
  filterSavedOnly: '已收藏',
  savedFilterTooltip: '仅显示含书签、高亮划线或研经笔记的书卷与章节',
  noSavedChaptersHint: '暂无已收藏章节。阅读时为经文加入书签、高亮或写下笔记，即可在此快速筛选。',
  galleryButton: '画廊',
  galleryTitle: '圣经古典油画画廊',
  gallerySubtitle: (illustratedCount, totalChapters) =>
    `全本 ${illustratedCount.toLocaleString()} / ${totalChapters.toLocaleString()} 章古典油画完整典藏`,
  galleryAllBooks: '全部书卷',
  gallerySearchPlaceholder: '依书卷或画面主题搜索油画...',
  galleryEmpty: '找不到符合条件的章节油画。',
  closeGalleryAria: '关闭油画画廊',
  galleryFilterFeatured: '精选',
  galleryFilterBookmarked: '已收藏',
  galleryBackToGrid: '返回画廊',
  galleryOpenChapter: '前往阅读本章',
  galleryOpenBookButton: '翻页圣经',
  galleryDownloadPlate: '下载油画',
  galleryBookmarkButton: '收藏',
  galleryBookmarkedButton: '已收藏',
  galleryPrevAria: '上一幅油画',
  galleryNextAria: '下一幅油画',
  sidebarFooterHint: '全本 66 卷（1,189 章）皆已完备离线经文、古典油画、诗歌与多篇幅灵修解析。',
  noMatchingBooks: (filter) => `找不到符合「${filter}」的书卷。`,
  featuredChapterTooltip: (ref, isFeatured) => (isFeatured ? `${ref}（完整预制离线章节）` : ref),
  searchPlaceholder: '搜索经文、主题或章节（例如：约翰福音 3:16、焦虑中的安慰）...',
  tryLabel: '试试看：',
  starterQueries: ['焦虑中的安慰', '今日的力量', '爱是恒久忍耐', '约翰福音 3:16', '诗篇 23'],
  listeningLabel: '正在聆听',
  searchingLabel: '搜索中…',
  searchScopeLabel: '范围：',
  searchScopeAll: '整本圣经',
  searchScopeBook: (bookName) => `仅 ${bookName}`,
  noSearchResults: '本地索引中找不到相符经文，请试着搜索主题（如「平安」）或书卷章节（如「诗篇 23」）。',
  loadingBookLabel: (bookName) => `正在加载 ${bookName}…`,
  bookLoadError: (bookName) => `无法加载 ${bookName} 数据，请检查网络后重试。`,
  retryButton: '重试',
  speechUnsupportedNotice: '语音搜索需要 Chrome、Edge 或 Safari 浏览器的语音识别支持。',
  speechMicErrorNotice: '无法采集麦克风音频，您也可以直接在上方输入关键词搜索。',
  clearSearchAria: '清除搜索',
  voiceSearchAria: '语音搜索',
  stopVoiceSearchAria: '停止语音搜索',
  featuredEditionsLabel: '精选预制章节：',
  offlineArchiveBadge: '100% 本地离线静态数据库',
  prevButton: '上一章',
  nextButton: '下一章',
  prevChapterAria: '上一章',
  nextChapterAria: '下一章',
  versesUnit: '节经文',
  reflectionUnit: '分钟灵修',
  voiceLabel: '声线',
  playPodcastButton: '播放语音导读',
  viewLyricsButton: '查看诗歌歌词',
  hideLyricsButton: '隐藏诗歌歌词',
  shareExportButton: '分享 / 导出',
  downloadPdfButton: '下载 PDF',
  exportingLabel: '导出中…',
  copyRichText: '复制富文本与插画',
  copyPlainText: '复制纯文本',
  shareViaDevice: '通过设备分享…',
  copyLinkButton: '复制链接',
  copySessionLink: '复制章节分享链接 (URI)',
  copiedLinkNotice: (url) => `已复制章节分享链接：${url}`,
  exportPdf: '导出灵修讲义 (PDF)',
  downloadBookPdfButton: '整卷 PDF',
  exportBookPdf: (bookName) => `下载完整《${bookName}》(PDF)`,
  exportingBookProgress: (done, total) => (total > 0 ? `整卷 PDF ${done}/${total}` : '正在准备整卷…'),
  copiedRichNotice: '已复制完整经文与图片至剪贴板。',
  copiedPlainNotice: '已复制纯文本经文与灵修内容。',
  clipboardUnavailableNotice: '浏览器未允许访问剪贴板。',
  pdfExportedNotice: '已导出 PDF 灵修讲义。',
  bookPdfExportedNotice: (bookName) => `已下载完整《${bookName}》PDF。`,
  pdfFailedNotice: '此浏览器无法导出 PDF。',
  devotionalKicker: '灵修默想',
  devotionalExportLabel: '灵修默想',
  lyricsExportLabel: '敬拜诗歌歌词',
  historicalBackground: '历史背景',
  theologicalContext: '神学脉络',
  practicalApplication: '生活应用',
  reflectionPrayer: '默想祷告',
  hymnKicker: '敬拜诗歌歌词',
  readLyricsButton: '朗读歌词',
  copyLyricsButton: '复制歌词',
  copiedLabel: '已复制',
  verse1Label: '第一段',
  chorusLabel: '副歌',
  verse2Label: '第二段',
  bridgeLabel: '桥段',
  figurePrefix: '图版',
  offlinePlateLabel: '离线经典研经图版',
  archivalPlateSubtitle: (translation) => `典藏研经图版 · ${translation}`,
  paintingViewButton: '静态油画',
  videoSceneButton: '动画短片',
  downloadVideoButton: '下载 MP4',
  videoSceneCaption: '离线古典动画短片',
  videoNarrateOnLabel: '人声同步：开',
  videoNarrateOffLabel: '人声同步：关',
  videoNarrateAria: '切换短片人声同步朗读',
  loadingArchive: '正在载入本地离线经文数据库…',
  podcastLabel: '语音导读',
  lyricsModeLabel: '敬拜诗歌',
  scripturePartLabel: (part, voice) => `经文朗读 · 第 ${part} 段（${voice}）`,
  devotionalPartLabel: (voice, isSecond) =>
    isSecond ? `生活应用与祷告（${voice}）` : `历史与神学解析（${voice}）`,
  lyricsReadingLabel: (voice) => `诗歌歌词朗读（${voice}）`,
  partProgress: (part, total) => `第 ${part}/${total} 段`,
  playingPartProgress: (part, total, label) => `正在播放第 ${part}/${total} 段 · ${label}`,
  audioFallbackError: '无法载入备用语音音频。',
  audioSynthUnavailable: (bcp47) => `此浏览器尚未安装 ${bcp47} 语音合成声线。`,
  voicePickerAuto: '自动（最佳系统声线）',
  voicePickerAria: '选择朗读声线',
  studioVoiceGroupLabel: '跨设备共享声线（iPhone 与 Mac 一致）',
  deviceVoiceGroupLabel: '设备内置声线（离线）',
  studioVoiceOptionLabel: (name) => `共享声线 · ${name}`,
  fontSizeAria: '阅读字体大小',
  fontSizes: {
    sm: '小',
    md: '标准',
    lg: '大',
  },
  cacheBookButton: '离线缓存本卷',
  cachingBookLabel: '缓存中…',
  bookCachedNotice: (bookName, count) => `已将 ${bookName} 的 ${count} 个章节缓存至离线存储。`,
  bookmarkVerseAria: (verse, saved) => (saved ? `取消第 ${verse} 节书签` : `收藏第 ${verse} 节经文`),
  playFromVerseAria: (verse) => `从第 ${verse} 节开始朗读`,
  bilingualButton: '中英对照',
  bilingualTooltip: '并排对照中英文经文',
  bilingualTooltipDynamic: (chineseScript) =>
    chineseScript === 'zh' ? '并排对照英文与繁体中文经文' : '并排对照英文与简体中文经文',
  bilingualHeaderLabel: (translation) => `对照译本：${translation}`,
  chineseSwitchLabel: '中文',
  englishSwitchLabel: 'EN',
  scriptSimplifiedShort: '简',
  scriptTraditionalShort: '繁',
  scriptSimplifiedLabel: '简体中文',
  scriptTraditionalLabel: '繁体中文',
  scriptToggleAria: (isTraditional) =>
    isTraditional ? '一键切换为简体中文' : '一键切换为繁体中文',
  langToggleAria: (isEnglish) =>
    isEnglish ? '切换为中文界面与经文' : '切换为英文界面与经文',
  audioModeFull: '完整导读',
  audioModeScripture: '仅读经文',
  autoNextLabel: '连播下一章',
  sleepTimerOff: '定时',
  sleepTimerChapter: '本章结束',
  sleepTimerActive: (minutes) => `${minutes}分`,
  sleepTimerAria: '睡眠定时器',
  downloadAllBooksButton: '下载全本 66 卷离线',
  downloadTextOnlyButton: '仅文字 (~47 MB)',
  downloadFullArchiveButton: '含 1,189 幅油画 (~175 MB)',
  downloadingAllProgress: (done, total) => `正在缓存 ${done} / ${total}…`,
  allBooksCachedLabel: '全本 66 卷已离线缓存',
  allBooksTextCachedLabel: '全本 66 卷经文已离线缓存',
  allBooksCachedNotice: (count) => `已完成全本 66 卷共 ${count} 份离线文件缓存。`,
  storageAvailableLabel: (freeLabel) => `设备可用空间 ${freeLabel}`,
  readingPlansButton: '读经计划',
  readingPlansTitle: '每日读经计划',
  readingPlansSubtitle: '按照系统化进度离线研读圣经，所有打卡进度均私密保存在您的浏览器本地。',
  planDayLabel: (day) => `第 ${day} 天`,
  planProgressSummary: (done, total) => `已完成 ${done} / ${total} 天`,
  planNextUpLabel: '今日进度',
  planMarkDone: '标记完成',
  planCompletedBadge: '已完成',
  planSelectAria: (title) => `选择读经计划：${title}`,
  planMetadata: {
    gospels_30: { title: '30 天四福音书', subtitle: '马太、马可、路加、约翰福音（每日约 3 章）' },
    psalms_proverbs_31: { title: '31 天诗篇与箴言', subtitle: '一个月读完 150 篇诗篇与 31 章箴言' },
    nt_90: { title: '90 天新约全书', subtitle: '马太福音至启示录（每日约 3 章）' },
    bible_year: { title: '365 天全年读经', subtitle: '一年读遍全本 66 卷、1,189 章圣经' },
  },
  noteVerseAria: (verse, hasNote) => (hasNote ? `编辑第 ${verse} 节研经笔记` : `添加第 ${verse} 节研经笔记`),
  notePlaceholder: '写下本节经文的个人灵修笔记或串珠参考…',
  saveNoteButton: '保存笔记',
  deleteNoteButton: '删除',
  cancelNoteButton: '取消',
  personalNoteLabel: '研经笔记',
  notesTab: '笔记',
  emptyNotes: '点击任意经节旁的笔记图标，即可在本地浏览器私密保存个人研经心得。',
  clearNotesAria: '清除所有笔记',
  removeNoteAria: '移除笔记',
  exportBackupButton: '导出备份 (.json)',
  importBackupButton: '导入备份',
  backupExportedNotice: '已将阅读记录、书签、笔记与读经计划导出为 JSON 备份。',
  backupImportedNotice: (count) => `已从备份文件恢复 ${count} 笔研经资料。`,
  backupInvalidNotice: '备份文件格式无效，请选择圣经之音导出的 JSON 文件。',
  seoChapterDescription: (ref, translation) =>
    `在圣经之音离线阅读 ${ref}（${translation}）、多篇幅灵修导读、设备自然语音朗读与个人研经笔记。`,
  historyTab: '记录',
  bookmarksTab: '书签',
  highlightsTab: '高亮',
  emptyBookmarks: '点击任意经节旁的书签图标，即可在浏览器 IndexedDB 中私密收藏喜爱的经文。',
  emptyHighlights: '点击任意经节旁的高亮图标，即可用不同颜色标记重点经文。',
  clearBookmarksAria: '清除所有书签',
  clearHighlightsAria: '清除所有高亮',
  removeBookmarkAria: '移除书签',
  removeHighlightAria: '移除高亮',
  highlightVerseAria: (verse) => `为第 ${verse} 节标记高亮颜色`,
  highlightColors: {
    amber: '暖金',
    sage: '浅绿',
    sky: '青灰',
  },
  clearHighlightLabel: '清除',
  copyVerseAria: (verse) => `复制第 ${verse} 节经文与直达链接`,
  copiedVerseNotice: '已复制该节经文与直达分享链接。',
  filterLibraryPlaceholder: '筛选笔记、书签或高亮内容…',
  noMatchingLibraryItems: '找不到匹配的保存内容。',
  exportMarkdownButton: '导出笔记 (.md)',
  markdownExportedNotice: '已将笔记、书签与高亮导出为 Markdown 文档。',
  wakeLockLabel: '防息屏',
  wakeLockActiveAria: '播放期间保持屏幕常亮中（点击关闭）',
  wakeLockInactiveAria: '播放期间保持屏幕常亮（点击开启）',
  streakDaysLabel: (days) => `连续阅读 ${days} 天`,
  longestStreakLabel: (days) => `最高 ${days} 天`,
  continueReadingPrefix: '继续上次阅读：',
  resumeReadingButton: '继续阅读',
  dismissBannerAria: '关闭继续阅读提示',
  historyTitle: '研经记录与书签',
  emptyHistory: '浏览过的章节将会保存在浏览器 IndexedDB 本地数据库中，完全离线私密保存。',
  clearHistoryAria: '清除阅读记录',
  confirmClearPrompt: (tabLabel) => `确定清除全部「${tabLabel}」？`,
  confirmClearButton: '确认清除',
  closeHistoryAria: '关闭研经抽屉',
  closeDialogAria: '关闭窗口',
  offlineBanner: '离线模式 · 正在使用本地缓存经文',
  installApp: '安装应用',
  addToHome: '添加到主屏幕',
  refreshAppButton: '刷新版本',
  refreshingAppLabel: '更新中…',
  refreshAppAria: '检查并加载最新版本',
  refreshAppTooltip: '检查应用更新并刷新加载最新版本',
  voiceTimbres: {
    Fenrir: '沉稳男中音',
    Kore: '清澈女中音',
    Puck: '明亮男高音',
    Charon: '浑厚男低音',
    Zephyr: '温柔女高音',
  },
  howItWorks: {
    title: '圣经之音如何 100% 离线运作',
    leadBeforeBold: '圣经之音全程采用',
    leadBold: '本地公版圣经文本与构建时期预先生成的静态数据包',
    leadAfterBold: '——运行期间完全不调用任何云端大语言模型（LLM）、在线翻译或生成式 API。',
    cards: [
      {
        title: '构建时预先编译静态书库',
        body: '各语言经文、不同篇幅的灵修解析与诗歌歌词，都在构建时预先写入静态 JSON 文件：',
        code: '/data/',
      },
      {
        title: '本地端 BM25 与语音搜索',
        body: '按书卷懒加载词频索引文件与全文搜索，零延迟离线完成：',
        code: 'books/*.json',
      },
      {
        title: '设备端自然人声朗读',
        body: '语音播放直接由您的操作系统与浏览器内置声线实时逐句朗读经文，无需下载音频文件：',
        code: 'speechSynthesis',
      },
      {
        title: 'PWA 离线缓存与主屏幕安装',
        body: '通过 Workbox Service Worker 将网页、插画与静态数据库缓存于手机本地，支持 iOS 添加到主屏幕离线打开。',
      },
    ],
    shortcutsTitle: '桌面键盘快捷键',
    shortcuts: [
      { keys: ['←', '→'], label: '切换上一章或下一章' },
      { keys: ['Space'], label: '播放或暂停语音导读' },
      { keys: ['/'], label: '快速聚焦经文搜索栏' },
      { keys: ['B'], label: '收藏当前朗读节或首节书签' },
      { keys: ['Esc'], label: '关闭当前弹窗或研经抽屉' },
    ],
    pipelineTitle: '构建时离线数据生成脚本',
    pipelineDesc: '如需扩充更多语言或章节静态文件，可在本机运行：',
    scopeTitle: '各语言离线覆盖说明',
    scopeDesc:
      '默认收录英文 (WEB) 与简体中文 (和合本) 共 66 卷书、1,189 章完整经文、五种篇幅灵修、敬拜诗歌与语音朗读。如需其他语言，可随时执行 npm run pregenerate -- --langs=<语言代码> 扩充。',
  },
  iosGuide: {
    title: '安装到 iPhone / iPad 主屏幕',
    step1Before: '请使用 iPhone 或 iPad 上的 ',
    step1Bold: 'Safari',
    step1After: ' 浏览器打开本网站。',
    step2Before: '点击 Safari 工具栏上的 ',
    step2Bold: '分享',
    step2After: ' 图标。',
    step3Before: '向下滚动菜单并点击 ',
    step3Bold: '添加到主屏幕',
    desc: '添加后即可像原生应用一样全屏幕启动，并离线阅读已缓存的经文、灵修、诗歌与插画。',
    gotIt: '知道了',
  },
  desktopGuide: {
    modalTitle: '安装圣经之音应用',
    tabDesktop: 'MacBook / 电脑桌面',
    tabMobile: 'iPhone / iPad 主屏幕',
    safariTitle: 'MacBook Safari 浏览器',
    safariStep1: '点击顶部菜单栏「文件」→「添加到程序坞…」（或点击 Safari 工具栏「分享」图标 →「添加到程序坞」）。',
    safariStep2: '点击「添加」，即可生成独立窗口运行的 Mac 应用。',
    chromeTitle: 'MacBook / 电脑 Chrome 或 Edge',
    chromeStep1: '点击地址栏右侧的「安装」图标，或点击右上角菜单 ⋮ →「投放、保存和分享」→「安装圣经之音…」。',
    chromeStep2: '确认「安装」后即可从「应用程序」或程序坞启动。',
    desktopTip: '提示：安装后可从「应用程序」或 Chrome 应用文件夹创建替身（Alias）放到 Mac 桌面上。',
    iframeNotice: '当前处于内嵌预览框中，请先在新标签页直接打开本应用再进行安装。',
    openNewTab: '在新标签页打开以安装',
  },
  unseeded: {
    referenceTopic: '章节索引',
    searchTitle: (ref) => `${ref} · 正典章节`,
    searchSnippet: (ref) => `在离线阅读器中打开 ${ref}。`,
    otLabel: '旧约圣经',
    ntLabel: '新约圣经',
    verse1: (ref, testament, chapters) =>
      `${ref} 收录于${testament}正典（全卷共 ${chapters} 章）。当前语言包尚未编译此章节的静态数据。`,
    verse2: (ref, key) =>
      `您可切换至英文 (WEB) 或简体中文 (和合本) 阅读完整 1,189 章内容，或运行 npm run pregenerate -- --chapters=${key} 生成此语言的 ${ref}。`,
    devTitle: (ref) => `${ref} — 离线正典收录说明`,
    historicalBackground: (bookName, bookId, testament) =>
      `${bookName}为六十六卷圣经正典的第 ${bookId} 卷书（${testament}）。完整离线导读内容系于构建时期通过 scripts/pregenerate.ts 预先编译生成，而非运行时动态生成。`,
    theologicalContext: () =>
      '本应用已在英文 (WEB) 与简体中文 (和合本) 中完整收录全本 66 卷、1,189 章圣经经文、五种篇幅灵修与敬拜诗歌，支持全离线阅读与朗读。',
    practicalApplication: (ref) =>
      `本程序完全离线运作，零云端 LLM 或实时翻译调用。您可运行预先生成脚本为其他语言补充 ${ref} 的静态文件。`,
    reflectionPrayer: (ref) =>
      `主啊，当我们研读 ${ref} 与思想你的话语时，求你赐下安静专注的心，引导我们行在你的真理之中。阿们。`,
    songTitle: (ref) => `${ref} 默想诗歌`,
    tempoNote: '安静研读 · 尚未预制此章完整曲词',
    songVerse1: (ref) => [
      `${ref} 的话语存留于正典之中，`,
      '静候导入离线圣经书库与诗歌；',
    ],
    songChorus: [
      '于构建时预先编译静态篇章，',
      '无须联网亦能每日颂赞主恩言。',
    ],
    songVerse2: [
      '不依赖云端模型实时生成，',
      '本地典藏经文时时伴随同行。',
    ],
    songBridge: ['运行 npm run pregenerate 即可为本章建立完整离线诗歌与导读。'],
  },
  nav: {
    flashcards: '闪卡首页',
    reader: '经文阅读',
    book: '翻页圣经',
    gallery: '油画画廊',
    plans: '读经计划',
    library: '研经库',
  },
  bookView: {
    title: '典藏翻页圣经',
    spreadLabel: '双页对开',
    singlePageLabel: '单页精读',
    paperParchment: '羊皮古纸',
    paperLinen: '象牙纸白',
    paperNight: '烛光夜读',
    turnSoundOn: '翻页纸声已开',
    turnSoundOff: '翻页纸声已关',
    prevPageAria: '向前翻页',
    nextPageAria: '向后翻页',
    pageOf: (page, total) => `第 ${page} / ${total} 页`,
    spreadOf: (left, right, total) => `第 ${left}–${right} 页 / 共 ${total} 页`,
    chapterColophon: (nextRef) => (nextRef ? `向后翻页续读 ${nextRef}` : '全书终 · 细拉'),
    flipHint: '拖拽书页边缘、轻点左右页侧或按方向键即可真实翻页',
    indexButton: '书卷目录',
    studyViewButton: '研经详解',
    listenButton: '语音朗读',
    stopListenButton: '停止朗读',
    ribbonSavedAria: '取下本章红丝带书签',
    ribbonSaveAria: '夹上本章红丝带书签',
    fontSizeLabel: '字体',
    chapterSelectAria: '切换章节',
    bookSelectAria: '选择书卷',
    endOfBibleNotice: '启示录 22 章 · 圣经正典终章',
    enterFullScreenLabel: '全屏',
    exitFullScreenLabel: '退出全屏',
    enterFullScreenAria: '进入全屏阅读',
    exitFullScreenAria: '退出全屏阅读',
    searchButton: '搜索',
    searchModalTitle: '离线圣经全文搜索',
    moreMenuButton: '功能与切换',
    moreMenuAria: '打开视图切换、研经工具与朗读声线菜单',
    viewsSectionLabel: '切换阅读模式',
    toolsSectionLabel: '离线研经工具',
    noteActionLabel: '笔记',
    editNoteActionLabel: '编辑笔记',
    resumedFromBookmark: (ref, page) =>
      page && page > 1 ? `接续书签位置：${ref} · 第 ${page} 页` : `接续书签位置：${ref}`,
    coverButton: '封面',
    openBookCoverButton: '翻开典藏圣经',
    coverEditionKicker: '全本 66 卷 · 1,189 章古典油画典藏版',
    coverOpenHint: '轻触圣经封面即可翻开至当前章节',
  },
  flashcards: {
    eyebrow: '互动式研经闪卡',
    headingNT: '新约圣经闪卡',
    headingOT: '旧约圣经闪卡',
    headingAll: '全本 66 卷典藏油画闪卡',
    headingBookmarked: '书签收藏闪卡',
    subtitle: '汇集全本 1,189 章古典油画、核心金句与灵修精华，随时翻卡默想或自我测验。',
    scopeNew: '新约圣经',
    scopeOld: '旧约圣经',
    scopeAll: '全本 66 卷',
    scopeBookmarked: '书签章节',
    sectionAllNT: '新约全 27 卷',
    sectionAllOT: '旧约全 39 卷',
    sectionGospels: '四福音书（马太至约翰）',
    sectionActs: '使徒行传',
    sectionPaul: '保罗书信',
    sectionGeneral: '普通书信与希伯来书',
    sectionRevelation: '启示录',
    studyMode: '研读模式',
    quizMode: '记忆测验',
    shuffleLabel: '随机洗牌',
    orderedLabel: '依序排列',
    resetMastery: '重置进度',
    flipCard: '翻面查看解析',
    showFront: '翻回正面',
    listenCard: '朗读闪卡',
    stopAudio: '停止朗读',
    markMastered: '已掌握',
    masteredLabel: '已掌握',
    reviewAgain: '稍后复习',
    openChapter: '打开完整章节',
    upNextHeading: '接下来待复习',
    progressLabel: '本组掌握进度',
    deckBooksHeading: '按书卷浏览闪卡',
    deckBooksSubtitle: '点选任意书卷，立即从第一章开始该书卷闪卡练习。',
    cardsUnit: '张闪卡',
    keyVerseLabel: '核心经文',
    takeawayLabel: '生活应用摘要',
    contextLabel: '历史与神学背景',
    prayerLabel: '默想祷告',
    quizPromptTitle: '猜猜这是哪一卷与哪一章？',
    quizPromptHint: '先观察古典油画与下方经文线索，再翻卡核对书卷章数。',
    bilingualToggle: '中英对照',
    cardOfTotal: (current, total) => `第 ${current} / ${total} 张`,
    masteredFraction: (mastered, total) => `已掌握 ${mastered} / ${total}`,
    bookChaptersSummary: (chapters, mastered) =>
      mastered > 0 ? `共 ${chapters} 章 · 已掌握 ${mastered}` : `共 ${chapters} 章`,
    keyboardHint: '空格键翻卡 · 左右方向键切换 · A 键朗读',
    emptyDeckTitle: '此分类暂无闪卡',
    emptyDeckHint: '您可先在阅读时收藏书签经节，或切回新约圣经默认闪卡组。',
    resetFiltersButton: '回到新约闪卡组',
    loadingCardText: '正在载入本章灵修精华…',
    shortsFilterTitle: '书卷筛选与设置',
    shortsDeckButton: '书卷',
    shortsAudioButton: '朗读',
    shortsSaveButton: '收藏',
    shortsSavedButton: '已藏',
    shortsOpenDetailButton: '详情',
    shortsPrevAria: '上一张闪卡',
    shortsNextAria: '下一张闪卡',
    shortsCloseFilterAria: '关闭筛选弹窗',
    shortsCaptionsButton: '经文',
    shortsStopButton: '停止',
    shortsResumeButton: '继续',
    shortsIndexButton: '目录',
    shortsIndexAria: '打开 66 卷圣经目录以选择闪卡',
    shortsIndexBanner: '点选书卷与章节，立即跳转对应闪卡',
    shortsChapterPickerLabel: '选择章节闪卡',
  },
};

export function getUiStrings(lang: SupportedLang): UiStrings {
  if (lang === 'zh') return ZH_TW_STRINGS;
  if (lang === 'zh-CN') return ZH_CN_STRINGS;
  return EN_STRINGS;
}
