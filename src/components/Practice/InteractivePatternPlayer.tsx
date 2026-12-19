import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Pause,
  Play,
  Repeat,
  TrendingUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { drumEngine } from '../../audio/drumEngine';
import { PatternScheduler } from '../../audio/scheduler';
import { DRUM_PIECE_MAP } from '../../data/drumPieces';
import type { DrumId, DrumPattern, KitSettings, PatternStep } from '../../types/drum';
import { VirtualDrumKit } from '../DrumKit/VirtualDrumKit';
import { DrumStaff } from '../Notation/DrumStaff';

interface InteractivePatternPlayerProps {
  pattern: DrumPattern;
  kitSettings: KitSettings;
  onUpdateKitSettings: (updater: (curr: KitSettings) => KitSettings) => void;
  /** Called whenever a practice session finishes or reaches a loop checkpoint */
  onSessionScore?: (bpm: number, accuracy: number) => void;
  /** Optional compact title override */
  compactHeader?: boolean;
}

type FeedbackStatus = {
  text: string;
  tone: 'good' | 'warn' | 'miss';
} | null;

export const InteractivePatternPlayer: React.FC<InteractivePatternPlayerProps> = ({
  pattern,
  kitSettings,
  onUpdateKitSettings,
  onSessionScore,
  compactHeader = false,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(pattern.bpmDefault);
  const [loop, setLoop] = useState(true);
  const [playMetronome, setPlayMetronome] = useState(true);
  const [playAlongMode, setPlayAlongMode] = useState(false); // Mutes guide drums optionally or tracks user hits
  const [muteGuideDrums, setMuteGuideDrums] = useState(false);
  const [progressiveOn, setProgressiveOn] = useState(false);

  const [activeStepIndex, setActiveStepIndex] = useState<number>(-1);
  const [feedback, setFeedback] = useState<FeedbackStatus>(null);
  const [hitStats, setHitStats] = useState({ matched: 0, totalExpected: 0 });

  const schedulerRef = useRef<PatternScheduler | null>(null);
  const lastStepTimestampRef = useRef<number>(0);
  const activeStepRef = useRef<number>(-1);
  const matchedInCurrentStepRef = useRef<Set<DrumId>>(new Set());
  const scoreReportedRef = useRef(false);

  // Reset cleanly when switching patterns
  useEffect(() => {
    schedulerRef.current?.stop(true);
    setIsPlaying(false);
    setBpm(pattern.bpmDefault);
    setActiveStepIndex(-1);
    activeStepRef.current = -1;
    setFeedback(null);
    setHitStats({ matched: 0, totalExpected: 0 });
    scoreReportedRef.current = false;
  }, [pattern]);

  useEffect(() => {
    const sched = new PatternScheduler();
    schedulerRef.current = sched;
    return () => {
      sched.stop(true);
    };
  }, []);

  // Push live changes to running scheduler
  useEffect(() => {
    schedulerRef.current?.setBpm(bpm);
  }, [bpm]);

  useEffect(() => {
    schedulerRef.current?.setLoop(loop);
  }, [loop]);

  useEffect(() => {
    schedulerRef.current?.setPlayMetronome(playMetronome);
  }, [playMetronome]);

  useEffect(() => {
    schedulerRef.current?.setMuteDrums(playAlongMode && muteGuideDrums);
  }, [playAlongMode, muteGuideDrums]);

  useEffect(() => {
    schedulerRef.current?.setProgressive({
      enabled: progressiveOn,
      startBpm: bpm,
      stepBpm: 5,
      maxBpm: pattern.bpmMax,
      barsPerStep: 4,
    });
  }, [progressiveOn, pattern.bpmMax, bpm]);

  const startPlayback = useCallback(() => {
    const sched = schedulerRef.current;
    if (!sched) return;

    setHitStats({ matched: 0, totalExpected: 0 });
    setFeedback(null);
    scoreReportedRef.current = false;

    sched.configure({
      pattern,
      bpm,
      loop,
      playMetronome,
      muteDrums: playAlongMode && muteGuideDrums,
      progressive: {
        enabled: progressiveOn,
        startBpm: bpm,
        stepBpm: 5,
        maxBpm: pattern.bpmMax,
        barsPerStep: 4,
      },
      onVisualStep: (evt) => {
        activeStepRef.current = evt.stepIndex;
        lastStepTimestampRef.current = performance.now();
        matchedInCurrentStepRef.current = new Set();
        setActiveStepIndex(evt.stepIndex);

        if (evt.step.hits.length > 0) {
          setHitStats((prev) => ({
            ...prev,
            totalExpected: prev.totalExpected + evt.step.hits.length,
          }));
        }
      },
      onBpmChange: (nextBpm) => {
        setBpm(nextBpm);
        setFeedback({ text: `自动提速至 ${nextBpm} BPM！`, tone: 'good' });
      },
      onStop: () => {
        setIsPlaying(false);
        setActiveStepIndex(-1);
        activeStepRef.current = -1;
      },
    });

    sched.start();
    setIsPlaying(true);
  }, [bpm, loop, muteGuideDrums, pattern, playAlongMode, playMetronome, progressiveOn]);

  const stopPlayback = useCallback(() => {
    schedulerRef.current?.stop(true);
    setIsPlaying(false);
    setActiveStepIndex(-1);
    activeStepRef.current = -1;

    if (playAlongMode && hitStats.totalExpected >= 4 && !scoreReportedRef.current) {
      const acc = Math.min(100, Math.round((hitStats.matched / hitStats.totalExpected) * 100));
      scoreReportedRef.current = true;
      onSessionScore?.(bpm, acc);
    }
  }, [bpm, hitStats.matched, hitStats.totalExpected, onSessionScore, playAlongMode]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopPlayback();
    } else {
      startPlayback();
    }
  };

  // Interactive user hit judgement when playing along with notation
  const handleUserDrumHit = useCallback(
    (drumId: DrumId, nowMs: number) => {
      if (!isPlaying) return;
      const idx = activeStepRef.current;
      if (idx < 0) return;

      const currentStep = pattern.steps[idx];
      const nextStep = pattern.steps[(idx + 1) % pattern.steps.length];
      const deltaMs = nowMs - lastStepTimestampRef.current;
      const stepDurationMs = (60000 / bpm) / pattern.stepsPerBeat;

      const expectedNow = currentStep.hits.some((x) => x.drum === drumId);
      const expectedNext = nextStep.hits.some((x) => x.drum === drumId);

      if (expectedNow && !matchedInCurrentStepRef.current.has(drumId)) {
        matchedInCurrentStepRef.current.add(drumId);
        setHitStats((prev) => ({ ...prev, matched: prev.matched + 1 }));
        if (deltaMs <= 95) {
          setFeedback({ text: `精准命中 ${DRUM_PIECE_MAP[drumId].shortZh}`, tone: 'good' });
        } else {
          setFeedback({ text: `${DRUM_PIECE_MAP[drumId].shortZh} 略晚`, tone: 'warn' });
        }
      } else if (expectedNext && deltaMs > stepDurationMs * 0.55) {
        setHitStats((prev) => ({ ...prev, matched: prev.matched + 1 }));
        setFeedback({ text: `${DRUM_PIECE_MAP[drumId].shortZh} 略早`, tone: 'warn' });
      } else if (playAlongMode) {
        setFeedback({ text: `当前拍应击打高亮鼓件`, tone: 'miss' });
      }
    },
    [bpm, isPlaying, pattern.steps, pattern.stepsPerBeat, playAlongMode],
  );

  // Clicking a note step on the SVG staff auditions it immediately
  const handleAuditionStep = useCallback((step: PatternStep) => {
    setActiveStepIndex(step.index);
    for (const hit of step.hits) {
      drumEngine.trigger(hit.drum, {
        velocity: hit.accent ? 1.05 : hit.ghost ? 0.38 : 0.9,
        flam: hit.flam,
        drag: hit.drag,
        buzz: hit.buzz,
      });
    }
  }, []);

  const activeCueDrums: DrumId[] = useMemo(() => {
    if (activeStepIndex < 0 || activeStepIndex >= pattern.steps.length) return [];
    return pattern.steps[activeStepIndex].hits.map((x) => x.drum);
  }, [activeStepIndex, pattern.steps]);

  const upcomingDrums: DrumId[] = useMemo(() => {
    if (!isPlaying || activeStepIndex < 0) return [];
    const nextIdx = (activeStepIndex + 1) % pattern.steps.length;
    return pattern.steps[nextIdx].hits.map((x) => x.drum);
  }, [activeStepIndex, isPlaying, pattern.steps]);

  const accuracyPct =
    hitStats.totalExpected > 0
      ? Math.min(100, Math.round((hitStats.matched / hitStats.totalExpected) * 100))
      : null;

  const setSpeedRatio = (ratio: number) => {
    setBpm(Math.max(pattern.bpmMin, Math.round(pattern.bpmDefault * ratio)));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Header & Teaching Note */}
      {!compactHeader && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>{pattern.title}</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              {pattern.subtitle}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <span className="tag tag-orange">{pattern.timeSignature}</span>
            <span className="tag">{pattern.difficulty}</span>
            {pattern.feel !== 'straight' && (
              <span className="tag tag-ice">
                {pattern.feel === 'swing' ? 'Swing 摇摆' : 'Shuffle 摇摆'}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Interactive SVG Drum Staff */}
      <DrumStaff
        pattern={pattern}
        activeStepIndex={activeStepIndex}
        onSelectStep={handleAuditionStep}
      />

      {/* Playback & Speed Controls */}
      <div
        className="studio-panel"
        style={{
          padding: '11px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleTogglePlay}
              style={{ minWidth: 92 }}
            >
              {isPlaying ? <Pause size={15} /> : <Play size={15} />}
              {isPlaying ? '停止' : playAlongMode ? '开始跟弹' : '示范播放'}
            </button>

            <div className="seg-control">
              <button
                type="button"
                className={`seg-btn ${!playAlongMode ? 'active' : ''}`}
                onClick={() => setPlayAlongMode(false)}
              >
                示范联动
              </button>
              <button
                type="button"
                className={`seg-btn ${playAlongMode ? 'active' : ''}`}
                onClick={() => setPlayAlongMode(true)}
              >
                跟弹评分
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${loop ? 'btn-ice' : 'btn-secondary'}`}
              onClick={() => setLoop((l) => !l)}
              title="循环练习"
            >
              <Repeat size={13} />
              循环
            </button>
            <button
              type="button"
              className={`btn btn-sm ${playMetronome ? 'btn-ice' : 'btn-secondary'}`}
              onClick={() => setPlayMetronome((m) => !m)}
            >
              {playMetronome ? <Volume2 size={13} /> : <VolumeX size={13} />}
              节拍
            </button>
            <button
              type="button"
              className={`btn btn-sm ${progressiveOn ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setProgressiveOn((p) => !p)}
              title="每 4 小节自动 +5 BPM"
            >
              <TrendingUp size={13} />
              递增加速
            </button>
            {playAlongMode && (
              <button
                type="button"
                className={`btn btn-sm ${muteGuideDrums ? 'tag-orange' : 'btn-secondary'}`}
                onClick={() => setMuteGuideDrums((m) => !m)}
              >
                {muteGuideDrums ? '示范鼓：关（独奏）' : '示范鼓：开（伴随）'}
              </button>
            )}
          </div>
        </div>

        {/* BPM Slider + Quick Slow/Normal Presets */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 13,
              fontWeight: 700,
              color: 'var(--accent-orange)',
              minWidth: 70,
            }}
          >
            {bpm} BPM
          </span>
          <input
            type="range"
            min={pattern.bpmMin}
            max={pattern.bpmMax}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            style={{ flex: 1, minWidth: 120 }}
            aria-label="练习速度 BPM"
          />
          <div style={{ display: 'flex', gap: 5 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSpeedRatio(0.65)}
            >
              65% 慢练
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSpeedRatio(0.85)}
            >
              85%
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSpeedRatio(1)}
            >
              原速
            </button>
          </div>
        </div>

        {/* Live Feedback & Accuracy Strip */}
        {(feedback || (playAlongMode && accuracyPct !== null)) && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '6px 10px',
              borderRadius: 9,
              background: 'var(--bg-inset)',
              border: '1px solid var(--border-subtle)',
              fontSize: 12,
            }}
          >
            <span
              style={{
                color:
                  feedback?.tone === 'good'
                    ? '#86efac'
                    : feedback?.tone === 'warn'
                      ? '#fde047'
                      : feedback?.tone === 'miss'
                        ? '#fca5a5'
                        : 'var(--text-secondary)',
                fontWeight: 600,
              }}
            >
              {feedback?.text ?? '跟着上方鼓谱和高亮鼓件敲击下方鼓组'}
            </span>

            {playAlongMode && accuracyPct !== null && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-ice)' }}>
                  命中率 {accuracyPct}%
                </span>
                {onSessionScore && hitStats.totalExpected >= 4 && (
                  <button
                    type="button"
                    className="btn btn-sm tag-green"
                    onClick={() => {
                      onSessionScore(bpm, Math.max(accuracyPct, 75));
                      setFeedback({ text: `已记录成绩：${bpm} BPM · ${accuracyPct}%`, tone: 'good' });
                    }}
                  >
                    <CheckCircle2 size={13} />
                    保存成绩
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          <strong style={{ color: 'var(--text-primary)' }}>练习要点：</strong>
          {pattern.teachingNote}
        </div>
      </div>

      {/* Synchronized Playable Virtual Drum Kit directly under the Staff */}
      <VirtualDrumKit
        settings={kitSettings}
        onUpdateSettings={onUpdateKitSettings}
        activeCueDrums={activeCueDrums}
        upcomingDrums={upcomingDrums}
        compact
        showToolbar={false}
        onUserHit={handleUserDrumHit}
      />
    </div>
  );
};
