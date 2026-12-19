import { openDB, type IDBPDatabase } from 'idb';
import { DEFAULT_KEY_MAP, DEFAULT_MUTED, DEFAULT_VOLUMES } from '../data/drumPieces';
import type {
  BeatRecord,
  DrumId,
  KitSettings,
  LastVisitedState,
  RudimentRecord,
  SongRecord,
  UserProgress,
} from '../types/drum';

const DB_NAME = 'drum-academy-db';
const STORE_NAME = 'progress';
const RECORD_KEY = 'user-progress-v1';
const LS_FALLBACK_KEY = 'drum-academy-progress-v1';

export function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDefaultKitSettings(): KitSettings {
  return {
    visualMode: 'acoustic',
    orientation: 'auto',
    masterVolume: 0.9,
    volumes: { ...DEFAULT_VOLUMES },
    muted: { ...DEFAULT_MUTED },
    keyMap: { ...DEFAULT_KEY_MAP },
    showKeyHints: true,
    showDrumLabels: true,
  };
}

export function createDefaultProgress(): UserProgress {
  return {
    completedLessonIds: [],
    totalPracticeSeconds: 0,
    todayPracticeSeconds: 0,
    todayDate: getTodayKey(),
    streakDays: 0,
    lastPracticeDate: null,
    dailyGoalMinutes: 15,
    rudimentRecords: {},
    beatRecords: {},
    songRecords: {},
    recentSongIds: [],
    lastVisited: {
      tab: 'learn',
      learnView: 'basics',
      itemId: 'ch1-l1',
      label: '第一章：认识架子鼓的诞生与演变',
    },
    kitSettings: createDefaultKitSettings(),
  };
}

let dbPromise: Promise<IDBPDatabase> | null = null;

async function getDb(): Promise<IDBPDatabase | null> {
  if (typeof indexedDB === 'undefined') return null;
  try {
    if (!dbPromise) {
      dbPromise = openDB(DB_NAME, 1, {
        upgrade(db) {
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        },
      });
    }
    return await dbPromise;
  } catch {
    return null;
  }
}

function normalizeProgress(raw: Partial<UserProgress> | null | undefined): UserProgress {
  const base = createDefaultProgress();
  if (!raw) return base;
  const today = getTodayKey();
  const sameDay = raw.todayDate === today;

  // Keep streak alive if practiced today or yesterday
  const yesterday = getYesterdayKey();
  const streakValid =
    raw.lastPracticeDate === today || raw.lastPracticeDate === yesterday;

  return {
    ...base,
    ...raw,
    todayDate: today,
    todayPracticeSeconds: sameDay ? (raw.todayPracticeSeconds ?? 0) : 0,
    streakDays: streakValid ? (raw.streakDays ?? 0) : 0,
    kitSettings: {
      ...base.kitSettings,
      ...(raw.kitSettings ?? {}),
      volumes: {
        ...DEFAULT_VOLUMES,
        ...(raw.kitSettings?.volumes ?? {}),
      },
      muted: {
        ...DEFAULT_MUTED,
        ...(raw.kitSettings?.muted ?? {}),
      },
      keyMap: {
        ...DEFAULT_KEY_MAP,
        ...(raw.kitSettings?.keyMap ?? {}),
      },
    },
    lastVisited: raw.lastVisited ?? base.lastVisited,
    completedLessonIds: Array.isArray(raw.completedLessonIds) ? raw.completedLessonIds : [],
    rudimentRecords: raw.rudimentRecords ?? {},
    beatRecords: raw.beatRecords ?? {},
    songRecords: raw.songRecords ?? {},
    recentSongIds: Array.isArray(raw.recentSongIds) ? raw.recentSongIds : [],
  };
}

export async function loadProgress(): Promise<UserProgress> {
  const db = await getDb();
  if (db) {
    try {
      const stored = (await db.get(STORE_NAME, RECORD_KEY)) as Partial<UserProgress> | undefined;
      if (stored) {
        return normalizeProgress(stored);
      }
    } catch {
      // Fallback to localStorage
    }
  }
  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      return normalizeProgress(JSON.parse(raw) as Partial<UserProgress>);
    }
  } catch {
    // Ignore storage errors
  }
  return createDefaultProgress();
}

export async function saveProgress(progress: UserProgress): Promise<void> {
  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota errors
  }
  const db = await getDb();
  if (db) {
    try {
      await db.put(STORE_NAME, progress, RECORD_KEY);
    } catch {
      // Ignore IDB errors
    }
  }
}

export function applyPracticeSeconds(prev: UserProgress, deltaSeconds: number): UserProgress {
  if (deltaSeconds <= 0) return prev;
  const today = getTodayKey();
  const yesterday = getYesterdayKey();
  const isNewDay = prev.todayDate !== today;
  const todaySeconds = (isNewDay ? 0 : prev.todayPracticeSeconds) + deltaSeconds;

  let streakDays = prev.streakDays;
  if (prev.lastPracticeDate !== today) {
    if (prev.lastPracticeDate === yesterday) {
      streakDays = prev.streakDays + 1;
    } else {
      streakDays = Math.max(1, prev.lastPracticeDate === null ? 1 : 1);
    }
  }

  return {
    ...prev,
    todayDate: today,
    todayPracticeSeconds: todaySeconds,
    totalPracticeSeconds: prev.totalPracticeSeconds + deltaSeconds,
    lastPracticeDate: today,
    streakDays,
  };
}

