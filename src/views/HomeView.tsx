import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Disc3,
  Flame,
  Gauge,
  Music2,
  Play,
  Sliders,
} from 'lucide-react';
import { BASICS_CHAPTERS } from '../data/basicsCurriculum';
import { BEAT_PATTERNS } from '../data/beatsData';
import { RUDIMENT_LESSONS } from '../data/rudimentsData';
import { SONG_TRACKS } from '../data/songsData';
import { STICK_TECHNIQUE_LESSONS } from '../data/stickCurriculum';
import { THEORY_LESSONS } from '../data/theoryCurriculum';
import { computeCurrentStage } from '../storage/progressStore';
import type { LearnSubView, NavTab, UserProgress } from '../types/drum';

interface HomeViewProps {
  progress: UserProgress;
  onNavigateTab: (tab: NavTab) => void;
  onOpenLearnView: (sub: LearnSubView, itemId?: string) => void;
  onOpenStudioMode: (mode: 'kit' | 'metronome' | 'mic') => void;
  onOpenSong: (songId: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  progress,
  onNavigateTab,
  onOpenLearnView,
  onOpenStudioMode,
  onOpenSong,
}) => {
  const stage = computeCurrentStage(progress);

  const totalLessons =
    BASICS_CHAPTERS.reduce((sum, ch) => sum + ch.lessons.length, 0) +
    STICK_TECHNIQUE_LESSONS.length +
    THEORY_LESSONS.length;
  const completedCount = progress.completedLessonIds.length;
  const completionPct = Math.min(100, Math.round((completedCount / Math.max(1, totalLessons)) * 100));

  const todayMins = Math.floor(progress.todayPracticeSeconds / 60);
  const goalPct = Math.min(100, Math.round((todayMins / Math.max(1, progress.dailyGoalMinutes)) * 100));

  const recentSongs =
    progress.recentSongIds.length > 0
      ? progress.recentSongIds
          .map((id) => SONG_TRACKS.find((s) => s.id === id))
          .filter((x): x is (typeof SONG_TRACKS)[number] => Boolean(x))
      : SONG_TRACKS.slice(0, 3);

  const dailyTasks = [
    {
      id: 'task-rudiment',
      title: '基本功热身：单击滚奏 65 BPM',
      meta: '3 分钟 · R L R L 均衡交替',
      done: Boolean(progress.rudimentRecords['rud-single-stroke']),
      action: () => onOpenLearnView('rudiments', 'rud-single-stroke'),
    },
    {
      id: 'task-beat',
      title: '节奏核心：三肢手脚协调入门三角',
      meta: '5 分钟 · 踩镲 + 底鼓 + 军鼓同步',
      done: Boolean(progress.beatRecords['b2-hand-foot-coord']?.mastered),
      action: () => onOpenLearnView('beats', 'b2-hand-foot-coord'),
    },
    {
      id: 'task-lesson',
      title: '基础知识：交互式认识 9 大鼓件音色',
      meta: '4 分钟 · 点击结构图听辨原声鼓组',
      done: progress.completedLessonIds.includes('ch2-l1'),
      action: () => onOpenLearnView('basics', 'ch2-l1'),
    },
  ];

  const handleContinueLast = () => {
    const lv = progress.lastVisited;
    if (lv.tab === 'learn') {
      onOpenLearnView(lv.learnView ?? 'basics', lv.itemId);
    } else if (lv.tab === 'songs' && lv.itemId) {
      onOpenSong(lv.itemId);
    } else {
      onNavigateTab(lv.tab);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Hero Control Console */}
      <section
        className="studio-panel"
        style={{
          background:
            'radial-gradient(circle at 88% 15%, rgba(249,115,22,0.16) 0%, rgba(18,21,27,0.96) 55%)',
          borderColor: 'var(--border-medium)',
          padding: 18,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span className="tag tag-orange">第 {stage.stageNumber} 阶段</span>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{stage.title}</span>
            </div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: '-0.01em' }}>
              Drum Academy 架子鼓自学课堂
            </h1>
            <p style={{ margin: '5px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
              {stage.subtitle}
            </p>
          </div>

          {/* Goal Ring Indicator */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              background: 'rgba(11,12,15,0.65)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 12,
              padding: '8px 12px',
            }}
          >
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>今日目标</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700 }}>
                {todayMins} / {progress.dailyGoalMinutes} 分钟
              </div>
            </div>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: '50%',
                background: `conic-gradient(var(--accent-orange) ${goalPct * 3.6}deg, rgba(148,163,184,0.18) 0deg)`,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: '#12151b',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 10,
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 700,
                }}
              >
                {goalPct}%
              </div>
            </div>
          </div>
        </div>

        {/* 3 Core Primary Actions Highlighted per Spec */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 10,
            marginTop: 16,
          }}
        >
          <button
            type="button"
            className="btn btn-primary"
            style={{ padding: '12px 14px', justifyContent: 'space-between' }}
            onClick={() => onOpenLearnView('rudiments', 'rud-single-stroke')}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <Play size={16} />
              开始今日练习
            </span>
            <ArrowRight size={15} />
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: '12px 14px', justifyContent: 'space-between' }}
            onClick={handleContinueLast}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, overflow: 'hidden' }}>
              <Music2 size={15} color="var(--accent-ice)" />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>继续上次课程</span>
            </span>
            <ArrowRight size={14} />
          </button>

          <button
            type="button"
            className="btn btn-ice"
            style={{ padding: '12px 14px', justifyContent: 'space-between' }}
            onClick={() => onOpenStudioMode('kit')}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <Disc3 size={16} />
              进入虚拟架子鼓
            </span>
            <ArrowRight size={15} />
          </button>
        </div>

        <div
          style={{
            marginTop: 10,
            fontSize: 12,
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <span>上次学习：{progress.lastVisited.label}</span>
          <button
            type="button"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              color: 'var(--accent-orange)',
              fontSize: 12,
              fontWeight: 600,
            }}
            onClick={() => onOpenStudioMode('metronome')}
          >
            <Gauge size={13} />
            快速打开节拍器
          </button>
        </div>
      </section>

      {/* Compact Studio Metrics Bar (No Cluttered Card Soup) */}
      <section
        className="studio-panel"
        style={{
          padding: '12px 14px',
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 8,
        }}
      >
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <CheckCircle2 size={12} color="var(--accent-green)" />
            课程进度
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 800, marginTop: 2 }}>
            {completionPct}%
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <Clock size={12} color="var(--accent-ice)" />
            今日时长
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 800, marginTop: 2 }}>
            {todayMins}m
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <Flame size={12} color="var(--accent-orange)" />
            连续学习
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 800, marginTop: 2 }}>
            {progress.streakDays}天
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <Sliders size={12} color="#eab308" />
            已练基本功
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 800, marginTop: 2 }}>
            {Object.keys(progress.rudimentRecords).length}/{RUDIMENT_LESSONS.length}
          </div>
        </div>
      </section>

      {/* Today's Structured Training Tasks */}
      <section className="section-block" style={{ marginBottom: 0 }}>
        <div className="section-head">
          <h2 className="section-title">今日训练任务</h2>
          <span className="section-sub">
            已掌握鼓点 {Object.values(progress.beatRecords).filter((b) => b.mastered).length} /{' '}
            {BEAT_PATTERNS.length}
          </span>
        </div>

        <div className="studio-divider-list">
          {dailyTasks.map((task) => (
            <button key={task.id} type="button" className="studio-row" onClick={task.action}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    border: task.done
                      ? '2px solid var(--accent-green)'
                      : '2px solid var(--border-strong)',
                    background: task.done ? 'var(--accent-green-soft)' : 'transparent',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  {task.done && <CheckCircle2 size={13} color="var(--accent-green)" />}
                </span>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                    {task.title}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{task.meta}</div>
                </div>
              </div>
              <ArrowRight size={15} color="var(--text-muted)" />
            </button>
          ))}
        </div>
      </section>

      {/* Recent / Recommended Songs */}
      <section className="section-block" style={{ marginBottom: 0 }}>
        <div className="section-head">
          <h2 className="section-title">最近练习曲目</h2>
          <button
            type="button"
            className="btn-ghost btn-sm"
            style={{ color: 'var(--accent-ice)' }}
            onClick={() => onNavigateTab('songs')}
          >
            全部 {SONG_TRACKS.length} 首曲目 →
          </button>
        </div>

        <div className="studio-divider-list">
          {recentSongs.map((song) => {
            const rec = progress.songRecords[song.id];
            const doneSecs = rec?.completedSectionIds.length ?? 0;
            return (
              <button
                key={song.id}
                type="button"
                className="studio-row"
                onClick={() => onOpenSong(song.id)}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 14, fontWeight: 700 }}>{song.title}</span>
                    <span className="tag tag-orange">{song.difficulty}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                    {song.genre} · {song.bpm} BPM · {song.timeSignature} · 分段进度 {doneSecs}/
                    {song.sections.length}
                  </div>
                </div>
                <Play size={15} color="var(--accent-orange)" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
