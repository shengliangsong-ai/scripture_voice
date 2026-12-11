import {
  BookDown,
  Bookmark,
  BookMarked,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Film,
  HardDriveDownload,
  Headphones,
  Highlighter,
  Image,
  Languages,
  Link2,
  Music,
  Play,
  Share2,
  StickyNote,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getAdjacentChapter, getChapterArtwork, getChapterVideo, getLanguageOption } from '../data/bibleBooks';
import { getUiStrings } from '../data/uiStrings';
import { loadCompleteBookForExport, LoadedChapterBundle } from '../services/offlineDataService';
import {
  DevotionalLength,
  HighlightColor,
  ReaderFontSize,
  VerseHighlight,
  VerseNote,
} from '../types/scripture';
import { buildChapterShareUrl } from '../utils/deepLink';
import {
  deactivateIosSpeakerSession,
  pickNaturalOsVoice,
  prepareSpeechSynthesisForGesture,
} from '../utils/speechVoices';
import { useArtworkCaptions } from '../utils/artworkCaptions';
import {
  buildPlainTextPassage,
  copyRichPassageToClipboard,
  exportCompleteBookToPdf,
  exportStudySheetToPdf,
} from '../utils/exportUtils';

interface PassageReaderProps {
  bundle: LoadedChapterBundle;
  secondaryBundle?: LoadedChapterBundle | null;
  chineseScript?: 'zh-CN' | 'zh';
  isBilingual: boolean;
  onToggleBilingual: () => void;
  isLoading: boolean;
  devotionalLength: DevotionalLength;
  voice: string;
  highlightVerse?: number;
  activeSpokenVerse?: number;
  isPodcastPlaying?: boolean;
  selectedVoiceURI?: string;
  playbackRate?: number;
  fontSize: ReaderFontSize;
  onFontSizeChange: (size: ReaderFontSize) => void;
  bookmarkedVerses: Set<number>;
  onToggleBookmarkVerse: (verse: { verse: number; text: string }) => void;
  verseHighlights: Record<number, VerseHighlight>;
  onSetVerseHighlight: (verse: { verse: number; text: string }, color: HighlightColor | null) => void;
  verseNotes: Record<number, VerseNote>;
  onSaveVerseNote: (verse: { verse: number; text: string }, note: string) => void;
  onDeleteVerseNote: (verseNumber: number) => void;
  onCacheBookOffline: () => Promise<void>;
  isCachingBook: boolean;
  onNavigateChapter: (bookSlug: string, chapter: number) => void;
  onPlayPodcast: (startVerse?: number) => void;
  onPlayLyrics: () => void;
}

const SCRIPTURE_SIZE_CLASSES: Record<ReaderFontSize, string> = {
  sm: 'text-[15px] leading-[1.75]',
  md: 'text-[17px] leading-[1.8]',
  lg: 'text-[19.5px] leading-[1.85]',
};

const DEVOTIONAL_SIZE_CLASSES: Record<ReaderFontSize, string> = {
  sm: 'text-[14.5px] leading-[1.75]',
  md: 'text-[15.5px] leading-[1.8]',
  lg: 'text-[17.5px] leading-[1.85]',
};

