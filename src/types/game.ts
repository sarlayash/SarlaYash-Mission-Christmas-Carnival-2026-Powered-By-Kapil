export type GameScreen =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'DSA_ACTIVITY'
  | 'LEVEL_COMPLETE'
  | 'VICTORY_FINALE';

export type DsaActivityType =
  | 'array_index'
  | 'linear_search'
  | 'binary_search'
  | 'stack_lifo'
  | 'queue_fifo'
  | 'linked_list'
  | 'bubble_sort'
  | 'selection_sort'
  | 'insertion_sort'
  | 'hash_table'
  | 'two_pointers'
  | 'sliding_window'
  | 'binary_tree'
  | 'bfs_path'
  | 'priority_heap';

export type NpcKind =
  | 'santa'
  | 'elf'
  | 'child_red'
  | 'child_blue'
  | 'family'
  | 'reindeer'
  | 'rudolph'
  | 'baker';

export type PropKind =
  | 'cottage_warm'
  | 'cottage_pine'
  | 'stall_cocoa'
  | 'stall_bakery'
  | 'stall_toys'
  | 'stall_candy'
  | 'tree_decorated'
  | 'tree_pine'
  | 'snowman'
  | 'lamp'
  | 'arch_carnival'
  | 'ferris_wheel'
  | 'sleigh_parked';

export type CollectibleKind = 'gift' | 'cocoa' | 'cookie' | 'candy_cane' | 'star' | 'bell';

export interface PlatformDef {
  x: number;
  y: number;
  w: number;
  kind: 'wood' | 'roof' | 'snow_ledge' | 'moving';
  moveRange?: number;
  moveSpeed?: number;
}

export interface NpcDef {
  id: string;
  kind: NpcKind;
  name: string;
  x: number;
  y: number;
  greeting: string;
  isStation?: boolean;
  patrolRange?: number;
}

export interface PropDef {
  kind: PropKind;
  x: number;
  y: number;
  scale?: number;
}

export interface CollectibleDef {
  id: string;
  kind: CollectibleKind;
  x: number;
  y: number;
  points: number;
}

export interface DsaChallengeConfig {
  type: DsaActivityType;
  topicLabel: string;
  stationName: string;
  prompt: string;
  hint: string;
  complexity: string;
  values: number[];
  target?: number;
  labels?: string[];
  traversalOrder?: 'preorder' | 'inorder';
}

export interface LevelConfig {
  id: number;
  title: string;
  district: string;
  storyGoal: string;
  worldWidth: number;
  skyTop: string;
  skyBottom: string;
  auroraTint: number;
  timeOfDay: 'twilight' | 'aurora' | 'starlight' | 'dawn';
  requiredGifts: number;
  hasFlyingSleigh?: boolean;
  isFinale?: boolean;
  platforms: PlatformDef[];
  props: PropDef[];
  npcs: NpcDef[];
  collectibles: CollectibleDef[];
  dsa: DsaChallengeConfig;
}

export interface LevelProgress {
  levelId: number;
  completed: boolean;
  stars: number;
  bestScore: number;
  bestTimeSec: number;
  dsaSolved: boolean;
  giftsCollected: number;
}

export interface SaveState {
  version: number;
  playerName: string;
  unlockedLevel: number;
  totalScore: number;
  totalGifts: number;
  totalGreetings: number;
  completedLevels: Record<number, LevelProgress>;
  earnedBadgeIds: string[];
  soundEnabled: boolean;
  musicEnabled: boolean;
  showTouchControls: boolean;
  certificateIssuedAt: string | null;
  certificateCode: string | null;
  lastPlayedLevel: number;
  completedTriviaLevels?: number[];
  bonusWheelSpinsUsed?: number;
  bonusWheelPoints?: number;
  bonusPrizes?: string[];
  googleUid?: string;
  googleEmail?: string;
}

export interface BadgeDef {
  id: string;
  title: string;
  subtitle: string;
  requiredLevels: number;
  accentHex: string;
  ribbonHex: string;
  sealSymbol: string;
}

export interface HudSnapshot {
  levelId: number;
  giftsCollected: number;
  giftsTotal: number;
  giftsRequired: number;
  score: number;
  greetingsCount: number;
  elapsedSec: number;
  dsaUnlocked: boolean;
  dsaSolved: boolean;
  nearbyPrompt: {
    id: string;
    label: string;
    kind: 'npc' | 'station' | 'sleigh';
    greeting?: string;
  } | null;
  toastText: string | null;
  playerState: 'idle' | 'walk' | 'jump' | 'fall' | 'cheer';
  guideTarget?: {
    label: string;
    direction: 'left' | 'right';
    ready: boolean;
  } | null;
}
