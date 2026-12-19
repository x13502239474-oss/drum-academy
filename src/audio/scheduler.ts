import type { DrumPattern, PatternStep, TimeSignature } from '../types/drum';
import { drumEngine } from './drumEngine';

export interface PatternTickEvent {
  stepIndex: number;
  barIndex: number;
  beatInBar: number;
  isDownbeat: boolean;
  step: PatternStep;
  audioTime: number;
  completedLoops: number;
}

export interface MetronomeTickEvent {
  beatIndex: number; // 0-based beat in bar
  barCount: number; // 1-based bar number
  bpm: number;
  isStrong: boolean;
  audioTime: number;
}

export interface ProgressiveConfig {
  enabled: boolean;
  startBpm: number;
  stepBpm: number;
  maxBpm: number;
  barsPerStep: number;
}

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_SEC = 0.11;

export function beatsPerBarFromSignature(sig: TimeSignature): number {
  if (sig === '3/4') return 3;
  if (sig === '2/4') return 2;
  return 4;
}

/**
 * Lookahead Web Audio Scheduler for Pattern/Rudiment/Song playback.
 * Guarantees sample-accurate timing without setInterval drift,
 * while firing visual sync callbacks precisely on requestAnimationFrame.
 */
export class PatternScheduler {
  private timerId: number | null = null;
  private rafId: number | null = null;
  private isRunning = false;

  private pattern: DrumPattern | null = null;
  private bpm = 80;
  private loop = true;
  private playMetronome = true;
  private muteDrums = false;
  private progressive: ProgressiveConfig = {
    enabled: false,
    startBpm: 60,
    stepBpm: 5,
    maxBpm: 120,
    barsPerStep: 4,
  };

  private nextStepIndex = 0;
  private nextStepTime = 0;
  private completedLoops = 0;
  private totalBarsElapsed = 0;

  private visualQueue: PatternTickEvent[] = [];
  private onVisualStep?: (event: PatternTickEvent) => void;
  private onBpmChange?: (bpm: number) => void;
  private onStop?: () => void;

  public configure(opts: {
    pattern: DrumPattern;
    bpm: number;
    loop?: boolean;
    playMetronome?: boolean;
    muteDrums?: boolean;
    progressive?: ProgressiveConfig;
    onVisualStep?: (event: PatternTickEvent) => void;
    onBpmChange?: (bpm: number) => void;
    onStop?: () => void;
  }): void {
    this.pattern = opts.pattern;
    this.bpm = opts.bpm;
    this.loop = opts.loop ?? true;
    this.playMetronome = opts.playMetronome ?? true;
    this.muteDrums = opts.muteDrums ?? false;
    if (opts.progressive) this.progressive = { ...opts.progressive };
    this.onVisualStep = opts.onVisualStep;
    this.onBpmChange = opts.onBpmChange;
    this.onStop = opts.onStop;
  }

  public setBpm(bpm: number): void {
    this.bpm = Math.max(35, Math.min(240, bpm));
  }

  public setPlayMetronome(enabled: boolean): void {
    this.playMetronome = enabled;
  }

  public setMuteDrums(muted: boolean): void {
    this.muteDrums = muted;
  }

  public setLoop(loop: boolean): void {
    this.loop = loop;
  }

  public setProgressive(config: ProgressiveConfig): void {
    this.progressive = { ...config };
  }

  public getIsRunning(): boolean {
    return this.isRunning;
  }

  public start(): void {
    if (!this.pattern) return;
    this.stop(true);
    void drumEngine.unlock();

    const ctx = drumEngine.getContext();
    this.isRunning = true;
    this.nextStepIndex = 0;
    this.completedLoops = 0;
    this.totalBarsElapsed = 0;
    this.visualQueue = [];
    this.nextStepTime = ctx.currentTime + 0.06;

    this.timerId = window.setInterval(() => this.schedulerTick(), LOOKAHEAD_MS);
    this.startVisualLoop();
  }

  public stop(silent = false): void {
    this.isRunning = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.visualQueue = [];
    if (!silent) {
      this.onStop?.();
    }
  }

