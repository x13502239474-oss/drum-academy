import { DEFAULT_MUTED, DEFAULT_VOLUMES, DRUM_PIECES, DRUM_PIECE_MAP } from '../data/drumPieces';
import type { DrumId } from '../types/drum';

export interface EngineLoadState {
  status: 'idle' | 'loading' | 'ready' | 'partial' | 'error';
  loadedCount: number;
  totalCount: number;
  unlocked: boolean;
  errorMessage?: string;
}

type StateListener = (state: EngineLoadState) => void;
type HitListener = (drum: DrumId, velocity: number, atTime: number) => void;

interface ActiveOpenHat {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

/**
 * Studio-grade Web Audio Engine powered by real AVL Drumkits acoustic samples.
 * Handles iOS Safari audio unlock, polyphony, dynamics compression,
 * per-piece mixer levels/mute, hi-hat open/close choking, and precision metronome clicks.
 */
class DrumAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private drumGains = new Map<DrumId, GainNode>();
  private buffers = new Map<DrumId, AudioBuffer>();
  private inFlightLoads = new Map<DrumId, Promise<AudioBuffer | null>>();
  private activeOpenHats: ActiveOpenHat[] = [];
  private lastHitTime = new Map<DrumId, number>();

  private volumes: Record<DrumId, number> = { ...DEFAULT_VOLUMES };
  private muted: Record<DrumId, boolean> = { ...DEFAULT_MUTED };
  private masterVolume = 0.9;

  private stateListeners = new Set<StateListener>();
  private hitListeners = new Set<HitListener>();

  private loadState: EngineLoadState = {
    status: 'idle',
    loadedCount: 0,
    totalCount: DRUM_PIECES.length,
    unlocked: false,
  };

  private getSampleUrl(fileName: string): string {
    const base = import.meta.env.BASE_URL || './';
    const normalized = base.endsWith('/') ? base : `${base}/`;
    return `${normalized}samples/${fileName}`;
  }

