import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Minus,
  Pause,
  Play,
  Plus,
  TrendingUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  beatsPerBarFromSignature,
  MetronomeScheduler,
  type ProgressiveConfig,
} from '../../audio/scheduler';
import type { TimeSignature } from '../../types/drum';

interface MetronomePanelProps {
  onPracticeTick?: (seconds: number) => void;
  compact?: boolean;
}

export const MetronomePanel: React.FC<MetronomePanelProps> = ({ onPracticeTick }) => {
  const [bpm, setBpm] = useState(80);
  const [timeSignature, setTimeSignature] = useState<TimeSignature>('4/4');
  const [subdivision, setSubdivision] = useState<1 | 2>(1);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [activeBeat, setActiveBeat] = useState<number>(-1);
  const [barCount, setBarCount] = useState(1);

  // Progressive speed trainer
  const [progressive, setProgressive] = useState<ProgressiveConfig>({
    enabled: false,
    startBpm: 60,
    stepBpm: 5,
    maxBpm: 110,
    barsPerStep: 4,
  });
  const [upgradeMode, setUpgradeMode] = useState<'auto-bars' | 'manual-confirm'>('auto-bars');
  const [completedStages, setCompletedStages] = useState<number[]>([]);

  const schedulerRef = useRef<MetronomeScheduler | null>(null);
  const tapTimesRef = useRef<number[]>([]);

  useEffect(() => {
    const sched = new MetronomeScheduler();
    schedulerRef.current = sched;
    return () => {
      sched.stop();
    };
  }, []);

  // Track active metronome practice time
  useEffect(() => {
    if (!isRunning || !onPracticeTick) return;
    const id = window.setInterval(() => onPracticeTick(5), 5000);
    return () => window.clearInterval(id);
  }, [isRunning, onPracticeTick]);

  // Sync live parameter changes into running scheduler
  useEffect(() => {
    schedulerRef.current?.setBpm(bpm);
  }, [bpm]);

  useEffect(() => {
    schedulerRef.current?.setTimeSignature(timeSignature);
  }, [timeSignature]);

  useEffect(() => {
    schedulerRef.current?.setSubdivision(subdivision);
  }, [subdivision]);

  useEffect(() => {
    schedulerRef.current?.setSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    schedulerRef.current?.setProgressive({
      ...progressive,
      enabled: progressive.enabled && upgradeMode === 'auto-bars',
    });
  }, [progressive, upgradeMode]);

  const toggleRun = () => {
    const sched = schedulerRef.current;
    if (!sched) return;
    if (isRunning) {
      sched.stop();
      setIsRunning(false);
      setActiveBeat(-1);
      return;
    }

    const initialBpm = progressive.enabled ? progressive.startBpm : bpm;
    if (progressive.enabled) {
      setBpm(progressive.startBpm);
      setCompletedStages([]);
    }

    sched.configure({
      bpm: initialBpm,
      timeSignature,
      subdivision,
      soundEnabled,
      progressive: {
        ...progressive,
        enabled: progressive.enabled && upgradeMode === 'auto-bars',
      },
      onTick: (evt) => {
        setActiveBeat(evt.beatIndex);
        setBarCount(evt.barCount);
      },
      onBpmAutoStep: (nextBpm) => {
        setCompletedStages((prev) => [...prev, nextBpm - progressive.stepBpm]);
        setBpm(nextBpm);
      },
    });
    sched.start();
    setIsRunning(true);
  };

  const handleTapTempo = () => {
    const now = performance.now();
    const history = tapTimesRef.current.filter((t) => now - t < 2400);
    history.push(now);
    tapTimesRef.current = history.slice(-6);
    if (history.length >= 2) {
      let total = 0;
      for (let i = 1; i < history.length; i++) {
        total += history[i] - history[i - 1];
      }
      const avgMs = total / (history.length - 1);
      const calculated = Math.round(60000 / avgMs);
      setBpm(Math.max(35, Math.min(220, calculated)));
    }
  };

  const handleManualStepUp = () => {
    setCompletedStages((prev) => (prev.includes(bpm) ? prev : [...prev, bpm]));
    setBpm((curr) => Math.min(progressive.maxBpm, curr + progressive.stepBpm));
  };

  const totalBeats = beatsPerBarFromSignature(timeSignature);
  const ladderSteps: number[] = [];
  for (
    let v = progressive.startBpm;
    v <= progressive.maxBpm && ladderSteps.length < 10;
    v += Math.max(1, progressive.stepBpm)
  ) {
    ladderSteps.push(v);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Main Metronome Console */}
      <div className="studio-panel">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 14,
          }}
        >
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Web Audio 前瞻防漂移引擎 · 第 {barCount} 小节
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 8,
                marginTop: 2,
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 46,
                  fontWeight: 800,
                  lineHeight: 1,
                  color: isRunning ? 'var(--accent-orange)' : 'var(--text-primary)',
                }}
              >
                {bpm}
              </span>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 600 }}>
                BPM
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label="切换声音节拍"
            >
              {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
              {soundEnabled ? '声音开' : '静音'}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={toggleRun}
              style={{ minWidth: 96 }}
            >
              {isRunning ? <Pause size={16} /> : <Play size={16} />}
              {isRunning ? '暂停' : '开始'}
            </button>
          </div>
        </div>

        {/* Visual Beat Indicator Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${totalBeats}, 1fr)`,
            gap: 10,
            marginBottom: 16,
          }}
        >
          {Array.from({ length: totalBeats }).map((_, idx) => {
            const active = isRunning && activeBeat === idx;
            const strong = idx === 0;
            return (
              <div
                key={idx}
                style={{
                  height: 44,
                  borderRadius: 12,
                  border: active
                    ? `2px solid ${strong ? 'var(--accent-orange)' : 'var(--accent-ice)'}`
                    : '1px solid var(--border-subtle)',
                  background: active
                    ? strong
                      ? 'rgba(249, 115, 22, 0.28)'
                      : 'rgba(56, 189, 248, 0.24)'
                    : 'var(--bg-inset)',
                  boxShadow: active
                    ? strong
                      ? '0 0 20px rgba(249, 115, 22, 0.45)'
                      : '0 0 18px rgba(56, 189, 248, 0.4)'
                    : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 700,
                  fontSize: 15,
                  color: active ? '#fff' : 'var(--text-secondary)',
                  transition: 'all 0.06s ease',
                }}
              >
                <span>{idx + 1}</span>
                {strong && (
                  <span style={{ fontSize: 10, color: 'var(--accent-orange)', fontWeight: 600 }}>
                    强
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* BPM Fine Adjustment */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setBpm((b) => Math.max(35, b - 5))}
          >
            -5
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setBpm((b) => Math.max(35, b - 1))}
            aria-label="降低 1 BPM"
          >
            <Minus size={14} />
          </button>
          <input
            type="range"
            min={35}
            max={220}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            style={{ flex: 1 }}
            aria-label="BPM 速度滑块"
          />
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setBpm((b) => Math.min(220, b + 1))}
            aria-label="提高 1 BPM"
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setBpm((b) => Math.min(220, b + 5))}
          >
            +5
          </button>
        </div>

        {/* Time Signature, Subdivision & Tap Tempo */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div className="seg-control">
            {(['2/4', '3/4', '4/4'] as TimeSignature[]).map((sig) => (
              <button
                key={sig}
                type="button"
                className={`seg-btn ${timeSignature === sig ? 'active' : ''}`}
                onClick={() => setTimeSignature(sig)}
              >
                {sig} 拍
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className={`btn btn-sm ${subdivision === 2 ? 'btn-ice' : 'btn-secondary'}`}
              onClick={() => setSubdivision((s) => (s === 1 ? 2 : 1))}
            >
              {subdivision === 2 ? '八分细分：开' : '八分细分：关'}
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleTapTempo}>
              测速 Tap
            </button>
          </div>
        </div>
      </div>

      {/* Progressive Speed Trainer */}
      <div className="studio-panel">
        <div className="section-head">
          <h3 className="section-title">
            <TrendingUp size={16} color="var(--accent-orange)" />
            渐进速度训练（速度阶梯）
          </h3>
          <button
            type="button"
            className={`btn btn-sm ${progressive.enabled ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() =>
              setProgressive((p) => ({
                ...p,
                enabled: !p.enabled,
              }))
            }
          >
            {progressive.enabled ? '已开启渐进' : '开启渐进训练'}
          </button>
        </div>

        <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--text-secondary)' }}>
          按稳定阶梯逐步提速（例如 60 → 65 → 70 → 75 BPM），既可设置每完成指定小节自动升级，也可选择稳拍后手动晋级下一档。
        </p>

        {/* Speed Ladder Visual Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
          {ladderSteps.map((stepVal) => {
            const isDone = completedStages.includes(stepVal);
            const isCurrent = bpm === stepVal;
            return (
              <span
                key={stepVal}
                className={`tag ${
                  isCurrent ? 'tag-orange' : isDone ? 'tag-green' : ''
                }`}
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {stepVal} BPM
              </span>
            );
          })}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <label className="mixer-channel">
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>起始速度</span>
            <input
              type="number"
              min={40}
              max={180}
              value={progressive.startBpm}
              onChange={(e) =>
                setProgressive((p) => ({
                  ...p,
                  startBpm: Math.max(40, Math.min(180, Number(e.target.value) || 60)),
                }))
              }
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-medium)',
                borderRadius: 8,
                padding: '6px 8px',
                fontFamily: 'var(--font-mono)',
              }}
            />
          </label>

          <label className="mixer-channel">
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>每档递增 (+BPM)</span>
            <input
              type="number"
              min={1}
              max={20}
              value={progressive.stepBpm}
              onChange={(e) =>
                setProgressive((p) => ({
                  ...p,
                  stepBpm: Math.max(1, Math.min(20, Number(e.target.value) || 5)),
                }))
              }
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-medium)',
                borderRadius: 8,
                padding: '6px 8px',
                fontFamily: 'var(--font-mono)',
              }}
            />
          </label>

          <label className="mixer-channel">
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>目标速度</span>
            <input
              type="number"
              min={50}
              max={220}
              value={progressive.maxBpm}
              onChange={(e) =>
                setProgressive((p) => ({
                  ...p,
                  maxBpm: Math.max(p.startBpm, Math.min(220, Number(e.target.value) || 100)),
                }))
              }
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-medium)',
                borderRadius: 8,
                padding: '6px 8px',
                fontFamily: 'var(--font-mono)',
              }}
            />
          </label>

          <label className="mixer-channel">
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>升级间隔（小节）</span>
            <input
              type="number"
              min={2}
              max={16}
              value={progressive.barsPerStep}
              onChange={(e) =>
                setProgressive((p) => ({
                  ...p,
                  barsPerStep: Math.max(2, Math.min(16, Number(e.target.value) || 4)),
                }))
              }
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-medium)',
                borderRadius: 8,
                padding: '6px 8px',
                fontFamily: 'var(--font-mono)',
              }}
            />
          </label>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div className="seg-control">
            <button
              type="button"
              className={`seg-btn ${upgradeMode === 'auto-bars' ? 'active' : ''}`}
              onClick={() => setUpgradeMode('auto-bars')}
            >
              满 {progressive.barsPerStep} 小节自动提速
            </button>
            <button
              type="button"
              className={`seg-btn ${upgradeMode === 'manual-confirm' ? 'active' : ''}`}
              onClick={() => setUpgradeMode('manual-confirm')}
            >
              完成当前速度后手动晋级
            </button>
          </div>

          {progressive.enabled && upgradeMode === 'manual-confirm' && bpm < progressive.maxBpm && (
            <button type="button" className="btn btn-ice btn-sm" onClick={handleManualStepUp}>
              <ArrowUpRight size={14} />
              稳定通过，升至 {Math.min(progressive.maxBpm, bpm + progressive.stepBpm)} BPM
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
