import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, ChevronLeft, Flame } from 'lucide-react';
import { InteractivePatternPlayer } from '../components/Practice/InteractivePatternPlayer';
import { RUDIMENT_LESSONS } from '../data/rudimentsData';
import type { KitSettings, RudimentRecord } from '../types/drum';

interface RudimentsViewProps {
  initialRudimentId?: string;
  kitSettings: KitSettings;
  onUpdateKitSettings: (updater: (curr: KitSettings) => KitSettings) => void;
  records: Record<string, RudimentRecord>;
  onSaveSession: (rudimentId: string, bpm: number, accuracy: number) => void;
  onBack: () => void;
}

export const RudimentsView: React.FC<RudimentsViewProps> = ({
  initialRudimentId,
  kitSettings,
  onUpdateKitSettings,
  records,
  onSaveSession,
  onBack,
}) => {
  const [stageFilter, setStageFilter] = useState<1 | 2>(() => {
    const found = RUDIMENT_LESSONS.find((r) => r.id === initialRudimentId);
    return found?.stage ?? 1;
  });
  const [selectedId, setSelectedId] = useState<string>(
    initialRudimentId ?? RUDIMENT_LESSONS[0].id,
  );

  const filtered = useMemo(
    () => RUDIMENT_LESSONS.filter((r) => r.stage === stageFilter),
    [stageFilter],
  );

  const current = useMemo(
    () => RUDIMENT_LESSONS.find((r) => r.id === selectedId) ?? filtered[0],
    [filtered, selectedId],
  );

  const rec = records[current.id];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="subpage-bar">
        <button type="button" className="back-btn" onClick={onBack}>
          <ChevronLeft size={16} />
          返回学习中心
        </button>

        <div className="seg-control">
          <button
            type="button"
            className={`seg-btn ${stageFilter === 1 ? 'active' : ''}`}
            onClick={() => {
              setStageFilter(1);
              setSelectedId(RUDIMENT_LESSONS.find((r) => r.stage === 1)!.id);
            }}
          >
            第一阶段（核心 5 项）
          </button>
          <button
            type="button"
            className={`seg-btn ${stageFilter === 2 ? 'active' : ''}`}
            onClick={() => {
              setStageFilter(2);
              setSelectedId(RUDIMENT_LESSONS.find((r) => r.stage === 2)!.id);
            }}
          >
            第二阶段（装饰滚奏 5 项）
          </button>
        </div>
      </div>

      {/* Rudiment Selector Strip */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
        {filtered.map((item) => {
          const isActive = item.id === current.id;
          const itemRec = records[item.id];
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              style={{
                flexShrink: 0,
                padding: '9px 12px',
                borderRadius: 12,
                textAlign: 'left',
                border: isActive
                  ? '1.5px solid var(--accent-orange)'
                  : '1px solid var(--border-subtle)',
                background: isActive ? 'var(--accent-orange-soft)' : 'var(--bg-elevated)',
                minWidth: 148,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                  {item.nameZh}
                </span>
                {itemRec && <CheckCircle2 size={13} color="var(--accent-green)" />}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                {item.nameEn}
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11,
                  color: 'var(--accent-ice)',
                  marginTop: 4,
                }}
              >
                {itemRec ? `最高 ${itemRec.bestBpm} BPM` : `目标 ${item.targetBpm} BPM`}
              </div>
            </button>
          );
        })}
      </div>

      {/* Sticking Tape & Technique Header */}
      <div className="studio-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{current.nameZh}</h2>
              <span className="tag tag-orange">{current.nameEn}</span>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
              {current.description}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <div
              style={{
                padding: '6px 10px',
                borderRadius: 10,
                background: 'var(--bg-inset)',
                border: '1px solid var(--border-subtle)',
                fontSize: 11,
              }}
            >
              <div style={{ color: 'var(--text-muted)' }}>目标速度</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700 }}>
                {current.targetBpm} BPM
              </div>
            </div>
            {rec && (
              <div
                style={{
                  padding: '6px 10px',
                  borderRadius: 10,
                  background: 'var(--accent-green-soft)',
                  border: '1px solid rgba(34,197,94,0.3)',
                  fontSize: 11,
                }}
              >
                <div style={{ color: '#86efac' }}>个人最佳</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700 }}>
                  {rec.bestBpm} BPM
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Visual Color-Coded R / L Sticking Tape */}
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
            左右手顺序图谱（橙色 = 右手 R · 冰蓝 = 左手 L · &gt; = 重音）
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {current.stickingPattern.map((token, idx) => {
              const isRight = token.includes('R') || token.startsWith('r');
              const isAccent = current.accentIndices?.includes(idx);
              return (
                <div
                  key={`${token}-${idx}`}
                  style={{
                    minWidth: 38,
                    height: 38,
                    padding: '0 8px',
                    borderRadius: 9,
                    border: isAccent
                      ? `2px solid ${isRight ? 'var(--accent-orange)' : 'var(--accent-ice)'}`
                      : '1px solid var(--border-subtle)',
                    background: isRight
                      ? 'rgba(249, 115, 22, 0.16)'
                      : 'rgba(56, 189, 248, 0.15)',
                    color: isRight ? '#fdba74' : '#7dd3fc',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 14,
                    fontWeight: 800,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {token}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Notation + Playable Kit Player */}
      <InteractivePatternPlayer
        pattern={current.pattern}
        kitSettings={kitSettings}
        onUpdateKitSettings={onUpdateKitSettings}
        compactHeader
        onSessionScore={(bpm, accuracy) => onSaveSession(current.id, bpm, accuracy)}
      />

      {/* Technique Points & Common Mistakes */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 12,
        }}
      >
        <div className="studio-panel">
          <div className="section-title" style={{ marginBottom: 8 }}>
            <Award size={15} color="var(--accent-green)" />
            正确发力与动作要点
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            {current.techniquePoints.map((pt) => (
              <li key={pt}>{pt}</li>
            ))}
          </ul>
        </div>

        <div className="studio-panel">
          <div className="section-title" style={{ marginBottom: 8 }}>
            <Flame size={15} color="var(--accent-red)" />
            初学者常见误区
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            {current.commonMistakes.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