  private getStepDurationSeconds(pattern: DrumPattern, stepIdx: number): number {
    const secondsPerBeat = 60 / this.bpm;
    const baseStep = secondsPerBeat / pattern.stepsPerBeat;

    // Apply authentic swing/shuffle feel for 8th-note pairs if feel is swing/shuffle
    if ((pattern.feel === 'swing' || pattern.feel === 'shuffle') && pattern.stepsPerBeat === 2) {
      const isEven = stepIdx % 2 === 0;
      // Classic 2:1 triplet swing ratio (66% / 34%)
      return isEven ? secondsPerBeat * 0.66 : secondsPerBeat * 0.34;
    }
    return baseStep;
  }

  private schedulerTick(): void {
    if (!this.isRunning || !this.pattern) return;
    const ctx = drumEngine.getContext();
    const pattern = this.pattern;
    const beatsPerBar = beatsPerBarFromSignature(pattern.timeSignature);
    const stepsPerBar = beatsPerBar * pattern.stepsPerBeat;
    const totalSteps = pattern.steps.length;

    while (this.nextStepTime < ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      if (this.nextStepIndex >= totalSteps) {
        if (!this.loop) {
          // Schedule clean stop after final note finishes
          const remainingMs = Math.max(60, (this.nextStepTime - ctx.currentTime) * 1000);
          this.isRunning = false;
          if (this.timerId !== null) {
            window.clearInterval(this.timerId);
            this.timerId = null;
          }
          window.setTimeout(() => {
            this.stop();
          }, remainingMs);
          return;
        }
        this.nextStepIndex = 0;
        this.completedLoops += 1;
      }

      const stepIdx = this.nextStepIndex;
      const step = pattern.steps[stepIdx];
      const barIndex = Math.floor(stepIdx / stepsPerBar);
      const stepInBar = stepIdx % stepsPerBar;
      const isOnBeat = stepInBar % pattern.stepsPerBeat === 0;
      const beatInBar = Math.floor(stepInBar / pattern.stepsPerBeat);
      const isDownbeat = stepInBar === 0;

      // Progressive BPM step-up at bar boundaries
      if (isDownbeat && (stepIdx > 0 || this.completedLoops > 0)) {
        this.totalBarsElapsed += 1;
        if (
          this.progressive.enabled &&
          this.totalBarsElapsed > 0 &&
          this.totalBarsElapsed % this.progressive.barsPerStep === 0 &&
          this.bpm < this.progressive.maxBpm
        ) {
          this.bpm = Math.min(this.progressive.maxBpm, this.bpm + this.progressive.stepBpm);
          this.onBpmChange?.(this.bpm);
        }
      }

      // Schedule metronome click on quarter beats
      if (this.playMetronome && isOnBeat) {
        drumEngine.triggerMetronomeClick(
          beatInBar === 0 ? 'strong' : 'normal',
          this.nextStepTime,
          0.62,
        );
      }

      // Schedule drum hits for this step
      if (!this.muteDrums && step && step.hits.length > 0) {
        for (const hit of step.hits) {
          const velocity = hit.accent ? 1.08 : hit.ghost ? 0.36 : 0.88;
          drumEngine.trigger(hit.drum, {
            velocity,
            time: this.nextStepTime,
            flam: hit.flam,
            drag: hit.drag,
            buzz: hit.buzz,
            silentNotify: true,
          });
        }
      }

      this.visualQueue.push({
        stepIndex: stepIdx,
        barIndex,
        beatInBar,
        isDownbeat,
        step,
        audioTime: this.nextStepTime,
        completedLoops: this.completedLoops,
      });

      this.nextStepTime += this.getStepDurationSeconds(pattern, stepIdx);
      this.nextStepIndex += 1;
    }
  }

  private startVisualLoop(): void {
    const tick = () => {
      if (!this.isRunning && this.visualQueue.length === 0) return;
      const ctx = drumEngine.getContext();
      const now = ctx.currentTime;

      while (this.visualQueue.length > 0 && this.visualQueue[0].audioTime <= now + 0.012) {
        const evt = this.visualQueue.shift()!;
        this.onVisualStep?.(evt);
      }

      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }
}

/**
 * Dedicated precision Web Audio Metronome Scheduler with progressive speed training.
 */
export class MetronomeScheduler {
  private timerId: number | null = null;
  private rafId: number | null = null;
  private isRunning = false;

  private bpm = 80;
  private timeSignature: TimeSignature = '4/4';
  private subdivision: 1 | 2 = 1;
  private soundEnabled = true;
  private progressive: ProgressiveConfig = {
    enabled: false,
    startBpm: 60,
    stepBpm: 5,
    maxBpm: 120,
    barsPerStep: 4,
  };

