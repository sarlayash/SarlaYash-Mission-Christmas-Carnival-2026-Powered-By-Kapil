import { SaveState } from '../types/game';
import { computeEarnedBadgeIds, generateCertificateCode, normalizePlayerName } from '../data/badges';

const STORAGE_KEY = 'sarlayash_carnival_2026_v1';

export function createDefaultSaveState(): SaveState {
  const isTouch =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0);
  return {
    version: 1,
    playerName: 'Carnival Explorer',
    unlockedLevel: 1,
    totalScore: 0,
    totalGifts: 0,
    totalGreetings: 0,
    completedLevels: {},
    earnedBadgeIds: [],
    soundEnabled: true,
    musicEnabled: true,
    showTouchControls: Boolean(isTouch),
    certificateIssuedAt: null,
    certificateCode: null,
    lastPlayedLevel: 1,
  };
}

export function loadSaveState(): SaveState {
  if (typeof window === 'undefined') return createDefaultSaveState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSaveState();
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const defaults = createDefaultSaveState();
    const merged: SaveState = {
      ...defaults,
      ...parsed,
      playerName: normalizePlayerName(parsed.playerName ?? defaults.playerName),
      completedLevels: parsed.completedLevels ?? {},
      earnedBadgeIds: Array.isArray(parsed.earnedBadgeIds) ? parsed.earnedBadgeIds : [],
    };
    const completedCount = Object.values(merged.completedLevels).filter((l) => l.completed).length;
    merged.unlockedLevel = Math.min(
      15,
      Math.max(1, merged.unlockedLevel || 1, Math.min(15, completedCount + 1))
    );
    merged.lastPlayedLevel = Math.min(
      merged.unlockedLevel,
      Math.max(1, merged.lastPlayedLevel || 1)
    );
    merged.earnedBadgeIds = computeEarnedBadgeIds(completedCount);
    if (completedCount >= 1) {
      merged.certificateCode = generateCertificateCode(merged.playerName, completedCount, merged.totalScore);
      if (!merged.certificateIssuedAt) {
        merged.certificateIssuedAt = new Date().toISOString();
      }
    }
    return merged;
  } catch {
    return createDefaultSaveState();
  }
}

export function persistSaveState(state: SaveState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function clearSaveState(): SaveState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  return createDefaultSaveState();
}

export function recordLevelCompletion(
  prev: SaveState,
  levelId: number,
  score: number,
  giftsCollected: number,
  greetingsCount: number,
  elapsedSec: number,
  stars: number
): SaveState {
  const existing = prev.completedLevels[levelId];
  const updatedProgress = {
    levelId,
    completed: true,
    stars: Math.max(existing?.stars ?? 0, stars),
    bestScore: Math.max(existing?.bestScore ?? 0, score),
    bestTimeSec: existing?.bestTimeSec ? Math.min(existing.bestTimeSec, elapsedSec) : elapsedSec,
    dsaSolved: true,
    giftsCollected: Math.max(existing?.giftsCollected ?? 0, giftsCollected),
  };

  const completedLevels = {
    ...prev.completedLevels,
    [levelId]: updatedProgress,
  };

  const completedValues = Object.values(completedLevels);
  const completedCount = completedValues.filter((l) => l.completed).length;
  const totalScore = completedValues.reduce((sum, l) => sum + l.bestScore, 0);
  const totalGifts = completedValues.reduce((sum, l) => sum + l.giftsCollected, 0);
  const unlockedLevel = Math.min(15, Math.max(prev.unlockedLevel, levelId + 1, completedCount + 1));
  const earnedBadgeIds = computeEarnedBadgeIds(completedCount);
  const certificateIssuedAt = prev.certificateIssuedAt ?? new Date().toISOString();
  const certificateCode = generateCertificateCode(prev.playerName, completedCount, totalScore);

  const next: SaveState = {
    ...prev,
    completedLevels,
    totalScore,
    totalGifts,
    totalGreetings: prev.totalGreetings + greetingsCount,
    unlockedLevel,
    earnedBadgeIds,
    certificateIssuedAt,
    certificateCode,
    lastPlayedLevel: Math.min(15, levelId + 1),
  };
  persistSaveState(next);
  return next;
}
