import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Disc3,
  Home,
  Music2,
  User,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { drumEngine, type EngineLoadState } from './audio/drumEngine';
import {
  applyPracticeSeconds,
  createDefaultProgress,
  loadProgress,
  recordBeatSession,
  recordRudimentSession,
  recordSongSectionPractice,
  saveProgress,
  toggleLessonCompletion,
  updateKitSettings,
  updateLastVisited,
} from './storage/progressStore';
import type { KitSettings, LearnSubView, NavTab, UserProgress } from './types/drum';
import { HomeView } from './views/HomeView';
import { LearnView } from './views/LearnView';
import { ProfileView } from './views/ProfileView';
import { SongsView } from './views/SongsView';
import { StudioView, type StudioSubMode } from './views/StudioView';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [learnSubView, setLearnSubView] = useState<LearnSubView>('overview');
  const [learnItemId, setLearnItemId] = useState<string | undefined>(undefined);
  const [studioMode, setStudioMode] = useState<StudioSubMode>('kit');
  const [selectedSongId, setSelectedSongId] = useState<string | undefined>(undefined);

  const [progress, setProgress] = useState<UserProgress>(() => createDefaultProgress());
  const [hydrated, setHydrated] = useState(false);
  const [audioState, setAudioState] = useState<EngineLoadState>(() => drumEngine.getState());
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const saveTimerRef = useRef<number | null>(null);

  // Hydrate persisted IndexedDB / LocalStorage progress on startup
  useEffect(() => {
    void loadProgress().then((loaded) => {
      setProgress(loaded);
      setHydrated(true);
    });
  }, []);

  // Debounced persist whenever progress changes after hydration
  useEffect(() => {
    if (!hydrated) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      void saveProgress(progress);
    }, 200);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [hydrated, progress]);

  // Preload 9 real acoustic drum samples + handle iOS Safari first-gesture audio unlock
  useEffect(() => {
    const unsub = drumEngine.subscribeState(setAudioState);
    void drumEngine.preloadAll();

    const unlockOnce = () => {
      void drumEngine.unlock();
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });

    return () => {
      unsub();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, []);

  // Track active studio drum playing seconds smoothly
  useEffect(() => {
    let lastHitMs = 0;
    const unsub = drumEngine.subscribeHits(() => {
      const now = Date.now();
      if (now - lastHitMs >= 15000) {
        lastHitMs = now;
        setProgress((prev) => applyPracticeSeconds(prev, 15));
      }
    });
    return unsub;
  }, []);

  // Online / Offline network awareness & PWA beforeinstallprompt capture
  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  const handleUpdateKitSettings = useCallback(
    (updater: (curr: KitSettings) => KitSettings) => {
      setProgress((prev) => updateKitSettings(prev, updater));
    },
    [],
  );

  const handleOpenLearnView = useCallback(
    (sub: LearnSubView, itemId?: string, label?: string) => {
      setActiveTab('learn');
      setLearnSubView(sub);
      setLearnItemId(itemId);
      if (label) {
        setProgress((prev) =>
          updateLastVisited(prev, { tab: 'learn', learnView: sub, itemId, label }),
        );
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  const handleOpenStudioMode = useCallback((mode: StudioSubMode) => {
    setActiveTab('studio');
    setStudioMode(mode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenSong = useCallback((songId: string) => {
    setActiveTab('songs');
    setSelectedSongId(songId);
    setProgress((prev) =>
      updateLastVisited(prev, { tab: 'songs', itemId: songId, label: '歌曲学习中心 · 继续练曲' }),
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const navItems: { id: NavTab; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
    { id: 'home', label: '首页', icon: Home },
    { id: 'learn', label: '学习', icon: BookOpen },
    { id: 'studio', label: '鼓组', icon: Disc3 },
    { id: 'songs', label: '曲目', icon: Music2 },
    { id: 'profile', label: '我的', icon: User },
  ];

  return (
    <div className="app-shell">
      {/* Safe-Area Sticky Top Header */}
      <header className="app-header">
        <div className="app-header-inner">
          <button
            type="button"
            className="brand-mark"
            onClick={() => setActiveTab('home')}
            aria-label="回到 Drum Academy 首页"
          >
            <div className="brand-logo" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 32 32">
                <circle cx="16" cy="17" r="10" fill="none" stroke="#cbd5e1" strokeWidth="2.4" />
                <circle cx="16" cy="17" r="7" fill="#e2dacb" />
                <line x1="6" y1="7" x2="15" y2="16" stroke="#f97316" strokeWidth="2.6" strokeLinecap="round" />
                <line x1="26" y1="7" x2="17" y2="16" stroke="#f97316" strokeWidth="2.6" strokeLinecap="round" />
              </svg>
            </div>
            <div className="brand-titles">
              <span className="brand-en">Drum Academy</span>
              <span className="brand-zh">架子鼓自学课堂</span>
            </div>
          </button>

          <div className="header-actions">
            {isOffline && (
              <span className="audio-pill" title="当前处于离线状态，核心课程与原声鼓组仍可正常使用">
                <WifiOff size={12} color="#f59e0b" />
                离线模式
              </span>
            )}
            <button
              type="button"
              className={`audio-pill ${
                audioState.unlocked && audioState.status === 'ready'
                  ? 'ready'
                  : 'needs-unlock'
              }`}
              onClick={() => {
                void drumEngine.unlock();
                if (audioState.status !== 'ready') {
                  void drumEngine.preloadAll();
                }
              }}
            >
              <Volume2 size={12} />
              {audioState.status === 'ready'
                ? audioState.unlocked
                  ? '原声鼓就绪'
                  : '点此启音'
                : `加载采样 ${audioState.loadedCount}/${audioState.totalCount}`}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className={`app-main ${activeTab === 'studio' ? 'studio-mode' : ''}`}>
        {activeTab === 'home' && (
          <HomeView
            progress={progress}
            onNavigateTab={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenLearnView={handleOpenLearnView}
            onOpenStudioMode={handleOpenStudioMode}
            onOpenSong={handleOpenSong}
          />
        )}

        {activeTab === 'learn' && (
          <LearnView
            subView={learnSubView}
            initialItemId={learnItemId}
            progress={progress}
            kitSettings={progress.kitSettings}
            onChangeSubView={handleOpenLearnView}
            onUpdateKitSettings={handleUpdateKitSettings}
            onToggleLessonDone={(lessonId) =>
              setProgress((prev) => toggleLessonCompletion(prev, lessonId))
            }
            onSaveRudiment={(rudId, bpm, acc) =>
              setProgress((prev) => recordRudimentSession(prev, rudId, bpm, acc))
            }
            onSaveBeat={(beatId, bpm, acc) =>
              setProgress((prev) => recordBeatSession(prev, beatId, bpm, acc))
            }
          />
        )}

        {activeTab === 'studio' && (
          <StudioView
            mode={studioMode}
            onChangeMode={setStudioMode}
            kitSettings={progress.kitSettings}
            onUpdateKitSettings={handleUpdateKitSettings}
            onPracticeSeconds={(sec) =>
              setProgress((prev) => applyPracticeSeconds(prev, sec))
            }
          />
        )}

        {activeTab === 'songs' && (
          <SongsView
            initialSongId={selectedSongId}
            kitSettings={progress.kitSettings}
            songRecords={progress.songRecords}
            onUpdateKitSettings={handleUpdateKitSettings}
            onSaveSongSection={(songId, secId, bpm, acc) =>
              setProgress((prev) => recordSongSectionPractice(prev, songId, secId, bpm, acc))
            }
            onClearInitialSong={() => setSelectedSongId(undefined)}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            progress={progress}
            audioState={audioState}
            canInstallPwa={Boolean(installPrompt)}
            onInstallPwa={handleInstallPwa}
            onChangeDailyGoal={(minutes) =>
              setProgress((prev) => ({ ...prev, dailyGoalMinutes: minutes }))
            }
            onUpdateKitSettings={handleUpdateKitSettings}
            onResetProgress={() => {
              const fresh = createDefaultProgress();
              setProgress(fresh);
              void saveProgress(fresh);
            }}
          />
        )}
      </main>

      {/* Safe-Area Mobile Bottom Navigation (5 Tabs) */}
      <nav className="bottom-nav" aria-label="主导航">
        <div className="bottom-nav-inner">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${active ? 'active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  if (item.id === 'learn' && activeTab === 'learn') {
                    setLearnSubView('overview');
                  }
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default App;
