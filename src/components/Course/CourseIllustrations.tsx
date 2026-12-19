import React, { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { drumEngine } from '../../audio/drumEngine';
import { DRUM_PIECES, DRUM_PIECE_MAP } from '../../data/drumPieces';
import type { CourseIllustration, DrumId } from '../../types/drum';

export const InteractiveKitAnatomy: React.FC = () => {
  const [selected, setSelected] = useState<DrumId>('snare');
  const [pulsing, setPulsing] = useState<DrumId | null>(null);

  const inspectPiece = (id: DrumId) => {
    setSelected(id);
    setPulsing(id);
    drumEngine.trigger(id, { velocity: 0.95 });
    window.setTimeout(() => setPulsing((curr) => (curr === id ? null : curr)), 220);
  };

  const piece = DRUM_PIECE_MAP[selected];

  const hotspots: { id: DrumId; cx: number; cy: number; r: number; label: string; isCymbal?: boolean }[] = [
    { id: 'crash', cx: 88, cy: 52, r: 34, label: '碎音镲', isCymbal: true },
    { id: 'hihat-open', cx: 48, cy: 112, r: 23, label: '开踩镲', isCymbal: true },
    { id: 'hihat-closed', cx: 82, cy: 148, r: 26, label: '闭踩镲', isCymbal: true },
    { id: 'high-tom', cx: 162, cy: 84, r: 29, label: '高通' },
    { id: 'mid-tom', cx: 232, cy: 84, r: 31, label: '中通' },
    { id: 'ride', cx: 314, cy: 62, r: 38, label: '叮叮镲', isCymbal: true },
    { id: 'snare', cx: 148, cy: 162, r: 35, label: '军鼓' },
    { id: 'kick', cx: 205, cy: 196, r: 36, label: '底鼓' },
    { id: 'floor-tom', cx: 288, cy: 158, r: 36, label: '地通' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div
        style={{
          background: 'radial-gradient(circle at 50% 45%, #1d222c 0%, #0d0f14 80%)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 14,
          padding: 10,
        }}
      >
        <svg viewBox="0 0 380 245" width="100%" style={{ display: 'block', maxHeight: 290 }}>
          {/* Subtle hardware lines */}
          <line x1="88" y1="52" x2="88" y2="230" stroke="#475569" strokeWidth="3" opacity="0.55" />
          <line x1="314" y1="62" x2="314" y2="230" stroke="#475569" strokeWidth="3" opacity="0.55" />
          <line x1="162" y1="84" x2="205" y2="196" stroke="#475569" strokeWidth="3" opacity="0.55" />
          <line x1="232" y1="84" x2="205" y2="196" stroke="#475569" strokeWidth="3" opacity="0.55" />

          {hotspots.map((spot) => {
            const isSel = selected === spot.id;
            const isPulse = pulsing === spot.id;
            const meta = DRUM_PIECE_MAP[spot.id];
            return (
              <g
                key={spot.id}
                onClick={() => inspectPiece(spot.id)}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  cx={spot.cx}
                  cy={spot.cy}
                  r={isPulse ? spot.r + 5 : spot.r}
                  fill={
                    spot.isCymbal
                      ? 'rgba(234, 179, 8, 0.24)'
                      : spot.id === 'kick'
                        ? 'rgba(249, 115, 22, 0.24)'
                        : 'rgba(226, 232, 240, 0.16)'
                  }
                  stroke={isSel ? '#f97316' : meta.accentColor}
                  strokeWidth={isSel ? 3 : 1.6}
                />
                {spot.isCymbal && (
                  <circle cx={spot.cx} cy={spot.cy} r={spot.r * 0.24} fill="rgba(250, 204, 21, 0.55)" />
                )}
                <text
                  x={spot.cx}
                  y={spot.cy + 4}
                  textAnchor="middle"
                  fill="#f8fafc"
                  fontSize="11"
                  fontWeight="700"
                >
                  {spot.label}
                </text>
              </g>
            );
          })}
        </svg>
        <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
          点击上方任意鼓件即可试听原声采样并查看作用解析
        </div>
      </div>

      {/* Selected Piece Inspector */}
      <div
        style={{
          background: 'var(--bg-inset)',
          border: '1px solid var(--border-medium)',
          borderRadius: 12,
          padding: 13,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div>
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
              {piece.nameZh}
            </span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 8 }}>
              {piece.nameEn}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => inspectPiece(piece.id)}
          >
            <Volume2 size={13} />
            试听音色
          </button>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <span className="tag tag-orange">{piece.pitchHint}</span>
          <span className="tag">{piece.category === 'cymbal' ? '金属镲片家族' : '鼓腔皮面家族'}</span>
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          <strong style={{ color: 'var(--text-primary)' }}>核心作用：</strong>
          {piece.roleSummary}
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          <strong style={{ color: 'var(--text-primary)' }}>声音特征：</strong>
          {piece.soundCharacter}
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          <strong style={{ color: 'var(--text-primary)' }}>敲击要点：</strong>
          {piece.playingTip}
        </div>
      </div>

      {/* Quick piece pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {DRUM_PIECES.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`btn btn-sm ${selected === p.id ? 'btn-ice' : 'btn-secondary'}`}
            onClick={() => inspectPiece(p.id)}
          >
            {p.nameZh}
          </button>
        ))}
      </div>
    </div>
  );
};

export const CourseIllustrationBlock: React.FC<{ illustration: CourseIllustration }> = ({
  illustration,
}) => {
  if (illustration.type === 'kit-anatomy') {
    return <InteractiveKitAnatomy />;
  }

  return (
    <div
      style={{
        background: 'var(--bg-inset)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 14,
        padding: 14,
      }}
    >
      {illustration.type === 'timeline' && (
        <svg viewBox="0 0 420 110" width="100%" style={{ display: 'block' }}>
          <line x1="24" y1="54" x2="396" y2="54" stroke="#334155" strokeWidth="3" />
          {[
            { x: 48, year: '1890s', text: '双鼓雏形' },
            { x: 150, year: '1909', text: '底鼓踏板' },
            { x: 256, year: '1926', text: '立式踩镲' },
            { x: 364, year: '现代', text: '五鼓/电鼓' },
          ].map((pt) => (
            <g key={pt.year}>
              <circle cx={pt.x} cy="54" r="8" fill="#f97316" />
              <text x={pt.x} y="32" textAnchor="middle" fill="#f8fafc" fontSize="12" fontWeight="700">
                {pt.year}
              </text>
              <text x={pt.x} y="82" textAnchor="middle" fill="#94a3b8" fontSize="11">
                {pt.text}
              </text>
            </g>
          ))}
        </svg>
      )}

      {illustration.type === 'acoustic-vs-edrum' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 12 }}>
          <div style={{ background: 'var(--bg-surface)', padding: 10, borderRadius: 10 }}>
            <div style={{ fontWeight: 700, color: 'var(--accent-orange)', marginBottom: 6 }}>
              原声架子鼓（真鼓）
            </div>
            <div style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              • 真实物理共鸣，细腻无延迟<br />
              • 音量大（95–110dB），需隔音环境<br />
              • 适合排练室、舞台演出
            </div>
          </div>
          <div style={{ background: 'var(--bg-surface)', padding: 10, borderRadius: 10 }}>
            <div style={{ fontWeight: 700, color: 'var(--accent-ice)', marginBottom: 6 }}>
              电子架子鼓（电鼓）
            </div>
            <div style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              • 戴耳机安静练习，不扰民<br />
              • 一键切换摇滚/爵士/流行音色<br />
              • 适合公寓零基础自学起步
            </div>
          </div>
        </div>
      )}

      {illustration.type === 'stick-anatomy' && (
        <svg viewBox="0 0 420 120" width="100%" style={{ display: 'block' }}>
          {/* Stick body */}
          <rect x="34" y="50" width="248" height="14" rx="7" fill="#d97706" />
          <polygon points="282,50 364,53 364,61 282,64" fill="#f59e0b" />
          <ellipse cx="374" cy="57" rx="13" ry="7" fill="#fde68a" />
          {/* Fulcrum marker */}
          <circle cx="136" cy="57" r="14" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="4 3" />
          <text x="58" y="34" fill="#94a3b8" fontSize="11" textAnchor="middle">棒尾 Butt</text>
          <text x="136" y="32" fill="#38bdf8" fontSize="11" fontWeight="700" textAnchor="middle">支点(1/3)</text>
          <text x="230" y="34" fill="#94a3b8" fontSize="11" textAnchor="middle">棒身 Shaft</text>
          <text x="322" y="34" fill="#94a3b8" fontSize="11" textAnchor="middle">棒肩 Shoulder</text>
          <text x="376" y="34" fill="#fde68a" fontSize="11" fontWeight="700" textAnchor="middle">棒头 Tip</text>
          <text x="210" y="96" fill="#cbd5e1" fontSize="11" textAnchor="middle">
            入门首选规格：美国胡桃木 5A（直径 ≈ 14.4mm · 长度 ≈ 406mm）
          </text>
        </svg>
      )}

      {illustration.type === 'rebound-arc' && (
        <svg viewBox="0 0 420 125" width="100%" style={{ display: 'block' }}>
          <line x1="40" y1="98" x2="380" y2="98" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
          <text x="210" y="116" fill="#94a3b8" fontSize="11" textAnchor="middle">军鼓鼓皮（弹性击打面）</text>
          <path d="M90 26 Q150 26 210 92" fill="none" stroke="#f97316" strokeWidth="3" strokeDasharray="5 4" />
          <path d="M210 92 Q270 26 330 26" fill="none" stroke="#38bdf8" strokeWidth="3" />
          <circle cx="210" cy="92" r="7" fill="#f97316" />
          <text x="112" y="20" fill="#fb923c" fontSize="11" fontWeight="700">1. 手腕顺势下落</text>
          <text x="308" y="20" fill="#38bdf8" fontSize="11" fontWeight="700" textAnchor="middle">2. 借鼓皮弹性自然回弹</text>
        </svg>
      )}

      {illustration.type === 'posture-guide' && (
        <svg viewBox="0 0 420 140" width="100%" style={{ display: 'block' }}>
          {/* Stool */}
          <rect x="85" y="92" width="54" height="10" rx="4" fill="#475569" />
          <line x1="112" y1="102" x2="112" y2="132" stroke="#64748b" strokeWidth="4" />
          {/* Spine & Torso */}
          <line x1="112" y1="30" x2="112" y2="92" stroke="#f8fafc" strokeWidth="6" strokeLinecap="round" />
          <circle cx="112" cy="18" r="10" fill="#cbd5e1" />
          {/* Thigh sloping down (>90 deg) */}
          <line x1="112" y1="92" x2="190" y2="104" stroke="#f97316" strokeWidth="6" strokeLinecap="round" />
          <line x1="190" y1="104" x2="205" y2="132" stroke="#f97316" strokeWidth="5" strokeLinecap="round" />
          {/* Arm & Stick */}
          <line x1="112" y1="44" x2="152" y2="78" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
          <line x1="152" y1="78" x2="215" y2="76" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
          <line x1="215" y1="76" x2="262" y2="82" stroke="#fde68a" strokeWidth="3" strokeLinecap="round" />
          {/* Snare */}
          <rect x="235" y="84" width="66" height="16" rx="4" fill="#334155" stroke="#94a3b8" />
          <text x="155" y="128" fill="#fb923c" fontSize="10" fontWeight="700">大腿微向下倾 (100°–110°)</text>
          <text x="315" y="55" fill="#cbd5e1" fontSize="11">• 脊柱挺直不耸肩</text>
          <text x="315" y="75" fill="#cbd5e1" fontSize="11">• 双肘自然下垂</text>
          <text x="315" y="95" fill="#cbd5e1" fontSize="11">• 军鼓略高于腰带</text>
        </svg>
      )}

      {illustration.type === 'foot-technique' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div style={{ background: 'var(--bg-surface)', padding: 11, borderRadius: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-ice)', marginBottom: 4 }}>
              落脚法（Heel-Down）
            </div>
            <p style={{ margin: '0 0 8px', fontSize: 12, color: 'var(--text-secondary)' }}>
              脚跟轻贴踏板底部，纯靠脚踝抬压发力。声音柔和清晰，适合轻音乐、爵士与脚踝耐力控制。
            </p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => drumEngine.trigger('kick', { velocity: 0.65 })}
            >
              <Volume2 size={12} /> 试听柔和底鼓
            </button>
          </div>
          <div style={{ background: 'var(--bg-surface)', padding: 11, borderRadius: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-orange)', marginBottom: 4 }}>
              垫脚法（Heel-Up）
            </div>
            <p style={{ margin: '0 0 8px', fontSize: 12, color: 'var(--text-secondary)' }}>
              脚跟微抬 2–4cm，借整条腿自然下沉发力。低频冲击饱满有力，是流行/摇滚主力脚法。
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => drumEngine.trigger('kick', { velocity: 1.05 })}
            >
              <Volume2 size={12} /> 试听饱满底鼓
            </button>
          </div>
        </div>
      )}

      <div style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', marginTop: 8 }}>
        {illustration.caption}
      </div>
    </div>
  );
};