export function toggleLessonCompletion(prev: UserProgress, lessonId: string): UserProgress {
  const exists = prev.completedLessonIds.includes(lessonId);
  const completedLessonIds = exists
    ? prev.completedLessonIds.filter((id) => id !== lessonId)
    : [...prev.completedLessonIds, lessonId];
  return applyPracticeSeconds({ ...prev, completedLessonIds }, exists ? 0 : 60);
}

export function recordRudimentSession(
  prev: UserProgress,
  rudimentId: string,
  bpm: number,
  accuracy: number,
): UserProgress {
  const existing: RudimentRecord | undefined = prev.rudimentRecords[rudimentId];
  const next: RudimentRecord = {
    bestBpm: Math.max(existing?.bestBpm ?? 0, bpm),
    bestAccuracy: Math.max(existing?.bestAccuracy ?? 0, accuracy),
    sessions: (existing?.sessions ?? 0) + 1,
    lastPracticedAt: new Date().toISOString(),
  };
  return applyPracticeSeconds(
    {
      ...prev,
      rudimentRecords: {
        ...prev.rudimentRecords,
        [rudimentId]: next,
      },
    },
    30,
  );
}

export function recordBeatSession(
  prev: UserProgress,
  beatId: string,
  bpm: number,
  accuracy: number,
): UserProgress {
  const existing: BeatRecord | undefined = prev.beatRecords[beatId];
  const mastered = Boolean(existing?.mastered) || accuracy >= 75;
  const next: BeatRecord = {
    mastered,
    bestAccuracy: Math.max(existing?.bestAccuracy ?? 0, accuracy),
    bestBpm: Math.max(existing?.bestBpm ?? 0, bpm),
    sessions: (existing?.sessions ?? 0) + 1,
  };
  return applyPracticeSeconds(
    {
      ...prev,
      beatRecords: {
        ...prev.beatRecords,
        [beatId]: next,
      },
    },
    30,
  );
}

export function recordSongSectionPractice(
  prev: UserProgress,
  songId: string,
  sectionId: string,
  bpm: number,
  accuracy: number,
): UserProgress {
  const existing: SongRecord | undefined = prev.songRecords[songId];
  const completedSet = new Set(existing?.completedSectionIds ?? []);
  if (accuracy >= 65) {
    completedSet.add(sectionId);
  }
  const nextRecord: SongRecord = {
    completedSectionIds: Array.from(completedSet),
    bestAccuracy: Math.max(existing?.bestAccuracy ?? 0, accuracy),
    bestBpm: Math.max(existing?.bestBpm ?? 0, bpm),
    lastPlayedAt: new Date().toISOString(),
  };
  const recentSongIds = [songId, ...prev.recentSongIds.filter((id) => id !== songId)].slice(0, 6);
  return applyPracticeSeconds(
    {
      ...prev,
      songRecords: {
        ...prev.songRecords,
        [songId]: nextRecord,
      },
      recentSongIds,
    },
    30,
  );
}

export function updateLastVisited(prev: UserProgress, lastVisited: LastVisitedState): UserProgress {
  return { ...prev, lastVisited };
}

export function updateKitSettings(
  prev: UserProgress,
  updater: (curr: KitSettings) => KitSettings,
): UserProgress {
  return {
    ...prev,
    kitSettings: updater(prev.kitSettings),
  };
}

export function computeCurrentStage(progress: UserProgress): {
  stageNumber: number;
  title: string;
  subtitle: string;
} {
  const lessons = progress.completedLessonIds.length;
  const rudiments = Object.keys(progress.rudimentRecords).length;
  const beats = Object.values(progress.beatRecords).filter((b) => b.mastered).length;
  const songs = Object.keys(progress.songRecords).length;

  if (songs >= 4 && beats >= 10) {
    return { stageNumber: 4, title: '进阶乐队演奏', subtitle: '掌握复杂律动、过门与完整歌曲演奏' };
  }
  if (beats >= 5 || songs >= 1) {
    return { stageNumber: 3, title: '节奏与歌曲实战', subtitle: '手脚协调进阶，进入经典摇滚与流行曲目' };
  }
  if (lessons >= 4 || rudiments >= 2) {
    return { stageNumber: 2, title: '基本功与鼓谱识读', subtitle: '强化单击/双击/复合跳与鼓谱联动练习' };
  }
  return { stageNumber: 1, title: '零基础入门启蒙', subtitle: '认识鼓件、正确握棒坐姿与第一套节奏' };
}

export function updateSingleKeyBinding(
  settings: KitSettings,
  drumId: DrumId,
  newKey: string,
): KitSettings {
  return {
    ...settings,
    keyMap: {
      ...settings.keyMap,
      [drumId]: newKey,
    },
  };
}
