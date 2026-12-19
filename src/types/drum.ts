export type DrumId =
  | 'kick'
  | 'snare'
  | 'high-tom'
  | 'mid-tom'
  | 'floor-tom'
  | 'hihat-closed'
  | 'hihat-open'
  | 'crash'
  | 'ride';

export type KitVisualMode = 'acoustic' | 'electronic';
export type KitOrientation = 'auto' | 'portrait' | 'landscape';
export type TimeSignature = '4/4' | '3/4' | '2/4';
export type RhythmFeel = 'straight' | 'swing' | 'shuffle';
export type StickHand = 'R' | 'L' | 'RF' | 'LF';

export type NavTab = 'home' | 'learn' | 'studio' | 'songs' | 'profile';

export type LearnSubView =
  | 'overview'
  | 'basics'
  | 'sticks'
  | 'rudiments'
  | 'theory'
  | 'beats';

export interface DrumPieceMeta {
  id: DrumId;
  nameZh: string;
  nameEn: string;
  shortZh: string;
  category: 'drum' | 'cymbal';
  sampleFile: string;
  defaultKey: string;
  accentColor: string;
  /** Standard percussion staff vertical slot (0 = above top line, 10 = below bottom line) */
  staffSlot: number;
  noteHead: 'normal' | 'x' | 'open-x' | 'crash-x';
  roleSummary: string;
  soundCharacter: string;
  playingTip: string;
  pitchHint: string;
}

export interface PatternHit {
  drum: DrumId;
  hand?: StickHand;
  accent?: boolean;
  ghost?: boolean;
  flam?: boolean;
  drag?: boolean;
  buzz?: boolean;
}

export interface PatternStep {
  /** 0-based index within the pattern */
  index: number;
  hits: PatternHit[];
  /** Optional explicit syllable count label e.g. '1', '&', 'e', 'a' */
  countLabel?: string;
}

export interface DrumPattern {
  id: string;
  title: string;
  subtitle: string;
  category:
    | 'rudiment'
    | 'theory'
    | 'stage1'
    | 'stage2'
    | 'stage3'
    | 'stage4'
    | 'song';
  difficulty: '入门' | '初级' | '中级' | '进阶';
  bpmDefault: number;
  bpmMin: number;
  bpmMax: number;
  timeSignature: TimeSignature;
  /** Steps per beat: 2 (8th), 3 (triplet/shuffle), 4 (16th), 1 (quarter) */
  stepsPerBeat: 1 | 2 | 3 | 4;
  bars: number;
  feel: RhythmFeel;
  steps: PatternStep[];
  stickingSummary?: string;
  teachingNote: string;
}

export interface RudimentLesson {
  id: string;
  stage: 1 | 2;
  nameEn: string;
  nameZh: string;
  stickingPattern: string[];
  accentIndices?: number[];
  description: string;
  techniquePoints: string[];
  commonMistakes: string[];
  targetBpm: number;
  pattern: DrumPattern;
}

export interface SongSection {
  id: string;
  name: string;
  bars: number;
  tip: string;
  pattern: DrumPattern;
}

export interface SongTrack {
  id: string;
  title: string;
  subtitle: string;
  genre: string;
  difficulty: '入门' | '初级' | '中级' | '进阶';
  bpm: number;
  timeSignature: TimeSignature;
  durationHint: string;
  description: string;
  sections: SongSection[];
}

export interface CourseIllustration {
  type:
    | 'kit-anatomy'
    | 'timeline'
    | 'acoustic-vs-edrum'
    | 'stick-anatomy'
    | 'grip-compare'
    | 'rebound-arc'
    | 'posture-guide'
    | 'foot-technique'
    | 'note-tree'
    | 'staff-map';
  caption: string;
}

export interface CourseLesson {
  id: string;
  chapterId: string;
  title: string;
  durationMin: number;
  summary: string;
  keyTerms: { term: string; explanation: string }[];
  paragraphs: string[];
  bulletPoints: string[];
  practiceTip: string;
  illustration?: CourseIllustration;
  demoDrums?: DrumId[];
  demoPatternId?: string;
}

export interface CourseChapter {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  lessons: CourseLesson[];
}

export interface KitSettings {
  visualMode: KitVisualMode;
  orientation: KitOrientation;
  masterVolume: number;
  volumes: Record<DrumId, number>;
  muted: Record<DrumId, boolean>;
  keyMap: Record<DrumId, string>;
  showKeyHints: boolean;
  showDrumLabels: boolean;
}

export interface RudimentRecord {
  bestBpm: number;
  sessions: number;
  bestAccuracy: number;
  lastPracticedAt: string;
}

export interface BeatRecord {
  mastered: boolean;
  bestAccuracy: number;
  bestBpm: number;
  sessions: number;
}

export interface SongRecord {
  completedSectionIds: string[];
  bestAccuracy: number;
  bestBpm: number;
  lastPlayedAt: string;
}

export interface LastVisitedState {
  tab: NavTab;
  learnView?: LearnSubView;
  itemId?: string;
  label: string;
}

export interface UserProgress {
  completedLessonIds: string[];
  totalPracticeSeconds: number;
  todayPracticeSeconds: number;
  todayDate: string;
  streakDays: number;
  lastPracticeDate: string | null;
  dailyGoalMinutes: number;
  rudimentRecords: Record<string, RudimentRecord>;
  beatRecords: Record<string, BeatRecord>;
  songRecords: Record<string, SongRecord>;
  recentSongIds: string[];
  lastVisited: LastVisitedState;
  kitSettings: KitSettings;
}