  public getContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-10, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(14, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.14, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      for (const piece of DRUM_PIECES) {
        const gain = this.ctx.createGain();
        const effective = this.muted[piece.id] ? 0 : this.volumes[piece.id];
        gain.gain.setValueAtTime(effective, this.ctx.currentTime);
        gain.connect(this.compressor);
        this.drumGains.set(piece.id, gain);
      }
    }
    return this.ctx;
  }

  /**
   * Unlocks Web Audio on iOS Safari / Android Chrome during a user gesture.
   * Safe to call repeatedly.
   */
  public async unlock(): Promise<void> {
    const ctx = this.getContext();
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Ignore resume failure if called outside gesture
      }
    }
    if (!this.loadState.unlocked && ctx.state === 'running') {
      try {
        // Play 1-sample silent buffer to guarantee iOS hardware audio output wake-up
        const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
      } catch {
        // Ignore
      }
      this.loadState = { ...this.loadState, unlocked: true };
      this.emitState();
    }
  }

  public getState(): EngineLoadState {
    return this.loadState;
  }

  public subscribeState(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    listener(this.loadState);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public subscribeHits(listener: HitListener): () => void {
    this.hitListeners.add(listener);
    return () => {
      this.hitListeners.delete(listener);
    };
  }

  private emitState(): void {
    for (const listener of this.stateListeners) {
      listener(this.loadState);
    }
  }

  /** Load a single drum sample on demand (cached in memory). */
  public async loadSample(drumId: DrumId): Promise<AudioBuffer | null> {
    const existing = this.buffers.get(drumId);
    if (existing) return existing;

    const inFlight = this.inFlightLoads.get(drumId);
    if (inFlight) return inFlight;

    const meta = DRUM_PIECE_MAP[drumId];
    const url = this.getSampleUrl(meta.sampleFile);

    const task = (async () => {
      try {
        const ctx = this.getContext();
        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} loading ${meta.sampleFile}`);
        }
        const arrayBuf = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
        this.buffers.set(drumId, decoded);
        this.updateLoadCounters();
        return decoded;
      } catch (err) {
        console.warn(`[DrumAudioEngine] Failed to load ${drumId}:`, err);
        this.updateLoadCounters(err instanceof Error ? err.message : '音频加载失败');
        return null;
      } finally {
        this.inFlightLoads.delete(drumId);
      }
    })();

    this.inFlightLoads.set(drumId, task);
    return task;
  }

  /** Preload all 9 studio acoustic samples concurrently. */
  public async preloadAll(): Promise<void> {
    if (this.loadState.status === 'ready') return;
    this.loadState = {
      ...this.loadState,
      status: 'loading',
      errorMessage: undefined,
    };
    this.emitState();

    await Promise.all(DRUM_PIECES.map((piece) => this.loadSample(piece.id)));
  }

  private updateLoadCounters(errorMessage?: string): void {
    const loadedCount = this.buffers.size;
    const totalCount = DRUM_PIECES.length;
    let status: EngineLoadState['status'] = this.loadState.status;
    if (loadedCount >= totalCount) {
      status = 'ready';
    } else if (loadedCount > 0) {
      status = 'partial';
    } else if (errorMessage) {
      status = 'error';
    }
    this.loadState = {
      ...this.loadState,
      status,
      loadedCount,
      totalCount,
      errorMessage,
    };
    this.emitState();
  }

  public setMasterVolume(value: number): void {
    this.masterVolume = Math.max(0, Math.min(1, value));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.015);
    }
  }

  public setDrumVolume(drumId: DrumId, value: number): void {
    this.volumes[drumId] = Math.max(0, Math.min(1, value));
    this.syncDrumGain(drumId);
  }

  public setDrumMuted(drumId: DrumId, muted: boolean): void {
    this.muted[drumId] = muted;
    this.syncDrumGain(drumId);
  }

  public applyMixerSettings(
    masterVolume: number,
    volumes: Record<DrumId, number>,
    muted: Record<DrumId, boolean>,
  ): void {
    this.masterVolume = masterVolume;
    this.volumes = { ...volumes };
    this.muted = { ...muted };
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.015);
    }
    for (const piece of DRUM_PIECES) {
      this.syncDrumGain(piece.id);
    }
  }

  private syncDrumGain(drumId: DrumId): void {
    const node = this.drumGains.get(drumId);
    if (node && this.ctx) {
      const target = this.muted[drumId] ? 0 : this.volumes[drumId];
      node.gain.setTargetAtTime(target, this.ctx.currentTime, 0.012);
    }
  }

  /** Smoothly chokes any ringing open hi-hat when closed hi-hat is triggered. */
  public chokeOpenHiHat(atTime?: number): void {
    if (!this.ctx || this.activeOpenHats.length === 0) return;
    const t = Math.max(this.ctx.currentTime, atTime ?? this.ctx.currentTime);
    const toChoke = this.activeOpenHats.splice(0, this.activeOpenHats.length);
    for (const item of toChoke) {
      try {
        item.gain.gain.cancelScheduledValues(t);
        item.gain.gain.setValueAtTime(Math.max(0.001, item.gain.gain.value), t);
        item.gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.028);
        item.source.stop(t + 0.035);
      } catch {
        // Already stopped
      }
    }
  }

  /**
   * Triggers a drum sample immediately or at an exact Web Audio scheduled timestamp.
   * Supports rapid retriggering, polyphony, velocity dynamics, and hi-hat choking.
   */
  public trigger(
    drumId: DrumId,
    options?: {
      velocity?: number;
      time?: number;
      flam?: boolean;
      drag?: boolean;
      buzz?: boolean;
      silentNotify?: boolean;
    },
  ): void {
    const ctx = this.getContext();
    if (ctx.state === 'suspended') {
      void this.unlock();
    }

    const now = ctx.currentTime;
    const startTime = options?.time !== undefined ? Math.max(now, options.time) : now;
    const velocity = Math.max(0.15, Math.min(1.15, options?.velocity ?? 0.92));

    // Handle grace notes for rudiments (Flam / Drag / Multiple Bounce)
    if (options?.flam) {
      this.playSingleBuffer(drumId, Math.max(now, startTime - 0.026), velocity * 0.42);
    } else if (options?.drag) {
      this.playSingleBuffer(drumId, Math.max(now, startTime - 0.052), velocity * 0.36);
      this.playSingleBuffer(drumId, Math.max(now, startTime - 0.026), velocity * 0.44);
    } else if (options?.buzz) {
      this.playSingleBuffer(drumId, startTime + 0.032, velocity * 0.52);
      this.playSingleBuffer(drumId, startTime + 0.062, velocity * 0.34);
    }

    this.playSingleBuffer(drumId, startTime, velocity);

    if (!options?.silentNotify) {
      for (const listener of this.hitListeners) {
        listener(drumId, velocity, startTime);
      }
    }
  }

  private playSingleBuffer(drumId: DrumId, startTime: number, velocity: number): void {
    const ctx = this.getContext();
    const buffer = this.buffers.get(drumId);

    // Closed hi-hat always chokes active open hi-hat sustain
    if (drumId === 'hihat-closed') {
      this.chokeOpenHiHat(startTime);
    }

    if (!buffer) {
      // On-demand lazy load if user taps before preload finishes
      void this.loadSample(drumId).then((loaded) => {
        if (loaded && this.ctx) {
          this.playSingleBuffer(drumId, this.ctx.currentTime, velocity);
        }
      });
      return;
    }

    const drumBus = this.drumGains.get(drumId);
    if (!drumBus) return;

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    // Subtle acoustic round-robin micro-pitch variation on rapid retriggering
    const prev = this.lastHitTime.get(drumId) ?? 0;
    const isRapid = startTime - prev < 0.22;
    this.lastHitTime.set(drumId, startTime);
    if (isRapid && drumId !== 'kick') {
      source.playbackRate.setValueAtTime(0.988 + Math.random() * 0.024, startTime);
    }

    const hitGain = ctx.createGain();
    hitGain.gain.setValueAtTime(velocity, startTime);

    source.connect(hitGain);
    hitGain.connect(drumBus);

    if (drumId === 'hihat-open') {
      const entry: ActiveOpenHat = { source, gain: hitGain };
      this.activeOpenHats.push(entry);
      source.onended = () => {
        const idx = this.activeOpenHats.indexOf(entry);
        if (idx !== -1) this.activeOpenHats.splice(idx, 1);
      };
    }

    source.start(startTime);
  }

  /**
   * Precision studio woodblock/click metronome synthesized cleanly in Web Audio.
   * Distinct from acoustic drum tones so it cuts clearly through practice.
   */
  public triggerMetronomeClick(
    accent: 'strong' | 'normal' | 'sub',
    atTime?: number,
    volume = 0.72,
  ): void {
    const ctx = this.getContext();
    if (ctx.state === 'suspended') {
      void this.unlock();
    }
    const t = atTime !== undefined ? Math.max(ctx.currentTime, atTime) : ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const freq = accent === 'strong' ? 1480 : accent === 'normal' ? 1020 : 760;
    const peak = (accent === 'strong' ? 0.5 : accent === 'normal' ? 0.34 : 0.18) * volume;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.65, t + 0.028);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.045);

    osc.connect(gain);
    gain.connect(this.masterGain ?? ctx.destination);

    osc.start(t);
    osc.stop(t + 0.055);
  }
}

export const drumEngine = new DrumAudioEngine();
