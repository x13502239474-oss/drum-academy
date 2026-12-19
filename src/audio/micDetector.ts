export interface MicOnsetEvent {
  timestampMs: number;
  peakRms: number;
  /** Timing deviation in ms relative to target metronome beat (negative = early, positive = late) */
  timingOffsetMs: number | null;
  /** Experimental Stage-2 drum classification */
  predictedClass: '底鼓 (Kick)' | '军鼓 (Snare)' | '通鼓 (Tom)' | '镲片/踩镲 (Cymbal)' | '未确定鼓击';
  confidence: number; // 0-100 explicit confidence %
  estimatedRateBpm: number | null;
}

export interface MicTelemetry {
  rmsLevel: number; // 0..1 visual meter
  lowEnergy: number;
  midEnergy: number;
  highEnergy: number;
}

/**
 * Experimental real-drum microphone onset & frequency-band analyzer.
 * Stage 1: Real-time RMS transient detection, strike timestamps, strike rate & timing drift.
 * Stage 2: Coarse FFT band energy ratio heuristic (Kick vs Snare vs Tom vs Cymbal)
 *          with explicit confidence estimation (never over-claimed as studio-grade).
 */
export class DrumMicDetector {
  private stream: MediaStream | null = null;
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private rafId: number | null = null;
  private running = false;

  private timeData = new Float32Array(1024);
  private freqData = new Uint8Array(512);

  private sensitivityThreshold = 0.14;
  private lastOnsetMs = 0;
  private recentOnsets: number[] = [];
  private targetBpm = 80;
  private beatReferenceMs = 0;

  private onOnset?: (evt: MicOnsetEvent) => void;
  private onTelemetry?: (tel: MicTelemetry) => void;

  public setThreshold(val: number): void {
    this.sensitivityThreshold = Math.max(0.04, Math.min(0.5, val));
  }

  public setTargetBpm(bpm: number): void {
    this.targetBpm = bpm;
    this.beatReferenceMs = performance.now();
  }

  public async start(callbacks: {
    onOnset: (evt: MicOnsetEvent) => void;
    onTelemetry: (tel: MicTelemetry) => void;
  }): Promise<void> {
    this.stop();
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('当前浏览器不支持麦克风权限访问（需 HTTPS 或 localhost 环境）');
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx({ latencyHint: 'interactive' });
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.15;
    source.connect(analyser);

    this.stream = stream;
    this.ctx = ctx;
    this.analyser = analyser;
    this.timeData = new Float32Array(analyser.fftSize);
    this.freqData = new Uint8Array(analyser.frequencyBinCount);
    this.onOnset = callbacks.onOnset;
    this.onTelemetry = callbacks.onTelemetry;
    this.recentOnsets = [];
    this.beatReferenceMs = performance.now();
    this.running = true;

    this.loop();
  }

  public stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.analyser = null;
  }

  private loop = (): void => {
    if (!this.running || !this.analyser || !this.ctx) return;

    this.analyser.getFloatTimeDomainData(this.timeData);
    this.analyser.getByteFrequencyData(this.freqData);

    // Compute RMS envelope
    let sumSq = 0;
    for (let i = 0; i < this.timeData.length; i++) {
      sumSq += this.timeData[i] * this.timeData[i];
    }
    const rms = Math.sqrt(sumSq / this.timeData.length);

    // Compute rough spectral energy bands (44.1kHz / 1024 ≈ 43Hz per bin)
    const sampleRate = this.ctx.sampleRate;
    const binHz = sampleRate / this.analyser.fftSize;

    const bandAvg = (minHz: number, maxHz: number) => {
      const start = Math.max(1, Math.floor(minHz / binHz));
      const end = Math.min(this.freqData.length - 1, Math.ceil(maxHz / binHz));
      if (end <= start) return 0;
      let acc = 0;
      for (let i = start; i <= end; i++) acc += this.freqData[i];
      return acc / (end - start + 1) / 255;
    };

    const low = bandAvg(40, 155);
    const mid = bandAvg(165, 900);
    const wire = bandAvg(1800, 4800);
    const high = bandAvg(5000, 14000);

    this.onTelemetry?.({
      rmsLevel: Math.min(1, rms * 3.2),
      lowEnergy: low,
      midEnergy: mid,
      highEnergy: Math.max(high, wire * 0.8),
    });

    const now = performance.now();
    // Refractory period 70ms to avoid double-triggering on drum sustain
    if (rms >= this.sensitivityThreshold && now - this.lastOnsetMs > 70) {
      this.lastOnsetMs = now;
      this.recentOnsets = [...this.recentOnsets.filter((t) => now - t < 5000), now];

      // Estimate strike frequency (BPM)
      let estimatedRateBpm: number | null = null;
      if (this.recentOnsets.length >= 3) {
        const intervals: number[] = [];
        for (let i = 1; i < this.recentOnsets.length; i++) {
          intervals.push(this.recentOnsets[i] - this.recentOnsets[i - 1]);
        }
        const avgMs = intervals.reduce((a, b) => a + b, 0) / intervals.length;
        if (avgMs > 120 && avgMs < 2000) {
          estimatedRateBpm = Math.round(60000 / avgMs);
        }
      }

      // Compute timing offset vs target BPM beat grid
      const beatMs = 60000 / this.targetBpm;
      const elapsed = now - this.beatReferenceMs;
      const phase = ((elapsed % beatMs) + beatMs) % beatMs;
      const timingOffsetMs = Math.round(phase > beatMs / 2 ? phase - beatMs : phase);

      // Experimental Stage-2 Spectral Classification with conservative honest confidence
      const total = low + mid + wire + high + 0.001;
      let predictedClass: MicOnsetEvent['predictedClass'] = '未确定鼓击';
      let rawConfidence = 0.42;

      if (low / total > 0.42 && low > high * 1.4) {
        predictedClass = '底鼓 (Kick)';
        rawConfidence = Math.min(0.76, 0.48 + (low / total) * 0.45);
      } else if (high / total > 0.34 && high > low * 1.3) {
        predictedClass = '镲片/踩镲 (Cymbal)';
        rawConfidence = Math.min(0.74, 0.46 + (high / total) * 0.45);
      } else if (wire > 0.14 && mid > 0.12) {
        predictedClass = '军鼓 (Snare)';
        rawConfidence = Math.min(0.72, 0.45 + ((wire + mid) / total) * 0.35);
      } else if (mid / total > 0.34) {
        predictedClass = '通鼓 (Tom)';
        rawConfidence = Math.min(0.68, 0.42 + (mid / total) * 0.38);
      }

      this.onOnset?.({
        timestampMs: now,
        peakRms: rms,
        timingOffsetMs,
        predictedClass,
        confidence: Math.round(rawConfidence * 100),
        estimatedRateBpm,
      });
    }

    this.rafId = window.requestAnimationFrame(this.loop);
  };
}
