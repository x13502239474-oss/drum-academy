import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  RotateCcw,
  Sliders,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { drumEngine } from '../../audio/drumEngine';
import { DRUM_PIECES, DRUM_PIECE_MAP, formatKeyDisplay } from '../../data/drumPieces';
import { createDefaultKitSettings } from '../../storage/progressStore';
import type { DrumId, KitSettings } from '../../types/drum';
import './DrumKit.css';

export interface VirtualDrumKitProps {
  settings: KitSettings;
  onUpdateSettings: (updater: (curr: KitSettings) => KitSettings) => void;
  /** Drums currently highlighted as the active cue from synced notation */
  activeCueDrums?: DrumId[];
  /** Drums coming up next (subtle preview ring) */
  upcomingDrums?: DrumId[];
  /** Compact mode when embedded under drum notation */
  compact?: boolean;
  /** Show top mode/mixer/keybind toolbar */
  showToolbar?: boolean;
  /** Callback fired whenever the user manually hits a drum */
  onUserHit?: (drumId: DrumId, timestampMs: number) => void;
}

export const VirtualDrumKit: React.FC<VirtualDrumKitProps> = ({
  settings,
  onUpdateSettings,
  activeCueDrums = [],
  upcomingDrums = [],
  compact = false,
  showToolbar = true,
  onUserHit,
}) => {
  const [hitDrums, setHitDrums] = useState<Partial<Record<DrumId, number>>>({});
  const [openDrawer, setOpenDrawer] = useState<'none' | 'mixer' | 'keys'>('none');
  const [listeningDrum, setListeningDrum] = useState<DrumId | null>(null);
  const [windowWidth, setWindowWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 390,
  );
  const [activePointerCount, setActivePointerCount] = useState(0);

  // Track active multi-touch pointers mapped to drumId so multiple simultaneous touches work cleanly
  const activePointersRef = useRef<Map<number, DrumId>>(new Map());
  const hitTimersRef = useRef<Map<DrumId, number>>(new Map());

  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Sync audio mixer settings to Web Audio engine
  useEffect(() => {
    drumEngine.applyMixerSettings(settings.masterVolume, settings.volumes, settings.muted);
  }, [settings.masterVolume, settings.volumes, settings.muted]);

  const effectiveOrientation = useMemo(() => {
    if (settings.orientation === 'portrait') return 'portrait';
    if (settings.orientation === 'landscape') return 'landscape';
    return windowWidth >= 700 ? 'landscape' : 'portrait';
  }, [settings.orientation, windowWidth]);

  const activeCueSet = useMemo(() => new Set(activeCueDrums), [activeCueDrums]);
  const upcomingSet = useMemo(() => new Set(upcomingDrums), [upcomingDrums]);

  const flashDrum = useCallback((drumId: DrumId) => {
    const prevTimer = hitTimersRef.current.get(drumId);
    if (prevTimer) window.clearTimeout(prevTimer);

    setHitDrums((prev) => ({ ...prev, [drumId]: Date.now() }));

    const t = window.setTimeout(() => {
      setHitDrums((prev) => {
        const copy = { ...prev };
        delete copy[drumId];
        return copy;
      });
      hitTimersRef.current.delete(drumId);
    }, 150);
    hitTimersRef.current.set(drumId, t);
  }, []);

  const triggerHit = useCallback(
    (drumId: DrumId, velocity = 0.94) => {
      drumEngine.trigger(drumId, { velocity });
      flashDrum(drumId);
      onUserHit?.(drumId, performance.now());
    },
    [flashDrum, onUserHit],
  );

  // Desktop keyboard playing + custom key rebinding
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }

      if (listeningDrum) {
        e.preventDefault();
        const normalized = e.code === 'Space' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : e.key;
        onUpdateSettings((curr) => ({
          ...curr,
          keyMap: { ...curr.keyMap, [listeningDrum]: normalized },
        }));
        setListeningDrum(null);
        return;
      }

      if (e.repeat) return;

      const pressed = e.code === 'Space' ? 'Space' : e.key.toUpperCase();
      for (const piece of DRUM_PIECES) {
        const bound = settings.keyMap[piece.id];
        if (bound && bound.toUpperCase() === pressed.toUpperCase()) {
          e.preventDefault();
          triggerHit(piece.id, 0.95);
          break;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [listeningDrum, onUpdateSettings, settings.keyMap, triggerHit]);

  const handlePadPointerDown = useCallback(
    (drumId: DrumId) => (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      // Pointer events natively support unlimited simultaneous multi-touch points on iOS & Android
      activePointersRef.current.set(e.pointerId, drumId);
      setActivePointerCount(activePointersRef.current.size);
      triggerHit(drumId, e.pressure > 0 ? Math.min(1.08, 0.72 + e.pressure * 0.45) : 0.95);
    },
    [triggerHit],
  );

  const handlePadPointerRelease = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    activePointersRef.current.delete(e.pointerId);
    setActivePointerCount(activePointersRef.current.size);
  }, []);

  const renderDrumPad = (drumId: DrumId, extraClass = '') => {
    const meta = DRUM_PIECE_MAP[drumId];
    const isHit = Boolean(hitDrums[drumId]);
    const isCue = activeCueSet.has(drumId);
    const isUpcoming = !isCue && upcomingSet.has(drumId);
    const isMuted = settings.muted[drumId];
    const keyLabel = formatKeyDisplay(settings.keyMap[drumId] ?? meta.defaultKey);

    const classes = [
      'drum-pad',
      drumId === 'snare' ? 'is-snare' : '',
      isHit ? 'is-hit' : '',
      isCue ? 'is-active-cue' : '',
      isUpcoming ? 'is-target' : '',
      extraClass,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <button
        key={drumId}
        type="button"
        className={classes}
        data-drum={drumId}
        aria-label={`${meta.nameZh} ${meta.nameEn}`}
        style={
          {
            '--pad-accent': meta.accentColor,
            '--pad-border': `${meta.accentColor}55`,
            '--pad-glow': `${meta.accentColor}80`,
            opacity: isMuted ? 0.45 : 1,
          } as React.CSSProperties
        }
        onPointerDown={handlePadPointerDown(drumId)}
        onPointerUp={handlePadPointerRelease}
        onPointerCancel={handlePadPointerRelease}
        onPointerLeave={handlePadPointerRelease}
      >
        {settings.visualMode === 'acoustic' ? (
          <div
            className={`acoustic-shell ${
              meta.category === 'cymbal' ? 'acoustic-cymbal-body' : 'acoustic-drum-body'
            } piece-${drumId}`}
          >
            {meta.category === 'cymbal' && (
              <>
                <span className="cymbal-bell" />
                <span className="cymbal-nut" />
              </>
            )}
            <span className="hit-ripple" />
            <span className="stick-flash" />
            {settings.showDrumLabels && (
              <span className="acoustic-label">{compact ? meta.shortZh : meta.nameZh}</span>
            )}
          </div>
        ) : (
          <div className="edrum-pad-body">
            <span className="edrum-led-bar" />
            <span className="edrum-name">{compact ? meta.shortZh : meta.nameZh}</span>
            {!compact && <span className="edrum-en">{meta.nameEn}</span>}
          </div>
        )}
        {settings.showKeyHints && !compact && <span className="key-badge">{keyLabel}</span>}
      </button>
    );
  };

  const renderFootPedal = (drumId: 'kick' | 'hihat-closed', title: string, subtitle: string) => {
    const isHit = Boolean(hitDrums[drumId]);
    const isCue = activeCueSet.has(drumId);
    const keyLabel = formatKeyDisplay(settings.keyMap[drumId] ?? DRUM_PIECE_MAP[drumId].defaultKey);

    return (
      <button
        type="button"
        data-drum={drumId}
        aria-label={title}
        className={`foot-pedal ${
          drumId === 'kick' ? 'foot-pedal-kick' : 'foot-pedal-hihat'
        } ${isHit ? 'is-hit' : ''} ${isCue ? 'is-active-cue' : ''}`}
        onPointerDown={handlePadPointerDown(drumId)}
        onPointerUp={handlePadPointerRelease}
        onPointerCancel={handlePadPointerRelease}
        onPointerLeave={handlePadPointerRelease}
      >
        <div className="pedal-meta">
          <span className="pedal-title">{title}</span>
          <span className="pedal-sub">{subtitle}</span>
        </div>
        <div className="pedal-beater">
          {drumId === 'kick' ? 'RF' : 'LF'}
        </div>
        {settings.showKeyHints && !compact && <span className="key-badge">{keyLabel}</span>}
      </button>
    );
  };

  return (
    <div className="drum-kit-wrap">
      {showToolbar && (
        <div className="kit-toolbar">
          <div className="seg-control" role="tablist" aria-label="视觉模式切换">
            <button
              type="button"
              role="tab"
              aria-selected={settings.visualMode === 'acoustic'}
              className={`seg-btn ${settings.visualMode === 'acoustic' ? 'active' : ''}`}
              onClick={() => onUpdateSettings((c) => ({ ...c, visualMode: 'acoustic' }))}
            >
              原声架子鼓
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={settings.visualMode === 'electronic'}
              className={`seg-btn ${settings.visualMode === 'electronic' ? 'active' : ''}`}
              onClick={() => onUpdateSettings((c) => ({ ...c, visualMode: 'electronic' }))}
            >
              电子鼓垫
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                onUpdateSettings((c) => ({
                  ...c,
                  orientation:
                    c.orientation === 'auto'
                      ? 'landscape'
                      : c.orientation === 'landscape'
                        ? 'portrait'
                        : 'auto',
                }))
              }
              title="切换竖屏/横屏布局"
            >
              <Smartphone size={13} />
              {settings.orientation === 'auto'
                ? '自适应'
                : settings.orientation === 'landscape'
                  ? '横屏布局'
                  : '竖屏布局'}
            </button>

            <button
              type="button"
              className={`btn btn-sm ${openDrawer === 'mixer' ? 'btn-ice' : 'btn-secondary'}`}
              onClick={() => setOpenDrawer((d) => (d === 'mixer' ? 'none' : 'mixer'))}
            >
              <Sliders size={13} />
              调音台
            </button>

            <button
              type="button"
              className={`btn btn-sm ${openDrawer === 'keys' ? 'btn-ice' : 'btn-secondary'}`}
              onClick={() => {
                setListeningDrum(null);
                setOpenDrawer((d) => (d === 'keys' ? 'none' : 'keys'));
              }}
            >
              <Keyboard size={13} />
              键位
            </button>
          </div>
        </div>
      )}

      <div
        className={`drum-stage mode-${settings.visualMode} ${compact ? 'compact kit-stage-compact' : ''}`}
      >
        {settings.visualMode === 'acoustic' && (
          <svg
            className="acoustic-stands-svg"
            viewBox="0 0 400 320"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <line x1="66" y1="42" x2="66" y2="270" stroke="#64748b" strokeWidth="3" />
            <line x1="334" y1="42" x2="334" y2="270" stroke="#64748b" strokeWidth="3" />
            <line x1="200" y1="90" x2="200" y2="265" stroke="#475569" strokeWidth="4" />
            <path d="M135 120 Q200 100 265 120" fill="none" stroke="#64748b" strokeWidth="3" />
          </svg>
        )}

        {effectiveOrientation === 'portrait' ? (
          <div className="kit-grid-portrait">
            {/* Row 1: Top Cymbals */}
            <div className="kit-row-cymbals">
              {renderDrumPad('crash')}
              {renderDrumPad('hihat-open')}
              {renderDrumPad('ride')}
            </div>

            {/* Row 2: Rack Toms */}
            <div className="kit-row-toms-two">
              {renderDrumPad('high-tom')}
              {renderDrumPad('mid-tom')}
            </div>

            {/* Row 3: Core Hands — Closed Hi-Hat, Hero Snare, Floor Tom */}
            <div className="kit-row-main">
              {renderDrumPad('hihat-closed')}
              {renderDrumPad('snare')}
              {renderDrumPad('floor-tom')}
            </div>

            {/* Row 4: Dedicated Virtual Foot Pedals */}
            <div className="kit-row-pedals">
              {renderFootPedal('hihat-closed', '踩镲踏板', '左脚闭合 · 截断开镲')}
              {renderFootPedal('kick', '底鼓踏板', '右脚踩击 · Bass Drum')}
            </div>
          </div>
        ) : (
          <div className="kit-grid-landscape">
            <div className="kit-land-top">
              {renderDrumPad('crash')}
              {renderDrumPad('hihat-open')}
              {renderDrumPad('high-tom')}
              {renderDrumPad('mid-tom')}
              {renderDrumPad('ride')}
            </div>
            <div className="kit-land-mid">
              {renderDrumPad('hihat-closed')}
              {renderDrumPad('snare')}
              {renderDrumPad('floor-tom')}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {renderFootPedal('kick', '底鼓踏板', '右脚 · Space')}
                {renderFootPedal('hihat-closed', '踩镲踏板', '左脚闭合截音')}
              </div>
            </div>
          </div>
        )}
      </div>

      {!compact && (
        <div className="multi-touch-hint">
          <span>支持多点触控：可双手同时击打踩镲/军鼓并配合底部虚拟底鼓踏板</span>
          <span>
            {activePointerCount > 1
              ? `当前多点触控：${activePointerCount} 指同时触发`
              : '闭合踩镲可自动截断开放踩镲延音'}
          </span>
        </div>
      )}

      {/* Mixer Drawer */}
      {openDrawer === 'mixer' && (
        <div className="studio-panel" style={{ marginTop: 12 }}>
          <div className="section-head">
            <h3 className="section-title">
              <Sliders size={15} color="var(--accent-orange)" />
              鼓件独立音量与静音平衡
            </h3>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                const defaults = createDefaultKitSettings();
                onUpdateSettings((c) => ({
                  ...c,
                  masterVolume: defaults.masterVolume,
                  volumes: defaults.volumes,
                  muted: defaults.muted,
                  orientation: defaults.orientation,
                }));
              }}
            >
              <RotateCcw size={13} />
              重置默认
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '8px 12px',
              background: 'var(--bg-inset)',
              borderRadius: 10,
              border: '1px solid var(--border-subtle)',
            }}
          >
            <Volume2 size={15} color="var(--accent-orange)" />
            <span style={{ fontSize: 13, fontWeight: 600, minWidth: 62 }}>总音量</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.masterVolume * 100)}
              onChange={(e) =>
                onUpdateSettings((c) => ({ ...c, masterVolume: Number(e.target.value) / 100 }))
              }
              style={{ flex: 1 }}
            />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, width: 38 }}>
              {Math.round(settings.masterVolume * 100)}%
            </span>
          </div>

          <div className="mixer-grid">
            {DRUM_PIECES.map((piece) => {
              const vol = Math.round((settings.volumes[piece.id] ?? 0.85) * 100);
              const isMuted = settings.muted[piece.id];
              return (
                <div key={piece.id} className="mixer-channel">
                  <div className="mixer-channel-top">
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{piece.nameZh}</span>
                    <button
                      type="button"
                      className={`btn btn-sm ${isMuted ? 'tag-red' : 'btn-ghost'}`}
                      onClick={() =>
                        onUpdateSettings((c) => ({
                          ...c,
                          muted: { ...c.muted, [piece.id]: !c.muted[piece.id] },
                        }))
                      }
                      aria-label={`静音 ${piece.nameZh}`}
                    >
                      {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                      {isMuted ? '已静音' : `${vol}%`}
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={vol}
                    onChange={(e) =>
                      onUpdateSettings((c) => ({
                        ...c,
                        volumes: { ...c.volumes, [piece.id]: Number(e.target.value) / 100 },
                      }))
                    }
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Keyboard Mapping Drawer */}
      {openDrawer === 'keys' && (
        <div className="studio-panel" style={{ marginTop: 12 }}>
          <div className="section-head" style={{ flexWrap: 'wrap' }}>
            <h3 className="section-title">
              <Keyboard size={15} color="var(--accent-ice)" />
              电脑键盘快捷键映射
            </h3>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  onUpdateSettings((c) => ({ ...c, showKeyHints: !c.showKeyHints }))
                }
              >
                {settings.showKeyHints ? '隐藏键帽提示' : '显示键帽提示'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  const defaults = createDefaultKitSettings();
                  onUpdateSettings((c) => ({ ...c, keyMap: defaults.keyMap }));
                  setListeningDrum(null);
                }}
              >
                <RotateCcw size={13} />
                恢复默认键位
              </button>
            </div>
          </div>

          <div className="mixer-grid">
            {DRUM_PIECES.map((piece) => {
              const isListening = listeningDrum === piece.id;
              return (
                <div key={piece.id} className="mixer-channel">
                  <div className="mixer-channel-top">
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{piece.nameZh}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{piece.nameEn}</div>
                    </div>
                    <button
                      type="button"
                      className={`keybind-btn ${isListening ? 'listening' : ''}`}
                      onClick={() => setListeningDrum(isListening ? null : piece.id)}
                    >
                      {isListening
                        ? '请按键...'
                        : formatKeyDisplay(settings.keyMap[piece.id] ?? piece.defaultKey)}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