  private nextSubIndex = 0;
  private nextTickTime = 0;
  private barCount = 1;
  private visualQueue: MetronomeTickEvent[] = [];

  private onTick?: (evt: MetronomeTickEvent) => void;
  private onBpmAutoStep?: (newBpm: number) => void;

  public configure(opts: {
    bpm: number;
    timeSignature: TimeSignature;
    subdivision?: 1 | 2;
    soundEnabled?: boolean;
    progressive?: ProgressiveConfig;
    onTick?: (evt: MetronomeTickEvent) => void;
    onBpmAutoStep?: (newBpm: number) => void;
  }): void {
    this.bpm = opts.bpm;
    this.timeSignature = opts.timeSignature;
    this.subdivision = opts.subdivision ?? 1;
    this.soundEnabled = opts.soundEnabled ?? true;
    if (opts.progressive) this.progressive = { ...opts.progressive };
    this.onTick = opts.onTick;
    this.onBpmAutoStep = opts.onBpmAutoStep;
  }

  public setBpm(bpm: number): void {
    this.bpm = Math.max(30, Math.min(240, bpm));
  }

  public setTimeSignature(sig: TimeSignature): void {
    this.timeSignature = sig;
  }

  public setSubdivision(sub: 1 | 2): void {
    this.subdivision = sub;
  }

  public setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
  }

  public setProgressive(prog: ProgressiveConfig): void {
    this.progressive = { ...prog };
  }

  public start(): void {
    this.stop();
    void drumEngine.unlock();
    const ctx = drumEngine.getContext();

    this.isRunning = true;
    this.nextSubIndex = 0;
    this.barCount = 1;
    this.visualQueue = [];
    this.nextTickTime = ctx.currentTime + 0.05;

    this.timerId = window.setInterval(() => this.schedule(), LOOKAHEAD_MS);
    this.startVisualLoop();
  }

  public stop(): void {
    this.isRunning = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.visualQueue = [];
  }

  private schedule(): void {
    if (!this.isRunning) return;
    const ctx = drumEngine.getContext();
    const beatsPerBar = beatsPerBarFromSignature(this.timeSignature);
    const totalSubsPerBar = beatsPerBar * this.subdivision;

    while (this.nextTickTime < ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      const subInBar = this.nextSubIndex % totalSubsPerBar;
      const isMainBeat = subInBar % this.subdivision === 0;
      const beatIndex = Math.floor(subInBar / this.subdivision);

      // Handle bar rollover & progressive BPM increment
      if (this.nextSubIndex > 0 && subInBar === 0) {
        this.barCount += 1;
        if (
          this.progressive.enabled &&
          (this.barCount - 1) % this.progressive.barsPerStep === 0 &&
          this.bpm < this.progressive.maxBpm
        ) {
          this.bpm = Math.min(this.progressive.maxBpm, this.bpm + this.progressive.stepBpm);
          this.onBpmAutoStep?.(this.bpm);
        }
      }

      if (this.soundEnabled) {
        if (isMainBeat) {
          drumEngine.triggerMetronomeClick(
            beatIndex === 0 ? 'strong' : 'normal',
            this.nextTickTime,
            0.82,
          );
        } else {
          drumEngine.triggerMetronomeClick('sub', this.nextTickTime, 0.45);
        }
      }

      if (isMainBeat) {
        this.visualQueue.push({
          beatIndex,
          barCount: this.barCount,
          bpm: this.bpm,
          isStrong: beatIndex === 0,
          audioTime: this.nextTickTime,
        });
      }

      const secPerSub = 60 / this.bpm / this.subdivision;
      this.nextTickTime += secPerSub;
      this.nextSubIndex += 1;
    }
  }

  private startVisualLoop(): void {
    const loop = () => {
      if (!this.isRunning) return;
      const now = drumEngine.getContext().currentTime;
      while (this.visualQueue.length > 0 && this.visualQueue[0].audioTime <= now + 0.01) {
        const evt = this.visualQueue.shift()!;
        this.onTick?.(evt);
      }
      this.rafId = window.requestAnimationFrame(loop);
    };
    this.rafId = window.requestAnimationFrame(loop);
  }
}