export function PassageReader({
  bundle,
  secondaryBundle,
  chineseScript = 'zh-CN',
  isBilingual,
  onToggleBilingual,
  isLoading,
  devotionalLength,
  voice,
  highlightVerse,
  activeSpokenVerse,
  isPodcastPlaying = false,
  selectedVoiceURI = '',
  playbackRate = 1,
  fontSize,
  onFontSizeChange,
  bookmarkedVerses,
  onToggleBookmarkVerse,
  verseHighlights,
  onSetVerseHighlight,
  verseNotes,
  onSaveVerseNote,
  onDeleteVerseNote,
  onCacheBookOffline,
  isCachingBook,
  onNavigateChapter,
  onPlayPodcast,
  onPlayLyrics,
}: PassageReaderProps) {
  const { scripture, devotional, lyrics, artwork } = bundle;
  const ui = getUiStrings(scripture.lang);
  const artworkCaptions = useArtworkCaptions(scripture.lang);
  const artworkKey = `${scripture.bookSlug}_${scripture.chapter}`;
  const videoAsset = getChapterVideo(scripture.bookSlug, scripture.chapter);

  const [showLyrics, setShowLyrics] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedLyrics, setCopiedLyrics] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingBookPdf, setIsExportingBookPdf] = useState(false);
  const [bookPdfProgress, setBookPdfProgress] = useState<{ done: number; total: number } | null>(null);
  const [imageError, setImageError] = useState(false);
  const [mediaMode, setMediaMode] = useState<'painting' | 'video'>(() =>
    videoAsset ? 'video' : 'painting'
  );
  const [videoTime, setVideoTime] = useState(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [syncVoiceWithVideo, setSyncVoiceWithVideo] = useState(true);
  const [videoNarratedVerseIndex, setVideoNarratedVerseIndex] = useState<number | null>(null);
  const [editingNoteVerse, setEditingNoteVerse] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [highlightPickerVerse, setHighlightPickerVerse] = useState<number | null>(null);
  const [copiedVerseNum, setCopiedVerseNum] = useState<number | null>(null);
  const [jumpedVerse, setJumpedVerse] = useState<number | undefined>(undefined);
  const [readProgress, setReadProgress] = useState<number>(0);

  const printableRef = useRef<HTMLDivElement | null>(null);
  const shareMenuRef = useRef<HTMLDivElement | null>(null);
  const lyricsPanelRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const verseRefs = useRef<Record<number, HTMLParagraphElement | null>>({});
  const jumpHighlightTimerRef = useRef<number | null>(null);
  const speechSessionRef = useRef<number>(0);
  const videoSpeechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const videoSpeechWatchdogRef = useRef<number | null>(null);
  const programmaticSeekAtRef = useRef<number>(0);
  const wasPodcastPlayingRef = useRef<boolean>(false);
  const reference = `${scripture.bookName} ${scripture.chapter}`;
  const shareUrl = useMemo(
    () =>
      buildChapterShareUrl({
        bookSlug: scripture.bookSlug,
        chapter: scripture.chapter,
        verse: highlightVerse,
        lang: scripture.lang,
      }),
    [scripture.bookSlug, scripture.chapter, highlightVerse, scripture.lang]
  );
  const localizedCaption =
    artworkCaptions[artworkKey] ?? `${ui.offlinePlateLabel} · ${reference}`;
  const activeDevotional =
    devotional.variants[String(devotionalLength)] ??
    devotional.variants['5'] ??
    Object.values(devotional.variants)[0];

  const matchingSecondaryScripture =
    isBilingual &&
    secondaryBundle &&
    secondaryBundle.scripture.bookSlug === scripture.bookSlug &&
    secondaryBundle.scripture.chapter === scripture.chapter
      ? secondaryBundle.scripture
      : undefined;

  const secondaryVerseMap = useMemo(() => {
    const map = new Map<number, string>();
    if (!matchingSecondaryScripture) return map;
    for (const v of matchingSecondaryScripture.verses) {
      map.set(v.verse, v.text);
    }
    return map;
  }, [matchingSecondaryScripture]);

  const videoCues = useMemo(() => {
    if (!videoAsset || scripture.verses.length === 0) return [];
    const n = scripture.verses.length;
    return scripture.verses.map((_, idx) => ({
      start: (idx / n) * videoAsset.durationSeconds,
      end: ((idx + 1) / n) * videoAsset.durationSeconds,
    }));
  }, [videoAsset, scripture.verses]);

  const seekVideoProgrammatically = useCallback((timeSec: number) => {
    const vid = videoRef.current;
    if (!vid) return;
    programmaticSeekAtRef.current = Date.now();
    vid.currentTime = Math.max(0, timeSec);
  }, []);

  const cancelStandaloneVideoSpeech = useCallback(() => {
    speechSessionRef.current += 1;
    if (videoSpeechWatchdogRef.current !== null) {
      window.clearInterval(videoSpeechWatchdogRef.current);
      videoSpeechWatchdogRef.current = null;
    }
    videoSpeechUtteranceRef.current = null;
    setVideoNarratedVerseIndex(null);
    if (!isPodcastPlaying) {
      deactivateIosSpeakerSession();
    }
    if (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      !isPodcastPlaying &&
      (window.speechSynthesis.speaking || window.speechSynthesis.pending)
    ) {
      window.speechSynthesis.cancel();
    }
  }, [isPodcastPlaying]);

  const speakVideoVerseAt = useCallback(
    (startIdx: number, cancelExisting = true, allowExplicitVoice = true) => {
      if (videoSpeechWatchdogRef.current !== null) {
        window.clearInterval(videoSpeechWatchdogRef.current);
        videoSpeechWatchdogRef.current = null;
      }
      if (
        typeof window === 'undefined' ||
        !('speechSynthesis' in window) ||
        typeof SpeechSynthesisUtterance === 'undefined' ||
        scripture.verses.length === 0
      ) {
        return;
      }

      if (startIdx >= scripture.verses.length) {
        speechSessionRef.current += 1;
        videoSpeechUtteranceRef.current = null;
        deactivateIosSpeakerSession();
        setVideoNarratedVerseIndex(null);
        setIsVideoPlaying(false);
        const vid = videoRef.current;
        if (vid) {
          vid.pause();
          seekVideoProgrammatically(0);
          setVideoTime(0);
        }
        return;
      }

      const safeIdx = Math.max(0, startIdx);
      const verseObj = scripture.verses[safeIdx];
      const cue = videoCues[safeIdx];
      const session = ++speechSessionRef.current;

      prepareSpeechSynthesisForGesture(cancelExisting);
      setVideoNarratedVerseIndex(safeIdx);

      const vid = videoRef.current;
      if (vid && cue) {
        vid.volume = 0.16;
        vid.playbackRate = 0.72;
        if (vid.currentTime < cue.start - 0.15 || vid.currentTime >= cue.end - 0.15) {
          seekVideoProgrammatically(cue.start);
        }
      }

      const bcp47 = getLanguageOption(scripture.lang).bcp47;
      const utterance = new SpeechSynthesisUtterance(verseObj.text);
      videoSpeechUtteranceRef.current = utterance;
      utterance.lang = bcp47;
      const voices = window.speechSynthesis.getVoices();
      const matchedVoice = allowExplicitVoice
        ? pickNaturalOsVoice(voices, bcp47, selectedVoiceURI)
        : null;
      if (matchedVoice) {
        utterance.voice = matchedVoice;
        utterance.lang = matchedVoice.lang || bcp47;
      }
      utterance.rate = Math.min(2, Math.max(0.5, playbackRate));
      utterance.pitch = 1;
      utterance.volume = 1;

      let finished = false;
      let started = false;
      let sawActivity = false;
      const queuedAt = Date.now();

      const advanceVerse = () => {
        if (finished || speechSessionRef.current !== session) return;
        finished = true;
        if (videoSpeechWatchdogRef.current !== null) {
          window.clearInterval(videoSpeechWatchdogRef.current);
          videoSpeechWatchdogRef.current = null;
        }
        speakVideoVerseAt(safeIdx + 1, false, allowExplicitVoice);
      };

      utterance.onstart = () => {
        if (speechSessionRef.current === session) {
          started = true;
          sawActivity = true;
        }
      };

      utterance.onend = () => {
        advanceVerse();
      };

      utterance.onerror = (ev) => {
        if (finished || speechSessionRef.current !== session) return;
        if (ev.error === 'interrupted' || ev.error === 'canceled') return;
        if (allowExplicitVoice && matchedVoice) {
          finished = true;
          if (videoSpeechWatchdogRef.current !== null) {
            window.clearInterval(videoSpeechWatchdogRef.current);
            videoSpeechWatchdogRef.current = null;
          }
          speakVideoVerseAt(safeIdx, true, false);
          return;
        }
        finished = true;
        if (videoSpeechWatchdogRef.current !== null) {
          window.clearInterval(videoSpeechWatchdogRef.current);
          videoSpeechWatchdogRef.current = null;
        }
        videoSpeechUtteranceRef.current = null;
        setVideoNarratedVerseIndex(null);
      };

      window.speechSynthesis.speak(utterance);
      if (window.speechSynthesis.paused && window.speechSynthesis.speaking) {
        window.speechSynthesis.resume();
      }

      videoSpeechWatchdogRef.current = window.setInterval(() => {
        if (finished || speechSessionRef.current !== session) {
          if (videoSpeechWatchdogRef.current !== null) {
            window.clearInterval(videoSpeechWatchdogRef.current);
            videoSpeechWatchdogRef.current = null;
          }
          return;
        }
        const elapsed = Date.now() - queuedAt;
        const synthBusy = window.speechSynthesis.speaking || window.speechSynthesis.pending;
        if (synthBusy) sawActivity = true;
        if (!started && !synthBusy && elapsed > 900) {
          if (allowExplicitVoice && matchedVoice) {
            finished = true;
            if (videoSpeechWatchdogRef.current !== null) {
              window.clearInterval(videoSpeechWatchdogRef.current);
              videoSpeechWatchdogRef.current = null;
            }
            speakVideoVerseAt(safeIdx, true, false);
          } else {
            finished = true;
            if (videoSpeechWatchdogRef.current !== null) {
              window.clearInterval(videoSpeechWatchdogRef.current);
              videoSpeechWatchdogRef.current = null;
            }
            videoSpeechUtteranceRef.current = null;
            setVideoNarratedVerseIndex(null);
          }
          return;
        }
        if ((started || sawActivity) && !synthBusy && !window.speechSynthesis.paused && elapsed > 650) {
          advanceVerse();
        }
      }, 450);
    },
    [
      scripture.verses,
      scripture.lang,
      videoCues,
      selectedVoiceURI,
      playbackRate,
      seekVideoProgrammatically,
    ]
  );

  const activeVideoVerse = useMemo(() => {
    if (!videoAsset || scripture.verses.length === 0) return null;

    // 1. Podcast audio active: subtitle strictly follows the verse currently spoken
    if (isPodcastPlaying && typeof activeSpokenVerse === 'number') {
      return scripture.verses.find((v) => v.verse === activeSpokenVerse) ?? null;
    }

    // 2. Standalone video voice sync active: subtitle follows the verse currently spoken
    if (videoNarratedVerseIndex !== null) {
      return scripture.verses[videoNarratedVerseIndex] ?? null;
    }

    // 3. Mute/ambient fallback: follow video timeline cues
    if (!isVideoPlaying) return null;
    let idx = 0;
    for (let i = videoCues.length - 1; i >= 0; i--) {
      if (videoTime >= videoCues[i].start) {
        idx = i;
        break;
      }
    }
    return scripture.verses[Math.min(idx, scripture.verses.length - 1)] ?? null;
  }, [
    videoAsset,
    scripture.verses,
    isPodcastPlaying,
    activeSpokenVerse,
    videoNarratedVerseIndex,
    isVideoPlaying,
    videoCues,
    videoTime,
  ]);

  const prevChapter = getAdjacentChapter(scripture.bookSlug, scripture.chapter, 'prev');
  const nextChapter = getAdjacentChapter(scripture.bookSlug, scripture.chapter, 'next');

  useEffect(() => {
    setImageError(false);
    setMediaMode(videoAsset ? 'video' : 'painting');
    setVideoTime(0);
    setIsVideoPlaying(false);
    setEditingNoteVerse(null);
    setNoteDraft('');
    setHighlightPickerVerse(null);
    setCopiedVerseNum(null);
    setJumpedVerse(undefined);
    setReadProgress(0);
    cancelStandaloneVideoSpeech();
  }, [artwork?.url, videoAsset, scripture.bookSlug, scripture.chapter, cancelStandaloneVideoSpeech]);

  useEffect(() => {
    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const el = printableRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight + 64);
      const raw = (64 - rect.top) / scrollable;
      const clamped = Math.min(1, Math.max(0, raw));
      setReadProgress((prev) => (Math.abs(prev - clamped) < 0.005 ? prev : clamped));
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [scripture.bookSlug, scripture.chapter, fontSize, isBilingual, showLyrics]);

  useEffect(() => {
    return () => {
      if (jumpHighlightTimerRef.current) {
        window.clearTimeout(jumpHighlightTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      speechSessionRef.current += 1;
      if (
        typeof window !== 'undefined' &&
        'speechSynthesis' in window &&
        !isPodcastPlaying
      ) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isPodcastPlaying]);

  // Synchronize video playback & scene position when Podcast AudioPlayer is active
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !videoAsset || mediaMode !== 'video') {
      wasPodcastPlayingRef.current = isPodcastPlaying;
      return;
    }

    if (isPodcastPlaying) {
      wasPodcastPlayingRef.current = true;
      speechSessionRef.current += 1;
      setVideoNarratedVerseIndex(null);
      vid.volume = 0.15;

      if (typeof activeSpokenVerse === 'number') {
        const idx = scripture.verses.findIndex((v) => v.verse === activeSpokenVerse);
        const cue = idx >= 0 ? videoCues[idx] : undefined;
        if (cue) {
          vid.playbackRate = 0.72;
          if (vid.currentTime < cue.start - 0.25 || vid.currentTime >= cue.end - 0.15) {
            seekVideoProgrammatically(cue.start);
          }
        }
      } else {
        vid.playbackRate = 0.85;
      }

      if (vid.paused) {
        void vid.play().catch(() => {});
      }
      return;
    }

    if (wasPodcastPlayingRef.current) {
      wasPodcastPlayingRef.current = false;
      if (!vid.paused) {
        vid.pause();
      }
    }
  }, [
    isPodcastPlaying,
    activeSpokenVerse,
    videoAsset,
    mediaMode,
    scripture.verses,
    videoCues,
    seekVideoProgrammatically,
  ]);

  useEffect(() => {
    if (!activeSpokenVerse) return;
    if (videoAsset && mediaMode === 'video' && isVideoPlaying) return;
    const el = verseRefs.current[activeSpokenVerse];
    if (!el) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'center',
    });
  }, [activeSpokenVerse, videoAsset, mediaMode, isVideoPlaying]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (shareMenuRef.current && !shareMenuRef.current.contains(target)) {
        setShareMenuOpen(false);
      }
      if (target && !target.closest('[data-highlight-picker]')) {
        setHighlightPickerVerse(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const notify = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const handleCopySingleVerse = async (v: { verse: number; text: string }) => {
    const verseUrl = buildChapterShareUrl({
      bookSlug: scripture.bookSlug,
      chapter: scripture.chapter,
      verse: v.verse,
      lang: scripture.lang,
    });
    const formatted = `“${v.text}” — ${reference}:${v.verse} (${scripture.translation})\n${verseUrl}`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedVerseNum(v.verse);
      notify(ui.copiedVerseNotice);
      window.setTimeout(() => {
        setCopiedVerseNum((prev) => (prev === v.verse ? null : prev));
      }, 2000);
    } catch {
      notify(ui.clipboardUnavailableNotice);
    }
  };

  const handleCopyRich = async () => {
    setShareMenuOpen(false);
    const ok = await copyRichPassageToClipboard(
      scripture,
      activeDevotional,
      artwork?.url,
      matchingSecondaryScripture
    );
    notify(ok ? ui.copiedRichNotice : ui.clipboardUnavailableNotice);
  };

  const handleCopyPlain = async () => {
    setShareMenuOpen(false);
    try {
      const plain = buildPlainTextPassage(
        scripture,
        activeDevotional,
        lyrics,
        matchingSecondaryScripture
      );
      await navigator.clipboard.writeText(plain);
      notify(ui.copiedPlainNotice);
    } catch {
      notify(ui.clipboardUnavailableNotice);
    }
  };

  const handleCopyLink = async () => {
    setShareMenuOpen(false);
    try {
      await navigator.clipboard.writeText(shareUrl);
      notify(ui.copiedLinkNotice(shareUrl));
    } catch {
      notify(ui.clipboardUnavailableNotice);
    }
  };

  const handleNativeShare = async () => {
    setShareMenuOpen(false);
    const plain = buildPlainTextPassage(
      scripture,
      activeDevotional,
      undefined,
      matchingSecondaryScripture
    );
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${reference} — ${ui.appName}`,
          text: plain.slice(0, 800),
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or share unsupported
      }
    }
    await handleCopyPlain();
  };

  const handleExportPdf = async () => {
    setShareMenuOpen(false);
    setIsExportingPdf(true);
    try {
      await exportStudySheetToPdf({
        scripture,
        devotional: activeDevotional,
        artworkUrl: artwork?.url,
        artworkCaption: localizedCaption,
        lyrics: showLyrics ? lyrics : undefined,
        secondaryScripture: matchingSecondaryScripture,
        filename: `${scripture.bookSlug}_${scripture.chapter}_scripture_voice.pdf`,
      });
      notify(ui.pdfExportedNotice);
    } catch (err) {
      console.error('[Scripture Voice] PDF export failed:', err);
      notify(ui.pdfFailedNotice);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportBookPdf = async () => {
    if (isExportingBookPdf) return;
    setShareMenuOpen(false);
    setIsExportingBookPdf(true);
    setBookPdfProgress({ done: 0, total: 0 });
    try {
      const primaryChapters = await loadCompleteBookForExport(scripture.bookSlug, scripture.lang);
      const companionLang =
        secondaryBundle?.scripture.lang ?? (scripture.lang === 'en' ? chineseScript : 'en');
      const secondaryChapters = isBilingual
        ? await loadCompleteBookForExport(scripture.bookSlug, companionLang).catch(() => undefined)
        : undefined;
      const coverArtwork = getChapterArtwork(scripture.bookSlug, 1)?.url ?? artwork?.url;

      await exportCompleteBookToPdf({
        bookName: scripture.bookName,
        secondaryBookName:
          secondaryChapters?.[0]?.bookName ?? matchingSecondaryScripture?.bookName,
        translation: scripture.translation,
        secondaryTranslation:
          secondaryChapters?.[0]?.translation ?? matchingSecondaryScripture?.translation,
        lang: scripture.lang,
        chapters: primaryChapters,
        secondaryChapters,
        coverArtworkUrl: coverArtwork,
        filename: `${scripture.bookSlug}_complete_scripture_voice.pdf`,
        onProgress: (done, total) => setBookPdfProgress({ done, total }),
      });
      notify(ui.bookPdfExportedNotice(scripture.bookName));
    } catch (err) {
      console.error('[Scripture Voice] Complete book PDF export failed:', err);
      notify(ui.pdfFailedNotice);
    } finally {
      setIsExportingBookPdf(false);
      setBookPdfProgress(null);
    }
  };

  const handleCopyLyrics = async () => {
    const text = [
      lyrics.title,
      '',
      ...lyrics.verse1,
      '',
      `[${ui.chorusLabel}]`,
      ...lyrics.chorus,
      '',
      ...lyrics.verse2,
      '',
      `[${ui.bridgeLabel}]`,
      ...lyrics.bridge,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLyrics(true);
      window.setTimeout(() => setCopiedLyrics(false), 2000);
    } catch {
      notify(ui.clipboardUnavailableNotice);
    }
  };

  const handleToggleLyrics = () => {
    const next = !showLyrics;
    setShowLyrics(next);
    if (next) {
      window.setTimeout(() => {
        lyricsPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
  };

  const handleJumpToVerse = (verseNum: number) => {
    if (!Number.isFinite(verseNum) || verseNum <= 0) return;
    setJumpedVerse(verseNum);
    if (jumpHighlightTimerRef.current) {
      window.clearTimeout(jumpHighlightTimerRef.current);
    }
    jumpHighlightTimerRef.current = window.setTimeout(() => {
      setJumpedVerse((prev) => (prev === verseNum ? undefined : prev));
    }, 2600);

    const el = verseRefs.current[verseNum];
    if (el) {
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'center',
      });
    }
  };

  return (
    <>
      <div
        role="progressbar"
        aria-label={ui.readingProgressAria}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(readProgress * 100)}
        className="no-print fixed top-0 left-0 right-0 h-[2px] z-50 pointer-events-none"
      >
        <div
          className="h-full w-full origin-left bg-bible-700 dark:bg-amber-300/80 transition-transform duration-100 ease-out"
          style={{ transform: `scaleX(${readProgress})` }}
        />
      </div>

      <article
        ref={printableRef}
        className="print-only-prose bg-white dark:bg-[#1c1917] border border-bible-200 dark:border-[#362e29] rounded-xl shadow-xs overflow-hidden"
      >
      {/* Editorial Card Header */}
      <header className="px-6 py-5 sm:px-10 sm:py-7 border-b border-bible-200 dark:border-[#362e29] bg-[#FAFAF9]/60 dark:bg-[#161412]/70">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <button
                type="button"
                disabled={!prevChapter}
                onClick={() => prevChapter && onNavigateChapter(prevChapter.bookSlug, prevChapter.chapter)}
                aria-label={ui.prevChapterAria}
                className="no-print inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-bible-700 dark:text-[#c7b5a8] bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-md hover:bg-bible-100 dark:hover:bg-[#2f2824] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{ui.prevButton}</span>
              </button>

              <button
                type="button"
                disabled={!nextChapter}
                onClick={() => nextChapter && onNavigateChapter(nextChapter.bookSlug, nextChapter.chapter)}
                aria-label={ui.nextChapterAria}
                className="no-print inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-bible-700 dark:text-[#c7b5a8] bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-md hover:bg-bible-100 dark:hover:bg-[#2f2824] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
              >
                <span>{ui.nextButton}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => void handleCopyLink()}
                title={shareUrl}
                aria-label={`${ui.copyLinkButton}: ${shareUrl}`}
                className="no-print inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium text-bible-700 dark:text-[#c7b5a8] bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-md hover:bg-bible-100 dark:hover:bg-[#2f2824] transition-colors whitespace-nowrap"
              >
                <Link2 className="w-3.5 h-3.5 text-bible-600 dark:text-[#b8a597]" />
                <span>{ui.copyLinkButton}</span>
              </button>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-bible-900 dark:text-[#f3ece6] text-balance">
              {reference}
            </h1>

            {/* Zero-pill metadata line */}
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-bible-500 dark:text-[#9c897c]">
              <span>
                {matchingSecondaryScripture
                  ? `${scripture.translation} · ${ui.bilingualHeaderLabel(matchingSecondaryScripture.translation)}`
                  : scripture.translation}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {scripture.verses.length} {ui.versesUnit}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {activeDevotional.estimatedMinutes} {ui.reflectionUnit}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {ui.voiceLabel}: {voice}
              </span>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onPlayPodcast()}
              className="inline-flex items-center gap-2 h-10 px-4 text-xs font-semibold text-white bg-bible-800 hover:bg-bible-900 dark:bg-[#7c5c4c] dark:hover:bg-[#8e6a59] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-bible-700"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{ui.playPodcastButton}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleLyrics}
              aria-expanded={showLyrics}
              className={`inline-flex items-center gap-2 h-10 px-3.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-bible-700 ${
                showLyrics
                  ? 'bg-bible-100 dark:bg-[#2d2723] border-bible-400 dark:border-[#63544b] text-bible-900 dark:text-[#f3ece6]'
                  : 'bg-white dark:bg-[#241f1c] border-bible-200 dark:border-[#362e29] text-bible-800 dark:text-[#e3d7cd] hover:bg-bible-50 dark:hover:bg-[#2f2824]'
              }`}
            >
              <Music className="w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8]" />
              <span>{showLyrics ? ui.hideLyricsButton : ui.viewLyricsButton}</span>
            </button>

            <button
              type="button"
              disabled={isExportingPdf}
              onClick={() => void handleExportPdf()}
              className="inline-flex items-center gap-2 h-10 px-3.5 text-xs font-medium bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] text-bible-800 dark:text-[#e3d7cd] hover:bg-bible-50 dark:hover:bg-[#2f2824] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-bible-700"
            >
              <Download className="w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8]" />
              <span>{isExportingPdf ? ui.exportingLabel : ui.downloadPdfButton}</span>
            </button>

            <div ref={shareMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setShareMenuOpen((v) => !v)}
                aria-expanded={shareMenuOpen}
                className="inline-flex items-center gap-2 h-10 px-3.5 text-xs font-medium bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] text-bible-800 dark:text-[#e3d7cd] hover:bg-bible-50 dark:hover:bg-[#2f2824] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-bible-700"
              >
                <Share2 className="w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8]" />
                <span>{ui.shareExportButton}</span>
              </button>

              {shareMenuOpen && (
                <div className="absolute left-0 sm:left-auto sm:right-0 mt-1.5 w-64 bg-white dark:bg-[#231e1b] border border-bible-200 dark:border-[#362e29] rounded-lg shadow-lg py-1 z-30">
                  <button
                    type="button"
                    onClick={() => void handleCopyLink()}
                    className="w-full flex items-start gap-2.5 px-3.5 py-2.5 text-left text-xs text-bible-900 dark:text-[#f3ece6] hover:bg-bible-50 dark:hover:bg-[#2f2824] transition-colors"
                  >
                    <Link2 className="w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8] mt-0.5 shrink-0" />
                    <span className="min-w-0">
                      <span className="block font-medium">{ui.copySessionLink}</span>
                      <span className="block text-[11px] font-mono text-bible-500 dark:text-[#9c897c] truncate">
                        {shareUrl.replace(/^https?:\/\/[^/]+/, '')}
                      </span>
                    </span>
                  </button>
                  <div className="my-1 border-t border-bible-100 dark:border-[#362e29]" />
                  <button
                    type="button"
                    onClick={() => void handleCopyRich()}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-xs text-bible-800 dark:text-[#e3d7cd] hover:bg-bible-50 dark:hover:bg-[#2f2824] transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5 text-bible-500 dark:text-[#9c897c]" />
                    <span>{ui.copyRichText}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyPlain()}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-xs text-bible-800 dark:text-[#e3d7cd] hover:bg-bible-50 dark:hover:bg-[#2f2824] transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5 text-bible-500 dark:text-[#9c897c]" />
                    <span>{ui.copyPlainText}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleNativeShare()}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-xs text-bible-800 dark:text-[#e3d7cd] hover:bg-bible-50 dark:hover:bg-[#2f2824] transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5 text-bible-500 dark:text-[#9c897c]" />
                    <span>{ui.shareViaDevice}</span>
                  </button>
                  <div className="my-1 border-t border-bible-100 dark:border-[#362e29]" />
                  <button
                    type="button"
                    onClick={() => void handleExportPdf()}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-bible-900 dark:text-[#f3ece6] hover:bg-bible-50 dark:hover:bg-[#2f2824] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8]" />
                    <span>{ui.exportPdf}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isExportingBookPdf}
                    onClick={() => void handleExportBookPdf()}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-bible-900 dark:text-[#f3ece6] hover:bg-bible-50 dark:hover:bg-[#2f2824] disabled:opacity-60 transition-colors"
                  >
                    <BookDown className="w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8] shrink-0" />
                    <span>
                      {isExportingBookPdf
                        ? ui.exportingBookProgress(bookPdfProgress?.done ?? 0, bookPdfProgress?.total ?? 0)
                        : ui.exportBookPdf(scripture.bookName)}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {toastMessage && (
          <p role="status" className="mt-3 text-xs font-medium text-bible-800 dark:text-[#dfd3c9]">
            {toastMessage}
          </p>
        )}
      </header>

      {/* Main Content Body */}
      <div className={`px-6 py-7 sm:px-10 sm:py-9 space-y-9 transition-opacity ${isLoading ? 'opacity-60' : 'opacity-100'}`}>
        {/* Classical Oil-Painting Illustration / Offline Animated Video Banner */}
        <figure className="space-y-2.5">
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg border border-bible-200 dark:border-[#362e29] bg-[#F5F5F4] dark:bg-[#141210]">
            {videoAsset && mediaMode === 'video' ? (
              <>
                <video
                  ref={videoRef}
                  src={videoAsset.url}
                  poster={artwork?.url}
                  controls
                  playsInline
                  preload="metadata"
                  onPlay={(e) => {
                    setIsVideoPlaying(true);
                    const vid = e.currentTarget;
                    if (isPodcastPlaying) {
                      vid.volume = 0.15;
                      return;
                    }
                    if (syncVoiceWithVideo) {
                      vid.volume = 0.16;
                      let idx = 0;
                      for (let i = videoCues.length - 1; i >= 0; i--) {
                        if (vid.currentTime >= videoCues[i].start) {
                          idx = i;
                          break;
                        }
                      }
                      speakVideoVerseAt(idx);
                    } else {
                      vid.volume = 0.85;
                      vid.playbackRate = 1;
                    }
                  }}
                  onPause={() => {
                    setIsVideoPlaying(false);
                    if (!isPodcastPlaying) {
                      cancelStandaloneVideoSpeech();
                    }
                  }}
                  onEnded={() => {
                    setIsVideoPlaying(false);
                    if (!isPodcastPlaying) {
                      cancelStandaloneVideoSpeech();
                    }
                  }}
                  onSeeked={(e) => {
                    if (Date.now() - programmaticSeekAtRef.current < 350) return;
                    const vid = e.currentTarget;
                    setVideoTime(vid.currentTime);
                    if (!isPodcastPlaying && syncVoiceWithVideo && !vid.paused) {
                      let idx = 0;
                      for (let i = videoCues.length - 1; i >= 0; i--) {
                        if (vid.currentTime >= videoCues[i].start) {
                          idx = i;
                          break;
                        }
                      }
                      speakVideoVerseAt(idx);
                    }
                  }}
                  onTimeUpdate={(e) => {
                    const vid = e.currentTarget;
                    const t = vid.currentTime;
                    setVideoTime(t);

                    // Hold/loop gently inside the active verse's visual window so video never races ahead of spoken voice
                    let lockedIdx: number | null = null;
                    if (isPodcastPlaying && typeof activeSpokenVerse === 'number') {
                      const idx = scripture.verses.findIndex((v) => v.verse === activeSpokenVerse);
                      if (idx >= 0) lockedIdx = idx;
                    } else if (videoNarratedVerseIndex !== null) {
                      lockedIdx = videoNarratedVerseIndex;
                    }

                    if (lockedIdx !== null) {
                      const cue = videoCues[lockedIdx];
                      if (cue) {
                        const clampEnd = Math.min(cue.end - 0.12, videoAsset.durationSeconds - 0.35);
                        if (t >= clampEnd) {
                          seekVideoProgrammatically(cue.start);
                        }
                      }
                    }
                  }}
                  className="w-full h-full object-cover bg-stone-950"
                >
                  {videoAsset.subtitles[scripture.lang] && (
                    <track
                      kind="subtitles"
                      src={videoAsset.subtitles[scripture.lang]}
                      srcLang={scripture.lang}
                      label={reference}
                    />
                  )}
                </video>
                {activeVideoVerse && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-12 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-5 pt-8 pb-3 text-center">
                    <p className="font-serif text-sm sm:text-base text-white drop-shadow-sm max-w-2xl mx-auto leading-relaxed">
                      <span className="text-amber-200 font-semibold mr-1.5 tabular-nums">
                        {activeVideoVerse.verse}
                      </span>
                      {activeVideoVerse.text}
                    </p>
                    {matchingSecondaryScripture && secondaryVerseMap.get(activeVideoVerse.verse) && (
                      <p className="mt-1 font-serif text-xs sm:text-sm text-stone-200/90 max-w-2xl mx-auto">
                        {secondaryVerseMap.get(activeVideoVerse.verse)}
                      </p>
                    )}
                  </div>
                )}
              </>
            ) : artwork && !imageError ? (
              <img
                src={artwork.url}
                alt={localizedCaption}
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className={`w-full h-full object-cover ken-burns-image ${
                  isPodcastPlaying ? 'ken-burns-active' : ''
                }`}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-bible-50 via-[#F5F5F4] to-bible-100 dark:from-[#1f1b18] dark:via-[#181513] dark:to-[#241f1c]">
                <BookMarked className="w-9 h-9 text-bible-400 dark:text-[#7c6b60] stroke-[1.25] mb-3" />
                <p className="font-display text-lg sm:text-xl text-bible-800 dark:text-[#e3d7cd] tracking-wide">
                  {reference}
                </p>
                <p className="mt-1 text-xs text-bible-500 dark:text-[#9c897c] max-w-md">
                  {ui.archivalPlateSubtitle(scripture.translation)}
                </p>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <figcaption className="text-xs font-serif italic text-bible-500 dark:text-[#9c897c]">
              {videoAsset && mediaMode === 'video'
                ? `${ui.figurePrefix} — ${ui.videoSceneCaption} · ${reference}`
                : artwork && !imageError
                  ? `${ui.figurePrefix} — ${localizedCaption}`
                  : `${ui.figurePrefix} — ${ui.offlinePlateLabel} · ${reference}`}
            </figcaption>
            {videoAsset && (
              <div className="no-print flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label={ui.videoSceneButton}
                  className="inline-flex items-center gap-1 p-0.5 bg-bible-50 dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-md"
                >
                  <button
                    type="button"
                    onClick={() => {
                      cancelStandaloneVideoSpeech();
                      setMediaMode('painting');
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      mediaMode === 'painting'
                        ? 'bg-white dark:bg-[#161412] text-bible-900 dark:text-[#f3ece6] shadow-xs'
                        : 'text-bible-700 dark:text-[#c7b5a8] hover:text-bible-900 dark:hover:text-[#f3ece6]'
                    }`}
                  >
                    <Image className="w-3.5 h-3.5" />
                    <span>{ui.paintingViewButton}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaMode('video')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      mediaMode === 'video'
                        ? 'bg-white dark:bg-[#161412] text-bible-900 dark:text-[#f3ece6] shadow-xs'
                        : 'text-bible-700 dark:text-[#c7b5a8] hover:text-bible-900 dark:hover:text-[#f3ece6]'
                    }`}
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span>{ui.videoSceneButton}</span>
                  </button>
                </div>
                {mediaMode === 'video' && (
                  <button
                    type="button"
                    aria-pressed={syncVoiceWithVideo}
                    aria-label={ui.videoNarrateAria}
                    onClick={() => {
                      const next = !syncVoiceWithVideo;
                      setSyncVoiceWithVideo(next);
                      const vid = videoRef.current;
                      if (!next) {
                        cancelStandaloneVideoSpeech();
                        if (vid && !isPodcastPlaying) {
                          vid.volume = 0.85;
                          vid.playbackRate = 1;
                        }
                      } else if (vid && !vid.paused && !isPodcastPlaying) {
                        let idx = 0;
                        for (let i = videoCues.length - 1; i >= 0; i--) {
                          if (vid.currentTime >= videoCues[i].start) {
                            idx = i;
                            break;
                          }
                        }
                        speakVideoVerseAt(idx);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 h-7 px-2.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap ${
                      syncVoiceWithVideo
                        ? 'bg-bible-800 border-bible-800 dark:bg-[#7c5c4c] dark:border-[#7c5c4c] text-white hover:bg-bible-900 dark:hover:bg-[#8e6a59]'
                        : 'bg-white dark:bg-[#241f1c] border-bible-200 dark:border-[#362e29] text-bible-700 dark:text-[#c7b5a8] hover:bg-bible-50 dark:hover:bg-[#2f2824]'
                    }`}
                  >
                    {syncVoiceWithVideo ? (
                      <Volume2 className="w-3.5 h-3.5" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {syncVoiceWithVideo ? ui.videoNarrateOnLabel : ui.videoNarrateOffLabel}
                    </span>
                  </button>
                )}
                <a
                  href={videoAsset.url}
                  download={`${scripture.bookSlug}_${scripture.chapter}_scripture_voice.mp4`}
                  className="inline-flex items-center gap-1.5 h-7 px-2.5 text-xs font-medium text-bible-800 dark:text-[#e3d7cd] bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] hover:bg-bible-50 dark:hover:bg-[#2f2824] rounded-md transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8]" />
                  <span>{ui.downloadVideoButton}</span>
                </a>
              </div>
            )}
          </div>
        </figure>

        {/* Reader Preferences Bar: Font Size + Bilingual + Verse Jump + Offline Book Cache */}
        <div className="no-print max-w-2xl mx-auto flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label={ui.fontSizeAria}
              className="inline-flex items-center gap-1 p-1 bg-bible-50 dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-lg"
            >
              {(['sm', 'md', 'lg'] as ReaderFontSize[]).map((sizeKey) => (
                <button
                  key={sizeKey}
                  type="button"
                  onClick={() => onFontSizeChange(sizeKey)}
                  aria-pressed={fontSize === sizeKey}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    fontSize === sizeKey
                      ? 'bg-white dark:bg-[#161412] text-bible-900 dark:text-[#f3ece6] shadow-xs'
                      : 'text-bible-700 dark:text-[#c7b5a8] hover:text-bible-900 dark:hover:text-[#f3ece6]'
                  }`}
                >
                  {ui.fontSizes[sizeKey]}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleBilingual}
              aria-pressed={isBilingual}
              title={ui.bilingualTooltipDynamic(chineseScript)}
              className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium border rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-bible-700 ${
                isBilingual
                  ? 'bg-bible-800 border-bible-800 dark:bg-[#7c5c4c] dark:border-[#7c5c4c] text-white hover:bg-bible-900 dark:hover:bg-[#8e6a59]'
                  : 'bg-white dark:bg-[#241f1c] border-bible-200 dark:border-[#362e29] text-bible-800 dark:text-[#e3d7cd] hover:bg-bible-50 dark:hover:bg-[#2f2824]'
              }`}
            >
              <Languages className={`w-3.5 h-3.5 ${isBilingual ? 'text-white' : 'text-bible-700 dark:text-[#c7b5a8]'}`} />
              <span>
                {ui.bilingualButton}
                {isBilingual
                  ? ` (${ui.englishSwitchLabel}+${
                      chineseScript === 'zh'
                        ? ui.scriptTraditionalShort
                        : ui.scriptSimplifiedShort
                    })`
                  : ''}
              </span>
            </button>

            {scripture.verses.length >= 12 && (
              <select
                aria-label={ui.jumpToVerseAria}
                value={jumpedVerse ?? ''}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (val > 0) handleJumpToVerse(val);
                }}
                className="h-8 pl-2.5 pr-6 text-xs font-medium text-bible-800 dark:text-[#e3d7cd] bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] hover:bg-bible-50 dark:hover:bg-[#2f2824] rounded-md transition-colors cursor-pointer tabular-nums"
              >
                <option value="">{ui.jumpToVerseLabel}</option>
                {scripture.verses.map((v) => (
                  <option key={v.verse} value={v.verse}>
                    {ui.verseOptionLabel(v.verse)}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isExportingBookPdf}
              onClick={() => void handleExportBookPdf()}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-bible-800 dark:text-[#e3d7cd] bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] hover:bg-bible-50 dark:hover:bg-[#2f2824] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-bible-700"
            >
              <BookDown className="w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8]" />
              <span>
                {isExportingBookPdf
                  ? ui.exportingBookProgress(bookPdfProgress?.done ?? 0, bookPdfProgress?.total ?? 0)
                  : ui.downloadBookPdfButton}
              </span>
            </button>

            <button
              type="button"
              disabled={isCachingBook}
              onClick={() => void onCacheBookOffline()}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-bible-800 dark:text-[#e3d7cd] bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] hover:bg-bible-50 dark:hover:bg-[#2f2824] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-bible-700"
            >
              <HardDriveDownload className="w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8]" />
              <span>{isCachingBook ? ui.cachingBookLabel : ui.cacheBookButton}</span>
            </button>
          </div>
        </div>

        {/* Styled Scripture Blockquote (subtle top/bottom hairline rules, decorative quotation marks) */}
        <section aria-label="Scripture passage" className="max-w-2xl mx-auto">
          <div className="relative py-8 border-y border-bible-200 dark:border-[#362e29]">
            <span
              aria-hidden="true"
              className="block font-display text-5xl leading-none text-bible-400 dark:text-[#63544b] select-none mb-2"
            >
              “
            </span>

            <blockquote className={`space-y-4 font-serif text-bible-900 dark:text-[#f2eae3] ${SCRIPTURE_SIZE_CLASSES[fontSize]}`}>
              {scripture.verses.map((v, idx) => {
                const isSearchHit = highlightVerse === v.verse || jumpedVerse === v.verse;
                const isSpoken = activeSpokenVerse === v.verse;
                const isBookmarked = bookmarkedVerses.has(v.verse);
                const savedHighlight = verseHighlights[v.verse];
                const savedNote = verseNotes[v.verse];
                const isEditingNote = editingNoteVerse === v.verse;
                const isPickerOpen = highlightPickerVerse === v.verse;
                const secondaryText = isBilingual ? secondaryVerseMap.get(v.verse) : undefined;
                const highlightBgClass = isSpoken
                  ? 'bg-bible-100 dark:bg-[#2f2722] ring-1 ring-bible-300 dark:ring-[#6e5a4f]'
                  : savedHighlight?.color === 'amber'
                  ? 'bg-amber-100/75 dark:bg-amber-900/35 ring-1 ring-amber-300/70 dark:ring-amber-600/45'
                  : savedHighlight?.color === 'sage'
                  ? 'bg-emerald-50/90 dark:bg-emerald-950/55 ring-1 ring-emerald-200/80 dark:ring-emerald-700/45'
                  : savedHighlight?.color === 'sky'
                  ? 'bg-sky-50/90 dark:bg-sky-950/55 ring-1 ring-sky-200/80 dark:ring-sky-700/45'
                  : isSearchHit
                  ? 'bg-bible-100 dark:bg-[#2a231f] ring-1 ring-bible-200 dark:ring-[#574940]'
                  : 'hover:bg-bible-50/70 dark:hover:bg-[#241f1c]/75';
                const hasAnySavedAction = Boolean(isBookmarked || savedNote || savedHighlight);
                return (
                  <div
                    key={v.verse}
                    className="space-y-2"
                  >
                    <p
                      ref={(el) => {
                        verseRefs.current[v.verse] = el;
                      }}
                      className={`group relative rounded px-2.5 py-1.5 pr-36 sm:pr-40 transition-colors ${highlightBgClass} ${
                        idx === 0
                          ? 'first-letter:text-4xl first-letter:font-display first-letter:font-bold first-letter:float-left first-letter:mr-2.5 first-letter:mt-1 first-letter:text-bible-800 dark:first-letter:text-[#e8d5c4]'
                          : ''
                      }`}
                    >
                      <sup className="mr-1.5 font-sans text-[11px] font-semibold text-bible-500 dark:text-[#9c897c] tabular-nums select-none">
                        {v.verse}
                      </sup>
                      <span>{v.text}</span>
                      {secondaryText && (
                        <span className="block mt-1.5 pl-3 border-l-2 border-bible-200 dark:border-[#443932] font-sans text-sm text-bible-700 dark:text-[#c7b5a8] leading-relaxed">
                          {secondaryText}
                        </span>
                      )}
                      <span
                        className={`no-print absolute right-1.5 top-1 inline-flex items-center gap-0.5 transition-opacity ${
                          hasAnySavedAction || isPickerOpen
                            ? 'opacity-100'
                            : 'opacity-70 sm:opacity-65 group-hover:opacity-100 focus-within:opacity-100'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onPlayPodcast(v.verse)}
                          aria-label={ui.playFromVerseAria(v.verse)}
                          title={ui.playFromVerseAria(v.verse)}
                          className="inline-flex items-center justify-center w-7 h-7 rounded text-bible-500 dark:text-[#9c897c] hover:text-bible-900 dark:hover:text-[#f3ece6] hover:bg-bible-100 dark:hover:bg-[#2f2824] transition-colors focus-visible:outline-2 focus-visible:outline-bible-700"
                        >
                          <Play className="w-3 h-3 fill-current" />
                        </button>

                        <span className="relative inline-flex" data-highlight-picker>
                          <button
                            type="button"
                            onClick={() =>
                              setHighlightPickerVerse((prev) => (prev === v.verse ? null : v.verse))
                            }
                            aria-label={ui.highlightVerseAria(v.verse)}
                            aria-expanded={isPickerOpen}
                            title={ui.highlightVerseAria(v.verse)}
                            className={`inline-flex items-center justify-center w-7 h-7 rounded transition-colors focus-visible:outline-2 focus-visible:outline-bible-700 ${
                              savedHighlight
                                ? 'text-bible-900 dark:text-[#f3ece6] bg-white/80 dark:bg-[#2c2520] hover:bg-bible-100 dark:hover:bg-[#38302a]'
                                : 'text-bible-500 dark:text-[#9c897c] hover:text-bible-900 dark:hover:text-[#f3ece6] hover:bg-bible-100 dark:hover:bg-[#2f2824]'
                            }`}
                          >
                            <Highlighter className="w-3.5 h-3.5" />
                          </button>

                          {isPickerOpen && (
                            <span
                              role="group"
                              aria-label={ui.highlightVerseAria(v.verse)}
                              className="absolute right-0 top-8 z-20 flex items-center gap-1.5 px-2 py-1.5 bg-white dark:bg-[#231e1b] border border-bible-200 dark:border-[#3d342e] rounded-lg shadow-md"
                            >
                              {(['amber', 'sage', 'sky'] as const).map((color) => {
                                const swatchClass =
                                  color === 'amber'
                                    ? 'bg-amber-200 border-amber-400'
                                    : color === 'sage'
                                    ? 'bg-emerald-200 border-emerald-400'
                                    : 'bg-sky-200 border-sky-400';
                                const isActiveColor = savedHighlight?.color === color;
                                return (
                                  <button
                                    key={color}
                                    type="button"
                                    onClick={() => {
                                      onSetVerseHighlight(v, isActiveColor ? null : color);
                                      setHighlightPickerVerse(null);
                                    }}
                                    aria-label={ui.highlightColors[color]}
                                    title={ui.highlightColors[color]}
                                    className={`w-5 h-5 rounded-full border transition-transform hover:scale-110 ${swatchClass} ${
                                      isActiveColor ? 'ring-2 ring-bible-800 ring-offset-1' : ''
                                    }`}
                                  />
                                );
                              })}
                              {savedHighlight && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSetVerseHighlight(v, null);
                                    setHighlightPickerVerse(null);
                                  }}
                                  className="pl-1 text-[11px] font-sans font-medium text-bible-600 dark:text-[#b8a597] hover:text-bible-900 dark:hover:text-[#f3ece6] whitespace-nowrap"
                                >
                                  {ui.clearHighlightLabel}
                                </button>
                              )}
                            </span>
                          )}
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            if (isEditingNote) {
                              setEditingNoteVerse(null);
                            } else {
                              setEditingNoteVerse(v.verse);
                              setNoteDraft(savedNote?.note ?? '');
                            }
                          }}
                          aria-label={ui.noteVerseAria(v.verse, Boolean(savedNote))}
                          aria-expanded={isEditingNote}
                          title={ui.noteVerseAria(v.verse, Boolean(savedNote))}
                          className={`inline-flex items-center justify-center w-7 h-7 rounded transition-colors focus-visible:outline-2 focus-visible:outline-bible-700 ${
                            savedNote
                              ? 'text-bible-900 dark:text-[#f3ece6] hover:bg-bible-100 dark:hover:bg-[#2f2824]'
                              : 'text-bible-500 dark:text-[#9c897c] hover:text-bible-900 dark:hover:text-[#f3ece6] hover:bg-bible-100 dark:hover:bg-[#2f2824]'
                          }`}
                        >
                          <StickyNote className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleBookmarkVerse(v)}
                          aria-label={ui.bookmarkVerseAria(v.verse, isBookmarked)}
                          aria-pressed={isBookmarked}
                          title={ui.bookmarkVerseAria(v.verse, isBookmarked)}
                          className={`inline-flex items-center justify-center w-7 h-7 rounded transition-colors focus-visible:outline-2 focus-visible:outline-bible-700 ${
                            isBookmarked
                              ? 'text-bible-900 dark:text-[#f3ece6] hover:bg-bible-100 dark:hover:bg-[#2f2824]'
                              : 'text-bible-500 dark:text-[#9c897c] hover:text-bible-900 dark:hover:text-[#f3ece6] hover:bg-bible-100 dark:hover:bg-[#2f2824]'
                          }`}
                        >
                          <Bookmark
                            className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleCopySingleVerse(v)}
                          aria-label={ui.copyVerseAria(v.verse)}
                          title={ui.copyVerseAria(v.verse)}
                          className="inline-flex items-center justify-center w-7 h-7 rounded text-bible-500 dark:text-[#9c897c] hover:text-bible-900 dark:hover:text-[#f3ece6] hover:bg-bible-100 dark:hover:bg-[#2f2824] transition-colors focus-visible:outline-2 focus-visible:outline-bible-700"
                        >
                          {copiedVerseNum === v.verse ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </span>
                    </p>

                    {isEditingNote ? (
                      <div className="no-print mx-2 p-3 rounded-lg bg-[#FAFAF9] dark:bg-[#161412] border border-bible-200 dark:border-[#362e29] font-sans space-y-2.5">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-bible-500 dark:text-[#9c897c]">
                          {ui.personalNoteLabel} · {reference}:{v.verse}
                        </p>
                        <textarea
                          rows={2}
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder={ui.notePlaceholder}
                          className="w-full p-2.5 text-xs text-bible-900 dark:text-[#f3ece6] bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] rounded-md placeholder:text-bible-400 dark:placeholder:text-[#7c6b60] focus-visible:outline-2 focus-visible:outline-bible-700"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onSaveVerseNote(v, noteDraft);
                                setEditingNoteVerse(null);
                              }}
                              className="h-8 px-3 text-xs font-medium text-white bg-bible-800 hover:bg-bible-900 dark:bg-[#7c5c4c] dark:hover:bg-[#8e6a59] rounded-md transition-colors whitespace-nowrap"
                            >
                              {ui.saveNoteButton}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingNoteVerse(null)}
                              className="h-8 px-3 text-xs font-medium text-bible-700 dark:text-[#c7b5a8] bg-white dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] hover:bg-bible-100 dark:hover:bg-[#2f2824] rounded-md transition-colors whitespace-nowrap"
                            >
                              {ui.cancelNoteButton}
                            </button>
                          </div>
                          {savedNote && (
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteVerseNote(v.verse);
                                setEditingNoteVerse(null);
                              }}
                              className="h-8 px-2.5 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-md transition-colors whitespace-nowrap"
                            >
                              {ui.deleteNoteButton}
                            </button>
                          )}
                        </div>
                      </div>
                    ) : savedNote ? (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteVerse(v.verse);
                          setNoteDraft(savedNote.note);
                        }}
                        className="no-print mx-2 block w-[calc(100%-1rem)] text-left p-2.5 rounded-lg bg-[#FAFAF9] dark:bg-[#161412] border border-bible-200 dark:border-[#362e29] hover:border-bible-400 dark:hover:border-[#63544b] font-sans transition-colors"
                      >
                        <span className="block text-[11px] uppercase tracking-wider text-bible-500 dark:text-[#9c897c] font-medium">
                          {ui.personalNoteLabel}
                        </span>
                        <span className="mt-0.5 block text-xs text-bible-800 dark:text-[#dfd3c9] whitespace-pre-line">
                          {savedNote.note}
                        </span>
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </blockquote>

            <span
              aria-hidden="true"
              className="block text-right font-display text-5xl leading-none text-bible-400 dark:text-[#63544b] select-none mt-2"
            >
              ”
            </span>
          </div>
        </section>

        {/* Devotional Reading Section */}
        <section aria-label={ui.devotionalKicker} className="max-w-2xl mx-auto space-y-6">
          <div className="space-y-1">
            <p className="text-xs font-sans tracking-widest uppercase text-bible-500 dark:text-[#9c897c]">
              {ui.devotionalKicker} · {activeDevotional.estimatedMinutes} {ui.minuteUnit}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-bible-900 dark:text-[#f3ece6] text-balance">
              {activeDevotional.title}
            </h2>
          </div>

          <div className={`space-y-6 font-serif text-bible-800 dark:text-[#dfd3c9] ${DEVOTIONAL_SIZE_CLASSES[fontSize]}`}>
            <div className="space-y-2">
              <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-bible-700 dark:text-[#c7b5a8]">
                {ui.historicalBackground}
              </h3>
              {activeDevotional.historicalBackground.split('\n\n').map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>

            <div className="space-y-2">
              <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-bible-700 dark:text-[#c7b5a8]">
                {ui.theologicalContext}
              </h3>
              {activeDevotional.theologicalContext.split('\n\n').map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>

            <div className="space-y-2">
              <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-bible-700 dark:text-[#c7b5a8]">
                {ui.practicalApplication}
              </h3>
              {activeDevotional.practicalApplication.split('\n\n').map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>

            <div className="pt-4 border-t border-bible-200 dark:border-[#362e29] space-y-1.5">
              <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-bible-700 dark:text-[#c7b5a8]">
                {ui.reflectionPrayer}
              </h3>
              <p className="italic text-bible-900 dark:text-[#f3ece6]">{activeDevotional.reflectionPrayer}</p>
            </div>
          </div>
        </section>

        {/* Expandable Worship Song Lyrics Panel */}
        {showLyrics && (
          <section
            ref={lyricsPanelRef}
            aria-label={ui.hymnKicker}
            className="max-w-2xl mx-auto pt-8 border-t border-bible-200 dark:border-[#362e29] space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-xs tracking-widest uppercase text-bible-500 dark:text-[#9c897c]">
                  {ui.hymnKicker}
                </p>
                <h2 className="font-display text-xl font-semibold text-bible-900 dark:text-[#f3ece6] mt-0.5">
                  {lyrics.title}
                </h2>
                <p className="text-xs text-bible-500 dark:text-[#9c897c] mt-0.5">{lyrics.tempoNote}</p>
              </div>

              <div className="no-print flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onPlayLyrics}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-bible-800 hover:bg-bible-900 dark:bg-[#7c5c4c] dark:hover:bg-[#8e6a59] rounded-md transition-colors whitespace-nowrap"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>{ui.readLyricsButton}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyLyrics()}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-bible-800 dark:text-[#e3d7cd] bg-[#FAFAF9] dark:bg-[#241f1c] border border-bible-200 dark:border-[#362e29] hover:bg-bible-100 dark:hover:bg-[#2f2824] rounded-md transition-colors whitespace-nowrap"
                >
                  {copiedLyrics ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-bible-800 dark:text-[#e3d7cd]" />
                      <span>{ui.copiedLabel}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-bible-700 dark:text-[#c7b5a8]" />
                      <span>{ui.copyLyricsButton}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-6 bg-[#FAFAF9] dark:bg-[#161412] border border-bible-200 dark:border-[#362e29] rounded-lg p-6 font-serif text-sm leading-relaxed text-bible-800 dark:text-[#dfd3c9]">
              <div className="space-y-1.5">
                <p className="font-sans text-[11px] font-semibold uppercase tracking-wider text-bible-500 dark:text-[#9c897c]">
                  {ui.verse1Label}
                </p>
                {lyrics.verse1.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>

              <div className="space-y-1.5">
                <p className="font-sans text-[11px] font-semibold uppercase tracking-wider text-bible-700 dark:text-[#c7b5a8]">
                  {ui.chorusLabel}
                </p>
                {lyrics.chorus.map((line, i) => (
                  <p key={i} className="font-semibold text-bible-900 dark:text-[#f3ece6]">
                    {line}
                  </p>
                ))}
              </div>

              <div className="space-y-1.5">
                <p className="font-sans text-[11px] font-semibold uppercase tracking-wider text-bible-500 dark:text-[#9c897c]">
                  {ui.verse2Label}
                </p>
                {lyrics.verse2.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>

              <div className="space-y-1.5">
                <p className="font-sans text-[11px] font-semibold uppercase tracking-wider text-bible-500 dark:text-[#9c897c]">
                  {ui.bridgeLabel}
                </p>
                {lyrics.bridge.map((line, i) => (
                  <p key={i} className="italic">
                    {line}
                  </p>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
      </article>
    </>
  );
}
