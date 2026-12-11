import { SpeechHandoffEntry } from './speechHandoff';
import {
  clearRetainedUtterances,
  isAutoOsVoice,
  isIosDevice,
  pickNaturalOsVoice,
  prepareSpeechSynthesisForGesture,
  releaseIosAudioKeepAlive,
  releaseUtterance,
  retainIosAudioKeepAlive,
  retainUtterance,
} from './speechVoices';

export interface SpeechQueueItem {
  text: string;
  bcp47: string;
  segIndex?: number;
  chunkIndex?: number;
  verse?: number;
}

export interface SpeechRuntimeConfig {
  selectedVoiceURI?: string;
  playbackRate: number;
  getVoices?: () => SpeechSynthesisVoice[];
}

export interface ContinuousSpeechCallbacks {
  onItemStart?: (index: number, item: SpeechQueueItem) => void;
  onComplete?: () => void;
  onError?: (bcp47: string) => void;
}

interface InternalSlot {
  index: number;
  item: SpeechQueueItem;
  utterance: SpeechSynthesisUtterance;
  matchedVoice: SpeechSynthesisVoice | null;
  queuedAt: number;
  started: boolean;
  sawActivity: boolean;
  ended: boolean;
  finished: boolean;
  error: string | null;
  idleStreak: number;
}

export class ContinuousSpeechController {
  private readonly ownerId: string;
  private getConfig: () => SpeechRuntimeConfig;
  private callbacks: ContinuousSpeechCallbacks;

  private session = 0;
  private items: SpeechQueueItem[] = [];
  private current: InternalSlot | null = null;
  private prequeued: InternalSlot | null = null;
  private watchdogId: number | null = null;
  private allowExplicitVoice = true;
  private retriedColdStart = false;
  private active = false;

  constructor(
    ownerId: string,
    getConfig: () => SpeechRuntimeConfig,
    callbacks: ContinuousSpeechCallbacks
  ) {
    this.ownerId = ownerId;
    this.getConfig = getConfig;
    this.callbacks = callbacks;
  }

  public setCallbacks(callbacks: ContinuousSpeechCallbacks): void {
    this.callbacks = callbacks;
  }

  public isActive(): boolean {
    return this.active;
  }

  public getCurrentIndex(): number {
    return this.current?.index ?? 0;
  }

  public updateItemsKeepingCurrent(items: SpeechQueueItem[]): void {
    this.items = items;
  }

  public start(
    items: SpeechQueueItem[],
    startIndex: number,
    options?: {
      adopted?: SpeechHandoffEntry | null;
      allowExplicitVoice?: boolean;
      cancelExisting?: boolean;
    }
  ): void {
    this.clearWatchdog();
    this.session += 1;
    this.items = items;
    this.current = null;
    this.prequeued = null;
    this.allowExplicitVoice = options?.allowExplicitVoice ?? true;
    this.retriedColdStart = false;

    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined' ||
      items.length === 0
    ) {
      this.active = false;
      releaseIosAudioKeepAlive(this.ownerId);
      releaseIosAudioKeepAlive('handoff');
      return;
    }

    const clampedStart = Math.max(0, Math.min(items.length - 1, startIndex));
    this.active = true;
    retainIosAudioKeepAlive(this.ownerId);
    releaseIosAudioKeepAlive('handoff');

    const adopted = options?.adopted ?? null;
    if (adopted) {
      if (adopted.error && adopted.error !== 'interrupted' && adopted.error !== 'canceled') {
        this.allowExplicitVoice = false;
        prepareSpeechSynthesisForGesture(true);
        this.activateSlot(clampedStart, this.session, false);
        return;
      }
      if (adopted.ended) {
        const next = clampedStart + 1;
        if (next >= items.length) {
          this.finishAll(this.session);
        } else {
          this.callbacks.onItemStart?.(next, items[next]);
          this.activateSlot(next, this.session, this.allowExplicitVoice);
        }
        return;
      }

      const slot: InternalSlot = {
        index: clampedStart,
        item: items[clampedStart],
        utterance: adopted.utterance,
        matchedVoice: adopted.matchedVoice,
        queuedAt: adopted.queuedAt,
        started: adopted.started,
        sawActivity: adopted.started,
        ended: adopted.ended,
        finished: false,
        error: adopted.error,
        idleStreak: 0,
      };
      this.current = slot;
      this.attachSlotHandlers(slot, this.session);
      this.callbacks.onItemStart?.(clampedStart, slot.item);
      if (slot.started) {
        this.maybePrequeueNext(clampedStart + 1, this.session);
      }
      this.startWatchdog(slot, this.session);
      return;
    }

