import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  Drum,
  Hand,
  Layers,
  Music,
  Volume2,
} from 'lucide-react';
import { drumEngine } from '../audio/drumEngine';
import { CourseIllustrationBlock } from '../components/Course/CourseIllustrations';
import { InteractivePatternPlayer } from '../components/Practice/InteractivePatternPlayer';
import { BASICS_CHAPTERS } from '../data/basicsCurriculum';
import { BEAT_PATTERNS, BEAT_STAGES } from '../data/beatsData';
import { DRUM_PIECES, DRUM_PIECE_MAP } from '../data/drumPieces';
import { RUDIMENT_LESSONS } from '../data/rudimentsData';
import { STICK_TECHNIQUE_LESSONS } from '../data/stickCurriculum';
import { THEORY_LESSONS } from '../data/theoryCurriculum';
import type { DrumId, KitSettings, LearnSubView, UserProgress } from '../types/drum';
import { RudimentsView } from './RudimentsView';

interface LearnViewProps {
  subView: LearnSubView;
  initialItemId?: string;
  progress: UserProgress;
  kitSettings: KitSettings;
  onChangeSubView: (sub: LearnSubView, itemId?: string, label?: string) => void;
  onUpdateKitSettings: (updater: (curr: KitSettings) => KitSettings) => void;
  onToggleLessonDone: (lessonId: string) => void;
  onSaveRudiment: (rudimentId: string, bpm: number, accuracy: number) => void;
  onSaveBeat: (beatId: string, bpm: number, accuracy: number) => void;
}

