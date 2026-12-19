import React from 'react';
import { DRUM_PIECE_MAP } from '../../data/drumPieces';
import type { DrumPattern, PatternHit, PatternStep } from '../../types/drum';

interface DrumStaffProps {
  pattern: DrumPattern;
  activeStepIndex: number;
  onSelectStep?: (step: PatternStep) => void;
  showSticking?: boolean;
  showCountLabels?: boolean;
}

const STAFF_TOP = 38;
const SLOT_STEP = 8.5; // Half-space vertical unit (5 lines at slots 2, 4, 6, 8, 10)
const STAFF_LINE_SLOTS = [2, 4, 6, 8, 10];

function yForSlot(slot: number): number {
  return STAFF_TOP + slot * SLOT_STEP;
}

function handColor(hand?: string): string {
  if (hand === 'R') return '#fb923c';
  if (hand === 'L') return '#38bdf8';
  if (hand === 'RF') return '#f59e0b';
  if (hand === 'LF') return '#7dd3fc';
  return '#94a3b8';
}

export const DrumStaff: React.FC<DrumStaffProps> = ({
  pattern,
  activeStepIndex,
  onSelectStep,
  showSticking = true,
  showCountLabels = true,
}) => {
  const stepCount = pattern.steps.length;
  const leftPad = 68;
  const rightPad = 24;
  const stepGap = stepCount > 12 ? 38 : stepCount > 8 ? 48 : 58;
  const svgWidth = Math.max(360, leftPad + stepCount * stepGap + rightPad);
  const svgHeight = showSticking ? 174 : 150;

  const [sigTop, sigBottom] = pattern.timeSignature.split('/');
  const stepsPerBeat = pattern.stepsPerBeat;

  const renderNoteHead = (hit: PatternHit, cx: number, cy: number, isActive: boolean) => {
    const meta = DRUM_PIECE_MAP[hit.drum];
    const strokeColor = isActive ? '#ffffff' : meta.accentColor;
    const fillColor = isActive ? '#f97316' : meta.accentColor;

    if (meta.noteHead === 'crash-x') {
      return (
        <g key={`${hit.drum}-${cy}`}>
          <circle
            cx={cx}
            cy={cy}
            r={7.5}
            fill="none"
            stroke={strokeColor}
            strokeWidth={isActive ? 2 : 1.4}
          />
          <line x1={cx - 4.5} y1={cy - 4.5} x2={cx + 4.5} y2={cy + 4.5} stroke={strokeColor} strokeWidth={2} />
          <line x1={cx + 4.5} y1={cy - 4.5} x2={cx - 4.5} y2={cy + 4.5} stroke={strokeColor} strokeWidth={2} />
          {/* Ledger line for crash above staff */}
          <line x1={cx - 9} y1={cy} x2={cx + 9} y2={cy} stroke="rgba(148,163,184,0.45)" strokeWidth={1.1} />
        </g>
      );
    }

    if (meta.noteHead === 'x' || meta.noteHead === 'open-x') {
      return (
        <g key={`${hit.drum}-${cy}`}>
          {meta.noteHead === 'open-x' && (
            <circle
              cx={cx}
              cy={cy - 13}
              r={3.8}
              fill="none"
              stroke={isActive ? '#ffffff' : '#38bdf8'}
              strokeWidth={1.6}
            />
          )}
          <line x1={cx - 4.8} y1={cy - 4.8} x2={cx + 4.8} y2={cy + 4.8} stroke={strokeColor} strokeWidth={2} />
          <line x1={cx + 4.8} y1={cy - 4.8} x2={cx - 4.8} y2={cy + 4.8} stroke={strokeColor} strokeWidth={2} />
        </g>
      );
    }

    return (
      <g key={`${hit.drum}-${cy}`}>
        {hit.ghost && (
          <>
            <text x={cx - 10} y={cy + 4} fill="#94a3b8" fontSize="11" fontWeight="700">
              (
            </text>
            <text x={cx + 6.5} y={cy + 4} fill="#94a3b8" fontSize="11" fontWeight="700">
              )
            </text>
          </>
        )}
        {hit.flam && (
          <circle cx={cx - 9} cy={cy + 1} r={2.8} fill="#94a3b8" />
        )}
        {hit.drag && (
          <>
            <circle cx={cx - 12} cy={cy + 1} r={2.3} fill="#94a3b8" />
            <circle cx={cx - 7.5} cy={cy + 1} r={2.3} fill="#94a3b8" />
          </>
        )}
        <ellipse
          cx={cx}
          cy={cy}
          rx={hit.ghost ? 4.4 : 5.6}
          ry={hit.ghost ? 3.4 : 4.2}
          transform={`rotate(-18 ${cx} ${cy})`}
          fill={fillColor}
          stroke={isActive ? '#fff' : 'none'}
          strokeWidth={isActive ? 1.2 : 0}
        />
        {hit.buzz && (
          <text x={cx + 6} y={cy - 6} fill="#f59e0b" fontSize="10" fontWeight="800">
            z
          </text>
        )}
      </g>
    );
  };

  // Beam groups per beat for 8th/16th/triplet readability
  const beatGroups: { startX: number; endX: number; hasNotes: boolean }[] = [];
  if (stepsPerBeat >= 2) {
    for (let s = 0; s < stepCount; s += stepsPerBeat) {
      const slice = pattern.steps.slice(s, Math.min(stepCount, s + stepsPerBeat));
      const voicedIndices = slice
        .map((st, offset) => (st.hits.length > 0 ? s + offset : -1))
        .filter((v) => v >= 0);
      if (voicedIndices.length >= 2) {
        const firstIdx = voicedIndices[0];
        const lastIdx = voicedIndices[voicedIndices.length - 1];
        beatGroups.push({
          startX: leftPad + firstIdx * stepGap + 5,
          endX: leftPad + lastIdx * stepGap + 5,
          hasNotes: true,
        });
      }
    }
  }

  return (
    <div
      style={{
        width: '100%',
        overflowX: 'auto',
        background: 'var(--bg-inset)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 14,
        padding: '8px 6px 4px',
        WebkitOverflowScrolling: 'touch',
      }}
    >
      <svg
        width="100%"
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        style={{ minWidth: Math.min(svgWidth, 560), display: 'block' }}
        role="img"
        aria-label={`鼓谱：${pattern.title}`}
      >
        {/* 5 Staff Lines */}
        {STAFF_LINE_SLOTS.map((slot) => (
          <line
            key={slot}
            x1={14}
            y1={yForSlot(slot)}
            x2={svgWidth - 12}
            y2={yForSlot(slot)}
            stroke="rgba(148, 163, 184, 0.34)"
            strokeWidth={1.1}
          />
        ))}

        {/* Percussion Clef (Two Vertical Bars) */}
        <rect x={22} y={yForSlot(4)} width={4} height={yForSlot(8) - yForSlot(4)} rx={1} fill="#cbd5e1" />
        <rect x={29} y={yForSlot(4)} width={4} height={yForSlot(8) - yForSlot(4)} rx={1} fill="#cbd5e1" />

        {/* Time Signature */}
        <text
          x={47}
          y={yForSlot(5) + 4}
          textAnchor="middle"
          fill="#f1f5f9"
          fontSize="16"
          fontWeight="800"
          fontFamily="var(--font-mono)"
        >
          {sigTop}
        </text>
        <text
          x={47}
          y={yForSlot(9) + 3}
          textAnchor="middle"
          fill="#f1f5f9"
          fontSize="16"
          fontWeight="800"
          fontFamily="var(--font-mono)"
        >
          {sigBottom}
        </text>

        {/* Closing Barline */}
        <line
          x1={svgWidth - 16}
          y1={yForSlot(2)}
          x2={svgWidth - 16}
          y2={yForSlot(10)}
          stroke="rgba(203, 213, 225, 0.5)"
          strokeWidth={1.4}
        />
        <line
          x1={svgWidth - 11}
          y1={yForSlot(2)}
          x2={svgWidth - 11}
          y2={yForSlot(10)}
          stroke="#cbd5e1"
          strokeWidth={3.2}
        />

        {/* Top Beams for 8th / 16th / Triplet */}
        {beatGroups.map((bg, i) => (
          <g key={`beam-${i}`}>
            <line
              x1={bg.startX}
              y1={17}
              x2={bg.endX}
              y2={17}
              stroke="rgba(226, 232, 240, 0.72)"
              strokeWidth={3.2}
              strokeLinecap="round"
            />
            {stepsPerBeat === 4 && (
              <line
                x1={bg.startX}
                y1={22.5}
                x2={bg.endX}
                y2={22.5}
                stroke="rgba(226, 232, 240, 0.65)"
                strokeWidth={2.4}
                strokeLinecap="round"
              />
            )}
            {stepsPerBeat === 3 && (
              <text
                x={(bg.startX + bg.endX) / 2}
                y={13}
                textAnchor="middle"
                fill="#38bdf8"
                fontSize="10"
                fontWeight="800"
              >
                3
              </text>
            )}
          </g>
        ))}

        {/* Steps & Noteheads */}
        {pattern.steps.map((step, idx) => {
          const cx = leftPad + idx * stepGap;
          const isActive = idx === activeStepIndex;
          const isBeatBoundary = idx > 0 && idx % stepsPerBeat === 0;
          const hasAccent = step.hits.some((item) => item.accent);

          // Collect sticking text (hands + foot)
          const handLabel = step.hits
            .map((x) => x.hand)
            .filter((x): x is 'R' | 'L' => x === 'R' || x === 'L')
            .slice(0, 1)[0];
          const footLabel = step.hits
            .map((x) => x.hand)
            .filter((x): x is 'RF' | 'LF' => x === 'RF' || x === 'LF')
            .slice(0, 1)[0];

          const slots = step.hits.map((item) => DRUM_PIECE_MAP[item.drum].staffSlot);
          const minY = slots.length > 0 ? yForSlot(Math.min(...slots)) : yForSlot(6);
          const maxY = slots.length > 0 ? yForSlot(Math.max(...slots)) : yForSlot(6);

          return (
            <g
              key={step.index}
              onClick={() => onSelectStep?.(step)}
              style={{ cursor: onSelectStep ? 'pointer' : 'default' }}
            >
              {/* Subtle beat divider */}
              {isBeatBoundary && (
                <line
                  x1={cx - stepGap / 2}
                  y1={yForSlot(2) - 4}
                  x2={cx - stepGap / 2}
                  y2={yForSlot(10) + 4}
                  stroke="rgba(148, 163, 184, 0.12)"
                  strokeDasharray="3 3"
                />
              )}

              {/* Active Playhead Highlight Column */}
              {isActive && (
                <rect
                  x={cx - stepGap * 0.42}
                  y={8}
                  width={stepGap * 0.84}
                  height={svgHeight - 14}
                  rx={8}
                  fill="rgba(249, 115, 22, 0.2)"
                  stroke="rgba(249, 115, 22, 0.65)"
                  strokeWidth={1.2}
                />
              )}

              {/* Stem */}
              {step.hits.length > 0 && (
                <line
                  x1={cx + 5}
                  y1={17}
                  x2={cx + 5}
                  y2={Math.max(minY, maxY)}
                  stroke={isActive ? '#ffffff' : 'rgba(226, 232, 240, 0.65)'}
                  strokeWidth={isActive ? 1.8 : 1.3}
                />
              )}

              {/* Accent chevron > */}
              {hasAccent && (
                <text
                  x={cx}
                  y={12}
                  textAnchor="middle"
                  fill="#f97316"
                  fontSize="11"
                  fontWeight="800"
                >
                  &gt;
                </text>
              )}

              {/* Noteheads */}
              {step.hits.map((hit) => {
                const slot = DRUM_PIECE_MAP[hit.drum].staffSlot;
                return renderNoteHead(hit, cx, yForSlot(slot), isActive);
              })}

              {/* Rest dot when step is silent */}
              {step.hits.length === 0 && (
                <circle
                  cx={cx}
                  cy={yForSlot(6)}
                  r={2.2}
                  fill={isActive ? '#f97316' : 'rgba(148, 163, 184, 0.25)'}
                />
              )}

              {/* Count Label (1 e & a) */}
              {showCountLabels && (
                <text
                  x={cx}
                  y={138}
                  textAnchor="middle"
                  fill={isActive ? '#ffffff' : '#94a3b8'}
                  fontSize="11"
                  fontWeight={isActive ? '800' : '600'}
                  fontFamily="var(--font-mono)"
                >
                  {step.countLabel ?? ''}
                </text>
              )}

              {/* Hand / Foot Sticking Labels */}
              {showSticking && (
                <>
                  {handLabel && (
                    <text
                      x={cx}
                      y={155}
                      textAnchor="middle"
                      fill={handColor(handLabel)}
                      fontSize="11"
                      fontWeight="800"
                      fontFamily="var(--font-mono)"
                    >
                      {handLabel}
                    </text>
                  )}
                  {footLabel && (
                    <text
                      x={cx}
                      y={169}
                      textAnchor="middle"
                      fill={handColor(footLabel)}
                      fontSize="9.5"
                      fontWeight="700"
                      fontFamily="var(--font-mono)"
                    >
                      {footLabel}
                    </text>
                  )}
                </>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
