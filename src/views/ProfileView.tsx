import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  HardDrive,
  RotateCcw,
  ShieldCheck,
  Target,
} from 'lucide-react';
import type { EngineLoadState } from '../audio/drumEngine';
import { BASICS_CHAPTERS } from '../data/basicsCurriculum';
import { BEAT_PATTERNS } from '../data/beatsData';
import { RUDIMENT_LESSONS } from '../data/rudimentsData';
import { SONG_TRACKS } from '../data/songsData';
import { STICK_TECHNIQUE_LESSONS } from '../data/stickCurriculum';
import { THEORY_LESSONS } from '../data/theoryCurriculum';
import { computeCurrentStage } from '../storage/progressStore';
import type { KitSettings, UserProgress } from '../types/drum';

interface ProfileViewProps {
  progress: UserProgress;
  audioState: EngineLoadState;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onChangeDailyGoal: (minutes: number) => void;
  onUpdateKitSettings: (updater: (curr: KitSettings) => KitSettings) => void;
  onResetProgress: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  progress,
  audioState,
  canInstallPwa,
  onInstallPwa,
  onChangeDailyGoal,
  onUpdateKitSettings,
  onResetProgress,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const stage = computeCurrentStage(progress);
  const totalLessons =
    BASICS_CHAPTERS.reduce((s, c) => s + c.lessons.length, 0) +
    STICK_TECHNIQUE_LESSONS.length +
    THEORY_LESSONS.length;
  const totalMinutes = Math.floor(progress.totalPracticeSeconds / 60);
  const todayMinutes = Math.floor(progress.todayPracticeSeconds / 60);
  const masteredBeats = Object.values(progress.beatRecords).filter((b) => b.mastered).length;
  const practicedSongs = Object.keys(progress.songRecords).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Stage Summary */}
      <section className="studio-panel">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div>
            <span className="tag tag-orange">第 {stage.stageNumber} 阶段 · {stage.title}</span>
            <h1 style={{ margin: '8px 0 0', fontSize: 20, fontWeight: 800 }}>学习档案与偏好设置</h1>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>
              所有学习进度与鼓组调音均本地离线保存于 IndexedDB，无需注册即可长期追踪
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 10,
            marginTop: 14,
          }}
        >
          <div className="mixer-channel">
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>累计学习时长</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 800 }}>
              {totalMinutes} 分钟
            </span>
            <span style={{ fontSize: 11, color: 'var(--accent-ice)' }}>
              今日已练 {todayMinutes} 分钟 · 连续 {progress.streakDays} 天
            </span>
          </div>

          <div className="mixer-channel">
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>课程完成度</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 800 }}>
              {progress.completedLessonIds.length} / {totalLessons}
            </span>
            <span style={{ fontSize: 11, color: 'var(--accent-green)' }}>
              已掌握鼓点 {masteredBeats}/{BEAT_PATTERNS.length} · 曲目 {practicedSongs}/{SONG_TRACKS.length}
            </span>
          </div>
        </div>
      </section>

      {/* Rudiment Best BPM Leaderboard */}
      <section className="section-block" style={{ marginBottom: 0 }}>
        <div className="section-head">
          <h2 className="section-title">基本功速度档案（Rudiments）</h2>
          <span className="section-sub">
            已打卡 {Object.keys(progress.rudimentRecords).length}/{RUDIMENT_LESSONS.length}
          </span>
        </div>

        <div className="studio-divider-list">
          {RUDIMENT_LESSONS.map((rud) => {
            const rec = progress.rudimentRecords[rud.id];
            return (
              <div key={rud.id} className="studio-row" style={{ padding: '10px 14px' }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>
                    {rud.nameZh}{' '}
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{rud.nameEn}</span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    目标 {rud.targetBpm} BPM · 训练次数 {rec?.sessions ?? 0}
                  </div>
                </div>
                <span
                  className={`tag ${rec ? 'tag-green' : ''}`}
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {rec ? `${rec.bestBpm} BPM` : '未开始'}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Daily Goal & Preferences */}
      <section className="studio-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="section-title">
          <Target size={15} color="var(--accent-orange)" />
          学习目标与鼓组偏好
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <span style={{ fontSize: 13 }}>每日练习目标</span>
          <div className="seg-control">
            {[10, 15, 25, 40].map((m) => (
              <button
                key={m}
                type="button"
                className={`seg-btn ${progress.dailyGoalMinutes === m ? 'active' : ''}`}
                onClick={() => onChangeDailyGoal(m)}
              >
                {m} 分钟
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <span style={{ fontSize: 13 }}>默认鼓组视觉风格</span>
          <div className="seg-control">
            <button
              type="button"
              className={`seg-btn ${progress.kitSettings.visualMode === 'acoustic' ? 'active' : ''}`}
              onClick={() => onUpdateKitSettings((c) => ({ ...c, visualMode: 'acoustic' }))}
            >
              原声架子鼓
            </button>
            <button
              type="button"
              className={`seg-btn ${progress.kitSettings.visualMode === 'electronic' ? 'active' : ''}`}
              onClick={() => onUpdateKitSettings((c) => ({ ...c, visualMode: 'electronic' }))}
            >
              电子鼓垫
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <span style={{ fontSize: 13 }}>鼓面显示中文名称标签</span>
          <button
            type="button"
            className={`btn btn-sm ${progress.kitSettings.showDrumLabels ? 'btn-ice' : 'btn-secondary'}`}
            onClick={() =>
              onUpdateKitSettings((c) => ({ ...c, showDrumLabels: !c.showDrumLabels }))
            }
          >
            {progress.kitSettings.showDrumLabels ? '已开启' : '已隐藏'}
          </button>
        </div>
      </section>

      {/* PWA Install & Offline Samples Status */}
      <section className="studio-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="section-title">
          <HardDrive size={15} color="var(--accent-ice)" />
          PWA 安装与离线资源状态
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            原声采样引擎（AVL Drumkits · CC-BY-SA）：已解码{' '}
            <strong style={{ color: 'var(--text-primary)' }}>
              {audioState.loadedCount}/{audioState.totalCount}
            </strong>{' '}
            件鼓采样
          </div>
          <span className={`tag ${audioState.status === 'ready' ? 'tag-green' : 'tag-orange'}`}>
            <CheckCircle2 size={12} />
            {audioState.status === 'ready' ? '离线就绪' : '按需加载中'}
          </span>
        </div>

        <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          <ShieldCheck size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} color="var(--accent-green)" />
          <strong>添加到手机主屏幕：</strong>
          iPhone Safari 点击底部分享按钮 → 选择「添加到主屏幕」；Android Chrome 点击下方安装按钮或菜单「安装应用」，即可像原生 App 一样全屏离线自学。
        </div>

        {canInstallPwa && (
          <button type="button" className="btn btn-primary" onClick={onInstallPwa}>
            <Download size={15} />
            安装 Drum Academy 到主屏幕
          </button>
        )}
      </section>

      {/* Data Reset */}
      <section className="studio-panel">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700 }}>重置本地学习记录</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              清空课程完成标记、练习时长与基本功历史成绩
            </div>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={13} />
              重置进度
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-sm tag-red"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
              >
                确认清空
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setConfirmReset(false)}
              >
                取消
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
