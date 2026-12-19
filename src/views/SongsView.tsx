import React, { useMemo, useState } from 'react';
import { CheckCircle2, ChevronLeft, Music2, Play } from 'lucide-react';
import { InteractivePatternPlayer } from '../components/Practice/InteractivePatternPlayer';
import { SONG_TRACKS } from '../data/songsData';
import type { KitSettings, SongRecord, SongTrack } from '../types/drum';

interface SongsViewProps {
  initialSongId?: string;
  kitSettings: KitSettings;
  songRecords: Record<string, SongRecord>;
  onUpdateKitSettings: (updater: (curr: KitSettings) => KitSettings) => void;
  onSaveSongSection: (songId: string, sectionId: string, bpm: number, accuracy: number) => void;
  onClearInitialSong?: () => void;
}

const DIFFICULTIES: ('全部' | SongTrack['difficulty'])[] = ['全部', '入门', '初级', '中级', '进阶'];

export const SongsView: React.FC<SongsViewProps> = ({
  initialSongId,
  kitSettings,
  songRecords,
  onUpdateKitSettings,
  onSaveSongSection,
  onClearInitialSong,
}) => {
  const [difficulty, setDifficulty] = useState<'全部' | SongTrack['difficulty']>('全部');
  const [activeSongId, setActiveSongId] = useState<string | null>(initialSongId ?? null);
  const [activeSectionIdx, setActiveSectionIdx] = useState(0);

  const filteredSongs = useMemo(
    () =>
      difficulty === '全部'
        ? SONG_TRACKS
        : SONG_TRACKS.filter((s) => s.difficulty === difficulty),
    [difficulty],
  );

  const activeSong = useMemo(
    () => (activeSongId ? SONG_TRACKS.find((s) => s.id === activeSongId) ?? null : null),
    [activeSongId],
  );

  if (activeSong) {
    const safeSecIdx = Math.min(activeSectionIdx, activeSong.sections.length - 1);
    const currentSection = activeSong.sections[safeSecIdx];
    const rec = songRecords[activeSong.id];
    const doneSet = new Set(rec?.completedSectionIds ?? []);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="subpage-bar">
          <button
            type="button"
            className="back-btn"
            onClick={() => {
              setActiveSongId(null);
              setActiveSectionIdx(0);
              onClearInitialSong?.();
            }}
          >
            <ChevronLeft size={16} />
            返回曲目中心
          </button>
          <span className="tag tag-orange">
            {activeSong.difficulty} · {activeSong.bpm} BPM · {activeSong.timeSignature}
          </span>
        </div>

        {/* Song Overview Header */}
        <div className="studio-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{activeSong.title}</h2>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              {activeSong.subtitle}
            </div>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            {activeSong.description}
          </p>

          {/* Segmented Practice Section Picker */}
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
              分段练习（点击切换段落，鼓谱与下方鼓组同步联动）：
            </div>
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
              {activeSong.sections.map((sec, idx) => {
                const isSel = idx === safeSecIdx;
                const isDone = doneSet.has(sec.id);
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSectionIdx(idx)}
                    style={{
                      flexShrink: 0,
                      padding: '8px 12px',
                      borderRadius: 10,
                      border: isSel
                        ? '1.5px solid var(--accent-orange)'
                        : '1px solid var(--border-subtle)',
                      background: isSel ? 'var(--accent-orange-soft)' : 'var(--bg-inset)',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 12, fontWeight: 700 }}>{sec.name}</span>
                      {isDone && <CheckCircle2 size={13} color="var(--accent-green)" />}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                      {sec.bars} 小节循环
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            style={{
              padding: '8px 11px',
              borderRadius: 10,
              background: 'var(--bg-inset)',
              fontSize: 12,
              color: 'var(--accent-ice)',
            }}
          >
            当前段落提示：{currentSection.tip}
          </div>
        </div>

        {/* Synced Staff + Virtual Drum Kit */}
        <InteractivePatternPlayer
          pattern={currentSection.pattern}
          kitSettings={kitSettings}
          onUpdateKitSettings={onUpdateKitSettings}
          compactHeader
          onSessionScore={(bpm, accuracy) =>
            onSaveSongSection(activeSong.id, currentSection.id, bpm, accuracy)
          }
        />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>歌曲学习中心</h1>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
          10 首原创无版权争议教学曲目，覆盖入门到进阶，支持分段慢练与鼓谱-鼓组实时同步联动
        </p>
      </div>

      {/* Difficulty Filters */}
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
        {DIFFICULTIES.map((diff) => {
          const active = difficulty === diff;
          return (
            <button
              key={diff}
              type="button"
              className={`seg-btn ${active ? 'active' : ''}`}
              style={{
                border: active
                  ? '1px solid var(--accent-orange)'
                  : '1px solid var(--border-subtle)',
                background: active ? 'var(--accent-orange-soft)' : 'var(--bg-elevated)',
                padding: '7px 14px',
              }}
              onClick={() => setDifficulty(diff)}
            >
              {diff}
            </button>
          );
        })}
      </div>

      {/* Track List */}
      <div className="studio-divider-list">
        {filteredSongs.map((song) => {
          const rec = songRecords[song.id];
          const doneCount = rec?.completedSectionIds.length ?? 0;
          const allDone = doneCount >= song.sections.length;
          return (
            <button
              key={song.id}
              type="button"
              className="studio-row"
              style={{ padding: '15px' }}
              onClick={() => {
                setActiveSongId(song.id);
                setActiveSectionIdx(0);
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 11,
                    background: allDone ? 'var(--accent-green-soft)' : 'var(--accent-orange-soft)',
                    border: allDone
                      ? '1px solid rgba(34,197,94,0.35)'
                      : '1px solid rgba(249,115,22,0.35)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  {allDone ? (
                    <CheckCircle2 size={18} color="var(--accent-green)" />
                  ) : (
                    <Music2 size={18} color="var(--accent-orange)" />
                  )}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 15, fontWeight: 700 }}>{song.title}</span>
                    <span className="tag tag-orange">{song.difficulty}</span>
                    <span className="tag">{song.genre}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                    {song.description}
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--text-muted)',
                      marginTop: 5,
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {song.bpm} BPM · {song.timeSignature} · {song.sections.length} 个练习段落（已过关{' '}
                    {doneCount}/{song.sections.length}）
                  </div>
                </div>
              </div>
              <Play size={16} color="var(--accent-orange)" style={{ flexShrink: 0 }} />
            </button>
          );
        })}
      </div>
    </div>
  );
};
