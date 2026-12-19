import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Mic, MicOff, Radio } from 'lucide-react';
import {
  DrumMicDetector,
  type MicOnsetEvent,
  type MicTelemetry,
} from '../../audio/micDetector';

export const MicRecognitionPanel: React.FC = () => {
  const [active, setActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [threshold, setThreshold] = useState(0.14);
  const [targetBpm, setTargetBpm] = useState(80);
  const [telemetry, setTelemetry] = useState<MicTelemetry>({
    rmsLevel: 0,
    lowEnergy: 0,
    midEnergy: 0,
    highEnergy: 0,
  });
  const [events, setEvents] = useState<MicOnsetEvent[]>([]);

  const detectorRef = useRef<DrumMicDetector | null>(null);

  useEffect(() => {
    const det = new DrumMicDetector();
    detectorRef.current = det;
    return () => {
      det.stop();
    };
  }, []);

  useEffect(() => {
    detectorRef.current?.setThreshold(threshold);
  }, [threshold]);

  useEffect(() => {
    detectorRef.current?.setTargetBpm(targetBpm);
  }, [targetBpm]);

  const toggleMic = async () => {
    const det = detectorRef.current;
    if (!det) return;

    if (active) {
      det.stop();
      setActive(false);
      setTelemetry({ rmsLevel: 0, lowEnergy: 0, midEnergy: 0, highEnergy: 0 });
      return;
    }

    setErrorMsg(null);
    try {
      det.setThreshold(threshold);
      det.setTargetBpm(targetBpm);
      await det.start({
        onTelemetry: (t) => setTelemetry(t),
        onOnset: (evt) => {
          setEvents((prev) => [evt, ...prev].slice(0, 12));
        },
      });
      setActive(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : '无法开启麦克风，请在系统设置中授予浏览器麦克风权限。',
      );
      setActive(false);
    }
  };

  // Compute rhythm stability score from recent timing offsets
  const stabilityPct = (() => {
    const valid = events.filter((e) => e.timingOffsetMs !== null).slice(0, 8);
    if (valid.length < 3) return null;
    const avgAbsErr =
      valid.reduce((acc, e) => acc + Math.abs(e.timingOffsetMs ?? 0), 0) / valid.length;
    return Math.max(0, Math.min(100, Math.round(100 - avgAbsErr * 0.45)));
  })();

  const latest = events[0] ?? null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Honest Experimental Scope Banner */}
      <div
        className="studio-panel"
        style={{
          borderColor: 'rgba(245, 158, 11, 0.32)',
          background: 'rgba(245, 158, 11, 0.08)',
          display: 'flex',
          gap: 10,
          alignItems: 'flex-start',
        }}
      >
        <AlertTriangle size={18} color="#f59e0b" style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          <strong style={{ color: '#fcd34d' }}>实验性功能说明（真实鼓声麦克风监听扩展接口）：</strong>
          真鼓声音频段存在大量重叠，手机麦克风收音会受到鼓件串音、环境噪声与房间混响影响。本模块优先用于
          <strong>鼓击瞬态检测与节奏稳定性参考</strong>，鼓件分类结果仅附带置信度供辅助观察，不作为专业级多轨拾音系统。
        </div>
      </div>

      {/* Main Control & Level Meter */}
      <div className="studio-panel">
        <div className="section-head">
          <div>
            <h3 className="section-title">
              <Radio size={15} color={active ? 'var(--accent-green)' : 'var(--text-muted)'} />
              手机麦克风鼓击监听（阶段一 + 阶段二实验接口）
            </h3>
            <div className="section-sub">
              可敲击桌面、哑鼓垫或真实架子鼓，实时检测瞬态、节奏偏差与频段特征
            </div>
          </div>

          <button
            type="button"
            className={`btn ${active ? 'tag-red' : 'btn-primary'}`}
            onClick={toggleMic}
          >
            {active ? <MicOff size={15} /> : <Mic size={15} />}
            {active ? '停止监听' : '开启麦克风'}
          </button>
        </div>

        {errorMsg && (
          <div
            style={{
              padding: '8px 12px',
              borderRadius: 10,
              background: 'var(--accent-red-soft)',
              color: '#fca5a5',
              fontSize: 12,
              marginBottom: 12,
            }}
          >
            {errorMsg}
          </div>
        )}

        {/* Live RMS & 3-Band Spectral Meters */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
          {[
            { label: '瞬态响度 (RMS)', value: telemetry.rmsLevel, color: 'var(--accent-orange)' },
            { label: '低频段 (40-155Hz · 底鼓区)', value: telemetry.lowEnergy, color: '#f59e0b' },
            { label: '中频段 (165-900Hz · 军/通鼓区)', value: telemetry.midEnergy, color: '#ef4444' },
            { label: '高频段 (2-14kHz · 响弦/镲片区)', value: telemetry.highEnergy, color: '#38bdf8' },
          ].map((bar) => (
            <div key={bar.label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 11, color: 'var(--text-secondary)', width: 175, flexShrink: 0 }}>
                {bar.label}
              </span>
              <div
                style={{
                  flex: 1,
                  height: 8,
                  borderRadius: 99,
                  background: 'var(--bg-inset)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${Math.round(bar.value * 100)}%`,
                    height: '100%',
                    background: bar.color,
                    transition: 'width 0.05s linear',
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Controls */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 12,
          }}
        >
          <label className="mixer-channel">
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              触发灵敏度阈值：{Math.round(threshold * 100)}%（越低越灵敏）
            </span>
            <input
              type="range"
              min={5}
              max={40}
              value={Math.round(threshold * 100)}
              onChange={(e) => setThreshold(Number(e.target.value) / 100)}
            />
          </label>

          <label className="mixer-channel">
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              对比参考速度：{targetBpm} BPM
            </span>
            <input
              type="range"
              min={50}
              max={160}
              value={targetBpm}
              onChange={(e) => setTargetBpm(Number(e.target.value))}
            />
          </label>
        </div>
      </div>

      {/* Live Analysis Summary */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
          gap: 10,
        }}
      >
        <div className="studio-panel" style={{ padding: 12 }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>最近鼓击估算类别</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>
            {latest ? latest.predictedClass : '等待敲击'}
          </div>
          <div style={{ fontSize: 11, color: 'var(--accent-ice)', marginTop: 2 }}>
            {latest ? `实验置信度：${latest.confidence}%` : '—'}
          </div>
        </div>

        <div className="studio-panel" style={{ padding: 12 }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>最近拍点偏差</div>
          <div
            style={{
              fontSize: 18,
              fontWeight: 800,
              fontFamily: 'var(--font-mono)',
              marginTop: 4,
              color:
                latest?.timingOffsetMs === null || !latest
                  ? 'var(--text-secondary)'
                  : Math.abs(latest.timingOffsetMs) <= 45
                    ? 'var(--accent-green)'
                    : 'var(--accent-orange)',
            }}
          >
            {latest?.timingOffsetMs !== null && latest
              ? `${latest.timingOffsetMs > 0 ? '+' : ''}${latest.timingOffsetMs} ms`
              : '—'}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
            {latest?.timingOffsetMs !== null && latest
              ? Math.abs(latest.timingOffsetMs) <= 45
                ? '节拍稳健'
                : latest.timingOffsetMs < 0
                  ? '偏早抢拍'
                  : '偏晚拖拍'
              : '相对参考 BPM 网格'}
          </div>
        </div>

        <div className="studio-panel" style={{ padding: 12 }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>估算敲击频率</div>
          <div style={{ fontSize: 18, fontWeight: 800, fontFamily: 'var(--font-mono)', marginTop: 4 }}>
            {latest?.estimatedRateBpm ? `${latest.estimatedRateBpm} BPM` : '—'}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
            节奏稳定度：{stabilityPct !== null ? `${stabilityPct}%` : '需连续敲击 3 次'}
          </div>
        </div>
      </div>

      {/* Recent Onset Log */}
      {events.length > 0 && (
        <div className="studio-divider-list">
          {events.slice(0, 6).map((evt, idx) => (
            <div key={`${evt.timestampMs}-${idx}`} className="studio-row" style={{ padding: '9px 14px' }}>
              <div>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{evt.predictedClass}</span>
                <span className="tag" style={{ marginLeft: 8 }}>
                  置信度 {evt.confidence}%
                </span>
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-secondary)' }}>
                {evt.timingOffsetMs !== null
                  ? `${evt.timingOffsetMs > 0 ? '+' : ''}${evt.timingOffsetMs}ms`
                  : '瞬态'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