    if (options?.cancelExisting !== false) {
      prepareSpeechSynthesisForGesture(true);
    }
    this.callbacks.onItemStart?.(clampedStart, items[clampedStart]);
    this.activateSlot(clampedStart, this.session, this.allowExplicitVoice);
  }

  public stop(cancelSynth = true): void {
    this.clearWatchdog();
    this.session += 1;
    this.active = false;
    this.current = null;
    this.prequeued = null;
    releaseIosAudioKeepAlive(this.ownerId);
    releaseIosAudioKeepAlive('handoff');

    if (
      cancelSynth &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      (window.speechSynthesis.speaking || window.speechSynthesis.pending)
    ) {
      clearRetainedUtterances();
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
    }
  }

  private clearWatchdog(): void {
    if (this.watchdogId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.watchdogId);
      this.watchdogId = null;
    }
  }

  private createUtterance(
    item: SpeechQueueItem,
    useExplicitVoice: boolean
  ): { utterance: SpeechSynthesisUtterance; matchedVoice: SpeechSynthesisVoice | null } {
    const cfg = this.getConfig();
    const voicesNow = cfg.getVoices?.() ?? window.speechSynthesis.getVoices();
    const manualURI = isAutoOsVoice(cfg.selectedVoiceURI) ? '' : cfg.selectedVoiceURI;
    const matchedVoice = useExplicitVoice
      ? pickNaturalOsVoice(
          voicesNow.length > 0 ? voicesNow : window.speechSynthesis.getVoices(),
          item.bcp47,
          manualURI
        )
      : null;

    const utterance = new SpeechSynthesisUtterance(item.text);
    retainUtterance(utterance);
    utterance.lang = matchedVoice?.lang || item.bcp47;
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }
    utterance.pitch = 1;
    utterance.rate = Math.min(2, Math.max(0.5, cfg.playbackRate));
    utterance.volume = 1;

    return { utterance, matchedVoice };
  }

  private createSlot(index: number, useExplicitVoice: boolean): InternalSlot | null {
    const item = this.items[index];
    if (!item?.text) return null;
    const { utterance, matchedVoice } = this.createUtterance(item, useExplicitVoice);
    return {
      index,
      item,
      utterance,
      matchedVoice,
      queuedAt: Date.now(),
      started: false,
      sawActivity: false,
      ended: false,
      finished: false,
      error: null,
      idleStreak: 0,
    };
  }

  private attachSlotHandlers(slot: InternalSlot, session: number): void {
    slot.utterance.onstart = () => {
      if (this.session !== session || slot.finished) return;
      slot.started = true;
      slot.sawActivity = true;
      slot.idleStreak = 0;

      // If this slot was pre-queued and AVSpeechSynthesizer started it after dropping
      // the previous slot's onend event, promote immediately to keep UI & queue synced.
      if (this.prequeued === slot && this.current && this.current !== slot && !this.current.finished) {
        const skippedCurrent = this.current;
        skippedCurrent.finished = true;
        releaseUtterance(skippedCurrent.utterance);
        this.clearWatchdog();
        this.prequeued = null;
        this.current = slot;
        this.callbacks.onItemStart?.(slot.index, slot.item);
        this.startWatchdog(slot, session);
      }

      if (this.current === slot) {
        this.maybePrequeueNext(slot.index + 1, session);
      }
    };

    slot.utterance.onend = () => {
      slot.ended = true;
      releaseUtterance(slot.utterance);
      if (this.session !== session) return;

      if (this.current === slot && !slot.finished) {
        this.handleSlotCompleted(slot, session);
      }
    };

    slot.utterance.onerror = (ev) => {
      slot.error = ev.error || 'synthesis-failed';
      releaseUtterance(slot.utterance);
      if (this.session !== session) return;

      if (ev.error === 'interrupted' || ev.error === 'canceled') {
        slot.finished = true;
        if (this.current === slot) {
          this.clearWatchdog();
        }
        return;
      }

      if (this.current !== slot || slot.finished) {
        return;
      }

      if ((slot.matchedVoice || this.allowExplicitVoice) && !this.retriedColdStart) {
        this.retryWithDeviceDefault(slot.index, session);
        return;
      }

      this.failSession(slot.item.bcp47, session);
    };
  }

  private maybePrequeueNext(nextIndex: number, session: number): void {
    if (!isIosDevice()) return;
    if (this.session !== session || !this.active) return;
    if (nextIndex >= this.items.length) return;
    if (this.prequeued && this.prequeued.index === nextIndex) return;

    const nextSlot = this.createSlot(nextIndex, this.allowExplicitVoice);
    if (!nextSlot) return;

    this.prequeued = nextSlot;
    this.attachSlotHandlers(nextSlot, session);
    try {
      window.speechSynthesis.speak(nextSlot.utterance);
    } catch {
      releaseUtterance(nextSlot.utterance);
      this.prequeued = null;
    }
  }

  private activateSlot(index: number, session: number, useExplicitVoice: boolean): void {
    if (this.session !== session || !this.active) return;
    if (index >= this.items.length) {
      this.finishAll(session);
      return;
    }

    const slot = this.createSlot(index, useExplicitVoice);
    if (!slot) {
      this.activateSlot(index + 1, session, useExplicitVoice);
      return;
    }

    this.current = slot;
    this.attachSlotHandlers(slot, session);

    try {
      const synth = window.speechSynthesis;
      if (synth.paused && synth.speaking) {
        synth.resume();
      }
      synth.speak(slot.utterance);
      if (synth.paused && synth.speaking) {
        synth.resume();
      }
    } catch {
      releaseUtterance(slot.utterance);
      if ((slot.matchedVoice || useExplicitVoice) && !this.retriedColdStart) {
        this.retryWithDeviceDefault(index, session);
      } else {
        this.failSession(slot.item.bcp47, session);
      }
      return;
    }

    this.startWatchdog(slot, session);
  }

  private handleSlotCompleted(slot: InternalSlot, session: number): void {
    if (this.session !== session || slot.finished) return;
    slot.finished = true;
    this.clearWatchdog();

    const nextIndex = slot.index + 1;
    if (nextIndex >= this.items.length) {
      this.finishAll(session);
      return;
    }

    const nextPrequeued = this.prequeued;
    if (nextPrequeued && nextPrequeued.index === nextIndex) {
      this.prequeued = null;

      if (nextPrequeued.error && nextPrequeued.error !== 'interrupted' && nextPrequeued.error !== 'canceled') {
        this.callbacks.onItemStart?.(nextIndex, nextPrequeued.item);
        if (!this.retriedColdStart) {
          this.retryWithDeviceDefault(nextIndex, session);
        } else {
          this.failSession(nextPrequeued.item.bcp47, session);
        }
        return;
      }

      if (nextPrequeued.ended) {
        this.callbacks.onItemStart?.(nextIndex, nextPrequeued.item);
        nextPrequeued.finished = true;
        this.current = nextPrequeued;
        this.handleSlotCompleted(nextPrequeued, session);
        return;
      }

      this.current = nextPrequeued;
      this.callbacks.onItemStart?.(nextIndex, nextPrequeued.item);
      if (nextPrequeued.started) {
        this.maybePrequeueNext(nextIndex + 1, session);
      }
      this.startWatchdog(nextPrequeued, session);
      return;
    }

    // Synchronous fallback: enqueue next utterance immediately inside onend (no React render delay)
    this.callbacks.onItemStart?.(nextIndex, this.items[nextIndex]);
    this.activateSlot(nextIndex, session, this.allowExplicitVoice);
  }

  private retryWithDeviceDefault(index: number, session: number): void {
    if (this.session !== session || this.retriedColdStart) return;
    this.retriedColdStart = true;
    this.allowExplicitVoice = false;
    this.clearWatchdog();
    this.prequeued = null;
    if (this.current) {
      this.current.finished = true;
      releaseUtterance(this.current.utterance);
    }
    prepareSpeechSynthesisForGesture(true);
    this.activateSlot(index, session, false);
  }

  private finishAll(session: number): void {
    if (this.session !== session) return;
    this.clearWatchdog();
    this.current = null;
    this.prequeued = null;
    this.active = false;
    this.callbacks.onComplete?.();
  }

  private failSession(bcp47: string, session: number): void {
    if (this.session !== session) return;
    this.clearWatchdog();
    this.active = false;
    this.current = null;
    this.prequeued = null;
    releaseIosAudioKeepAlive(this.ownerId);
    this.callbacks.onError?.(bcp47);
  }

  private startWatchdog(slot: InternalSlot, session: number): void {
    this.clearWatchdog();
    if (typeof window === 'undefined') return;

    this.watchdogId = window.setInterval(() => {
      if (this.session !== session || slot.finished || this.current !== slot) {
        this.clearWatchdog();
        return;
      }

      const synth = window.speechSynthesis;
      const synthBusy = synth.speaking || synth.pending;

      if (synthBusy) {
        slot.sawActivity = true;
        slot.idleStreak = 0;
        if (synth.paused && synth.speaking) {
          synth.resume();
        }
        return;
      }

      if (synth.paused) {
        slot.idleStreak = 0;
        return;
      }

      slot.idleStreak += 1;
      const elapsed = Date.now() - slot.queuedAt;

      // Cold-start stall guard: ONLY fires when speech NEVER started AND NEVER showed activity
      // for >= 2.5s (5 consecutive idle polls). Never interrupts active mid-sentence speech!
      if (!slot.started && !slot.sawActivity) {
        if (slot.idleStreak >= 5 && elapsed >= 2500) {
          if (!this.retriedColdStart) {
            this.retryWithDeviceDefault(slot.index, session);
          } else {
            this.failSession(slot.item.bcp47, session);
          }
        }
        return;
      }

      // Dropped onend guard: requires >= 2.0s (4 consecutive idle ticks) of continuous silence
      // AFTER speaking started, so transient iOS WebKit buffer dips never slice a sentence.
      if (slot.idleStreak >= 4 && elapsed >= 1200) {
        this.handleSlotCompleted(slot, session);
      }
    }, 500);
  }
}