export const LearnView: React.FC<LearnViewProps> = ({
  subView,
  initialItemId,
  progress,
  kitSettings,
  onChangeSubView,
  onUpdateKitSettings,
  onToggleLessonDone,
  onSaveRudiment,
  onSaveBeat,
}) => {
  // Basics Course State
  const allBasicLessons = useMemo(
    () => BASICS_CHAPTERS.flatMap((ch) => ch.lessons),
    [],
  );
  const [activeLessonId, setActiveLessonId] = useState<string>(
    initialItemId && allBasicLessons.some((l) => l.id === initialItemId)
      ? initialItemId
      : allBasicLessons[0].id,
  );

  // Stick Technique State
  const [activeStickId, setActiveStickId] = useState<string>(
    initialItemId && STICK_TECHNIQUE_LESSONS.some((s) => s.id === initialItemId)
      ? initialItemId
      : STICK_TECHNIQUE_LESSONS[0].id,
  );

  // Theory State
  const [activeTheoryId, setActiveTheoryId] = useState<string>(
    initialItemId && THEORY_LESSONS.some((t) => t.id === initialItemId)
      ? initialItemId
      : THEORY_LESSONS[0].id,
  );
  const [staffHighlightDrum, setStaffHighlightDrum] = useState<DrumId>('snare');

  // Beat Trainer State
  const [beatStage, setBeatStage] = useState<'stage1' | 'stage2' | 'stage3' | 'stage4'>(() => {
    const found = BEAT_PATTERNS.find((b) => b.id === initialItemId);
    return (found?.category as 'stage1' | 'stage2' | 'stage3' | 'stage4') ?? 'stage1';
  });
  const [activeBeatId, setActiveBeatId] = useState<string>(
    initialItemId && BEAT_PATTERNS.some((b) => b.id === initialItemId)
      ? initialItemId
      : BEAT_PATTERNS[0].id,
  );

  // =============== OVERVIEW HUB ===============
  if (subView === 'overview') {
    const basicDone = allBasicLessons.filter((l) =>
      progress.completedLessonIds.includes(l.id),
    ).length;
    const stickDone = STICK_TECHNIQUE_LESSONS.filter((s) =>
      progress.completedLessonIds.includes(s.id),
    ).length;
    const theoryDone = THEORY_LESSONS.filter((t) =>
      progress.completedLessonIds.includes(t.id),
    ).length;
    const rudDone = Object.keys(progress.rudimentRecords).length;
    const beatMastered = Object.values(progress.beatRecords).filter((b) => b.mastered).length;

    const modules = [
      {
        id: 'basics' as LearnSubView,
        icon: BookOpen,
        color: '#f97316',
        title: '一、架子鼓基础知识（4 章）',
        desc: '历史演变、原声/电鼓区别、交互式 9 件鼓解剖图、鼓棒型号与人体工学坐姿',
        stat: `${basicDone}/${allBasicLessons.length} 节已完成`,
      },
      {
        id: 'sticks' as LearnSubView,
        icon: Hand,
        color: '#38bdf8',
        title: '二、鼓棒与基础动作教学',
        desc: '匹配式/传统式握法、手腕发力、手指控制、自由反弹与重音/幽灵音动态层次',
        stat: `${stickDone}/${STICK_TECHNIQUE_LESSONS.length} 项动作`,
      },
      {
        id: 'rudiments' as LearnSubView,
        icon: Layers,
        color: '#f59e0b',
        title: '三、核心基本功（Rudiments 实验室）',
        desc: '两阶段 10 大经典基本功：单击、双击、复合跳、倚音、拖音与压滚，带 R/L 谱与递增加速',
        stat: `已训练 ${rudDone}/${RUDIMENT_LESSONS.length} 项`,
      },
      {
        id: 'theory' as LearnSubView,
        icon: Music,
        color: '#22c55e',
        title: '四、节奏乐理与鼓谱识读',
        desc: '四分/八分/十六分/三连音/切分/Shuffle/Swing + 互动式五线鼓谱对照发声',
        stat: `${theoryDone}/${THEORY_LESSONS.length} 课已完成`,
      },
      {
        id: 'beats' as LearnSubView,
        icon: Drum,
        color: '#ef4444',
        title: '五、四阶段基础与进阶鼓点训练',
        desc: '单项控制 → 手脚协调 → 摇滚/流行/3/4 拍 → Funk/Shuffle/Jazz/Latin 与过门',
        stat: `已掌握 ${beatMastered}/${BEAT_PATTERNS.length} 条鼓点`,
      },
    ];

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>系统化自学路线</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
            按顺序循序渐进：认识鼓件 → 握棒动作 → 基本功 → 鼓谱乐理 → 四肢协调与风格鼓点
          </p>
        </div>

        <div className="studio-divider-list">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                className="studio-row"
                style={{ padding: '16px 15px' }}
                onClick={() => onChangeSubView(mod.id, undefined, mod.title)}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 13 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 11,
                      background: `${mod.color}1e`,
                      border: `1px solid ${mod.color}55`,
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                      marginTop: 2,
                    }}
                  >
                    <Icon size={18} color={mod.color} />
                  </div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
                      {mod.title}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                      {mod.desc}
                    </div>
                    <div style={{ marginTop: 7 }}>
                      <span className="tag">{mod.stat}</span>
                    </div>
                  </div>
                </div>
                <ArrowRight size={16} color="var(--text-muted)" style={{ flexShrink: 0 }} />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // =============== RUDIMENTS LAB ===============
  if (subView === 'rudiments') {
    return (
      <RudimentsView
        initialRudimentId={initialItemId}
        kitSettings={kitSettings}
        onUpdateKitSettings={onUpdateKitSettings}
        records={progress.rudimentRecords}
        onSaveSession={onSaveRudiment}
        onBack={() => onChangeSubView('overview')}
      />
    );
  }

  // =============== BASICS COURSE (CHAPTERS 1-4) ===============
  if (subView === 'basics') {
    const currentLesson =
      allBasicLessons.find((l) => l.id === activeLessonId) ?? allBasicLessons[0];
    const isDone = progress.completedLessonIds.includes(currentLesson.id);
    const currentIndex = allBasicLessons.findIndex((l) => l.id === currentLesson.id);
    const nextLesson = allBasicLessons[currentIndex + 1];

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="subpage-bar">
          <button
            type="button"
            className="back-btn"
            onClick={() => onChangeSubView('overview')}
          >
            <ChevronLeft size={16} />
            返回学习中心
          </button>
          <span className="tag tag-orange">
            已完成 {allBasicLessons.filter((l) => progress.completedLessonIds.includes(l.id)).length} /{' '}
            {allBasicLessons.length} 节
          </span>
        </div>

        {/* Chapter & Lesson Strip */}
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
          {BASICS_CHAPTERS.map((ch) =>
            ch.lessons.map((lesson) => {
              const active = lesson.id === currentLesson.id;
              const done = progress.completedLessonIds.includes(lesson.id);
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => {
                    setActiveLessonId(lesson.id);
                    onChangeSubView('basics', lesson.id, `${ch.number}：${lesson.title}`);
                  }}
                  style={{
                    flexShrink: 0,
                    padding: '8px 12px',
                    borderRadius: 11,
                    border: active
                      ? '1.5px solid var(--accent-orange)'
                      : '1px solid var(--border-subtle)',
                    background: active ? 'var(--accent-orange-soft)' : 'var(--bg-elevated)',
                    textAlign: 'left',
                    maxWidth: 210,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <span style={{ fontSize: 10, color: 'var(--accent-orange)', fontWeight: 700 }}>
                      {ch.number} · {ch.title.replace(/（.*）/, '')}
                    </span>
                    {done && <CheckCircle2 size={12} color="var(--accent-green)" />}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      marginTop: 2,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {lesson.title}
                  </div>
                </button>
              );
            }),
          )}
        </div>

        {/* Lesson Content Body */}
        <article className="studio-panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span className="tag tag-ice">约 {currentLesson.durationMin} 分钟</span>
              {isDone && <span className="tag tag-green">已完成学习</span>}
            </div>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>{currentLesson.title}</h2>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--accent-orange)' }}>
              {currentLesson.summary}
            </p>
          </div>

          {currentLesson.illustration && (
            <CourseIllustrationBlock illustration={currentLesson.illustration} />
          )}

          {/* Prose */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, lineHeight: 1.75, color: '#dbe3ee' }}>
            {currentLesson.paragraphs.map((p, i) => (
              <p key={i} style={{ margin: 0 }}>
                {p}
              </p>
            ))}
          </div>

          {/* Key Bullet Summary */}
          <div
            style={{
              background: 'var(--bg-inset)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 12,
              padding: 13,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>核心知识点清单</div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.75 }}>
              {currentLesson.bulletPoints.map((bp) => (
                <li key={bp}>{bp}</li>
              ))}
            </ul>
          </div>

          {/* Key Terminology Dictionary */}
          {currentLesson.keyTerms.length > 0 && (
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>专业术语通俗解释</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
                {currentLesson.keyTerms.map((kt) => (
                  <div
                    key={kt.term}
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 10,
                      padding: 10,
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-ice)' }}>
                      {kt.term}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                      {kt.explanation}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Sound Audition Buttons */}
          {currentLesson.demoDrums && currentLesson.demoDrums.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>本节关联鼓件试听：</span>
              {currentLesson.demoDrums.map((drumId) => (
                <button
                  key={drumId}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => drumEngine.trigger(drumId, { velocity: 0.95 })}
                >
                  <Volume2 size={12} color="var(--accent-orange)" />
                  {DRUM_PIECE_MAP[drumId].nameZh}
                </button>
              ))}
            </div>
          )}

          {/* Practice Tip */}
          <div
            style={{
              padding: '11px 13px',
              borderRadius: 11,
              background: 'rgba(249, 115, 22, 0.1)',
              border: '1px solid rgba(249, 115, 22, 0.28)',
              fontSize: 13,
              color: '#fed7aa',
            }}
          >
            <strong>实操建议：</strong>
            {currentLesson.practiceTip}
          </div>

          {/* Footer Completion & Next */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn ${isDone ? 'tag-green' : 'btn-primary'}`}
              onClick={() => onToggleLessonDone(currentLesson.id)}
            >
              <CheckCircle2 size={15} />
              {isDone ? '已完成本节（点击取消）' : '标记本节已完成'}
            </button>

            {nextLesson && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setActiveLessonId(nextLesson.id)}
              >
                下一节：{nextLesson.title.slice(0, 12)}
                <ArrowRight size={14} />
              </button>
            )}
          </div>
        </article>
      </div>
    );
  }

  // =============== STICK & MOTION TEACHING ===============
  if (subView === 'sticks') {
    const current =
      STICK_TECHNIQUE_LESSONS.find((s) => s.id === activeStickId) ?? STICK_TECHNIQUE_LESSONS[0];
    const isDone = progress.completedLessonIds.includes(current.id);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="subpage-bar">
          <button type="button" className="back-btn" onClick={() => onChangeSubView('overview')}>
            <ChevronLeft size={16} />
            返回学习中心
          </button>
          <button
            type="button"
            className={`btn btn-sm ${isDone ? 'tag-green' : 'btn-primary'}`}
            onClick={() => onToggleLessonDone(current.id)}
          >
            <CheckCircle2 size={14} />
            {isDone ? '已掌握此动作' : '标记已掌握'}
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
          {STICK_TECHNIQUE_LESSONS.map((item) => {
            const active = item.id === current.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveStickId(item.id)}
                style={{
                  flexShrink: 0,
                  padding: '8px 12px',
                  borderRadius: 11,
                  border: active
                    ? '1.5px solid var(--accent-ice)'
                    : '1px solid var(--border-subtle)',
                  background: active ? 'var(--accent-ice-soft)' : 'var(--bg-elevated)',
                  textAlign: 'left',
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 700 }}>{item.title}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{item.enName}</div>
              </button>
            );
          })}
        </div>

        <div className="studio-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{current.title}</h2>
            <span className="tag tag-ice">{current.tag}</span>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>{current.summary}</p>

          {/* Animated Visual Hand / Motion Cue Diagram */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 10,
              background: 'var(--bg-inset)',
              borderRadius: 12,
              padding: 12,
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-ice)', marginBottom: 4 }}>
                左手要点（Left Hand · L）
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                {current.handCues.left}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-orange)', marginBottom: 4 }}>
                右手要点（Right Hand · R）
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                {current.handCues.right}
              </div>
            </div>
          </div>

          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.75 }}>
            {current.keyPoints.map((pt) => (
              <li key={pt}>{pt}</li>
            ))}
          </ul>
        </div>

        {/* Live Playable Motion Drill */}
        <InteractivePatternPlayer
          pattern={current.drillPattern}
          kitSettings={kitSettings}
          onUpdateKitSettings={onUpdateKitSettings}
          onSessionScore={(bpm, acc) => onSaveBeat(current.drillPattern.id, bpm, acc)}
        />
      </div>
    );
  }

  // =============== THEORY & INTERACTIVE DRUM STAFF READER ===============
  if (subView === 'theory') {
    const current =
      THEORY_LESSONS.find((t) => t.id === activeTheoryId) ?? THEORY_LESSONS[0];
    const isDone = progress.completedLessonIds.includes(current.id);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="subpage-bar">
          <button type="button" className="back-btn" onClick={() => onChangeSubView('overview')}>
            <ChevronLeft size={16} />
            返回学习中心
          </button>
          <button
            type="button"
            className={`btn btn-sm ${isDone ? 'tag-green' : 'btn-primary'}`}
            onClick={() => onToggleLessonDone(current.id)}
          >
            <CheckCircle2 size={14} />
            {isDone ? '已学完本课' : '标记已学完'}
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
          {THEORY_LESSONS.map((item) => {
            const active = item.id === current.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTheoryId(item.id)}
                style={{
                  flexShrink: 0,
                  padding: '8px 12px',
                  borderRadius: 11,
                  border: active
                    ? '1.5px solid var(--accent-green)'
                    : '1px solid var(--border-subtle)',
                  background: active ? 'var(--accent-green-soft)' : 'var(--bg-elevated)',
                  textAlign: 'left',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700 }}>{item.title}</div>
              </button>
            );
          })}
        </div>

        <div className="studio-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{current.title}</h2>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{current.subtitle}</div>
          <div
            style={{
              padding: '9px 12px',
              borderRadius: 10,
              background: 'var(--bg-inset)',
              border: '1px solid rgba(56,189,248,0.28)',
              fontFamily: 'var(--font-mono)',
              fontSize: 12,
              color: '#7dd3fc',
              fontWeight: 600,
            }}
          >
            核心公式：{current.keyFormula}
          </div>
          {current.explanation.map((p, idx) => (
            <p key={idx} style={{ margin: 0, fontSize: 14, lineHeight: 1.75, color: '#dbe3ee' }}>
              {p}
            </p>
          ))}
          <div style={{ fontSize: 12, color: 'var(--accent-orange)' }}>
            {current.practicalExample}
          </div>
        </div>

        {/* Interactive Drum Staff Position Legend when viewing Staff Reading lesson */}
        {current.id === 'th-drum-staff' && (
          <div className="studio-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="section-title">互动鼓谱位置对照表（点击任意音符实时发声）</div>
            <div
              style={{
                background: 'var(--bg-inset)',
                borderRadius: 12,
                padding: 10,
                border: '1px solid var(--border-subtle)',
                overflowX: 'auto',
              }}
            >
              <svg viewBox="0 0 640 165" width="100%" style={{ minWidth: 540, display: 'block' }}>
                {[2, 4, 6, 8, 10].map((slot) => (
                  <line
                    key={slot}
                    x1="20"
                    y1={36 + slot * 9}
                    x2="625"
                    y2={36 + slot * 9}
                    stroke="rgba(148,163,184,0.36)"
                    strokeWidth="1.2"
                  />
                ))}
                <rect x="28" y={36 + 4 * 9} width="4" height={36} fill="#cbd5e1" />
                <rect x="36" y={36 + 4 * 9} width="4" height={36} fill="#cbd5e1" />

                {DRUM_PIECES.map((piece, idx) => {
                  const cx = 86 + idx * 62;
                  const cy = 36 + piece.staffSlot * 9;
                  const isSel = staffHighlightDrum === piece.id;
                  return (
                    <g
                      key={piece.id}
                      onClick={() => {
                        setStaffHighlightDrum(piece.id);
                        drumEngine.trigger(piece.id, { velocity: 0.95 });
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      {isSel && (
                        <rect
                          x={cx - 24}
                          y={10}
                          width={48}
                          height={148}
                          rx={8}
                          fill="rgba(249,115,22,0.18)"
                          stroke="rgba(249,115,22,0.55)"
                        />
                      )}
                      {piece.noteHead === 'crash-x' ? (
                        <>
                          <circle cx={cx} cy={cy} r={8} fill="none" stroke={piece.accentColor} strokeWidth="1.6" />
                          <line x1={cx - 5} y1={cy - 5} x2={cx + 5} y2={cy + 5} stroke={piece.accentColor} strokeWidth="2" />
                          <line x1={cx + 5} y1={cy - 5} x2={cx - 5} y2={cy + 5} stroke={piece.accentColor} strokeWidth="2" />
                        </>
                      ) : piece.noteHead === 'x' || piece.noteHead === 'open-x' ? (
                        <>
                          {piece.noteHead === 'open-x' && (
                            <circle cx={cx} cy={cy - 13} r={4} fill="none" stroke="#38bdf8" strokeWidth="1.6" />
                          )}
                          <line x1={cx - 5} y1={cy - 5} x2={cx + 5} y2={cy + 5} stroke={piece.accentColor} strokeWidth="2" />
                          <line x1={cx + 5} y1={cy - 5} x2={cx - 5} y2={cy + 5} stroke={piece.accentColor} strokeWidth="2" />
                        </>
                      ) : (
                        <ellipse cx={cx} cy={cy} rx={6.5} ry={4.6} fill={piece.accentColor} />
                      )}
                      <text x={cx} y={148} textAnchor="middle" fill={isSel ? '#fff' : '#cbd5e1'} fontSize="11" fontWeight="700">
                        {piece.shortZh}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 10,
                background: 'var(--bg-surface)',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  {DRUM_PIECE_MAP[staffHighlightDrum].nameZh}（{DRUM_PIECE_MAP[staffHighlightDrum].nameEn}）
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {DRUM_PIECE_MAP[staffHighlightDrum].roleSummary}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => drumEngine.trigger(staffHighlightDrum, { velocity: 0.95 })}
              >
                <Volume2 size={13} /> 试听
              </button>
            </div>
          </div>
        )}

        {current.demoPattern && (
          <InteractivePatternPlayer
            pattern={current.demoPattern}
            kitSettings={kitSettings}
            onUpdateKitSettings={onUpdateKitSettings}
            onSessionScore={(bpm, acc) => onSaveBeat(current.demoPattern!.id, bpm, acc)}
          />
        )}
      </div>
    );
  }

  // =============== 4-STAGE BEAT TRAINER ===============
  const stageBeats = BEAT_PATTERNS.filter((b) => b.category === beatStage);
  const currentBeat =
    BEAT_PATTERNS.find((b) => b.id === activeBeatId) ?? stageBeats[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="subpage-bar">
        <button type="button" className="back-btn" onClick={() => onChangeSubView('overview')}>
          <ChevronLeft size={16} />
          返回学习中心
        </button>
        <span className="tag tag-green">
          已掌握 {Object.values(progress.beatRecords).filter((r) => r.mastered).length} /{' '}
          {BEAT_PATTERNS.length}
        </span>
      </div>

      {/* 4 Stage Tabs */}
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
        {BEAT_STAGES.map((st) => {
          const active = beatStage === st.stageId;
          return (
            <button
              key={st.stageId}
              type="button"
              className={`seg-btn ${active ? 'active' : ''}`}
              style={{
                border: active
                  ? '1px solid var(--accent-orange)'
                  : '1px solid var(--border-subtle)',
                background: active ? 'var(--accent-orange-soft)' : 'var(--bg-elevated)',
                padding: '8px 12px',
              }}
              onClick={() => {
                setBeatStage(st.stageId);
                const first = BEAT_PATTERNS.find((b) => b.category === st.stageId);
                if (first) setActiveBeatId(first.id);
              }}
            >
              {st.stageNumber} · {st.title}
            </button>
          );
        })}
      </div>

      {/* Beats in Current Stage */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
        {stageBeats.map((beat) => {
          const active = beat.id === currentBeat.id;
          const rec = progress.beatRecords[beat.id];
          return (
            <button
              key={beat.id}
              type="button"
              onClick={() => setActiveBeatId(beat.id)}
              style={{
                flexShrink: 0,
                padding: '9px 12px',
                borderRadius: 12,
                border: active
                  ? '1.5px solid var(--accent-orange)'
                  : '1px solid var(--border-subtle)',
                background: active ? 'var(--accent-orange-soft)' : 'var(--bg-elevated)',
                textAlign: 'left',
                minWidth: 162,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 700 }}>{beat.title}</span>
                {rec?.mastered && <CheckCircle2 size={13} color="var(--accent-green)" />}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                {beat.bpmDefault} BPM · {beat.timeSignature}
                {rec ? ` · 最佳 ${rec.bestAccuracy}%` : ''}
              </div>
            </button>
          );
        })}
      </div>

      {/* Synced Notation + Playable Virtual Kit */}
      <InteractivePatternPlayer
        pattern={currentBeat}
        kitSettings={kitSettings}
        onUpdateKitSettings={onUpdateKitSettings}
        onSessionScore={(bpm, accuracy) => onSaveBeat(currentBeat.id, bpm, accuracy)}
      />
    </div>
  );
};
