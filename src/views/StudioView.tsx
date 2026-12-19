import React from 'react';
import { Disc3, Gauge, Mic } from 'lucide-react';
import { VirtualDrumKit } from '../components/DrumKit/VirtualDrumKit';
import { MetronomePanel } from '../components/Metronome/MetronomePanel';
import { MicRecognitionPanel } from '../components/Mic/MicRecognitionPanel';
import type { KitSettings } from '../types/drum';

export type StudioSubMode = 'kit' | 'metronome' | 'mic';

interface StudioViewProps {
  mode: StudioSubMode;
  onChangeMode: (mode: StudioSubMode) => void;
  kitSettings: KitSettings;
  onUpdateKitSettings: (updater: (curr: KitSettings) => KitSettings) => void;
  onPracticeSeconds: (sec: number) => void;
}

export const StudioView: React.FC<StudioViewProps> = ({
  mode,
  onChangeMode,
  kitSettings,
  onUpdateKitSettings,
  onPracticeSeconds,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div className="seg-control" style={{ width: '100%', justifyContent: 'space-between' }}>
          <button
            type="button"
            className={`seg-btn ${mode === 'kit' ? 'active' : ''}`}
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => onChangeMode('kit')}
          >
            <Disc3 size={14} />
            虚拟架子鼓
          </button>
          <button
            type="button"
            className={`seg-btn ${mode === 'metronome' ? 'active' : ''}`}
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => onChangeMode('metronome')}
          >
            <Gauge size={14} />
            精准节拍器
          </button>
          <button
            type="button"
            className={`seg-btn ${mode === 'mic' ? 'active' : ''}`}
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => onChangeMode('mic')}
          >
            <Mic size={14} />
            真鼓监听
          </button>
        </div>
      </div>

      {mode === 'kit' && (
        <VirtualDrumKit
          settings={kitSettings}
          onUpdateSettings={onUpdateKitSettings}
          showToolbar
          onUserHit={() => {
            // Small lightweight activity hook handled smoothly
          }}
        />
      )}

      {mode === 'metronome' && <MetronomePanel onPracticeTick={onPracticeSeconds} />}

      {mode === 'mic' && <MicRecognitionPanel />}
    </div>
  );
};
