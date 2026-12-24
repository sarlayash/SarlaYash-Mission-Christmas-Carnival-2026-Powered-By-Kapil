import { doc, getDoc, setDoc } from 'firebase/firestore';
import { SaveState } from '../types/game';
import { computeEarnedBadgeIds, generateCertificateCode, normalizePlayerName } from '../data/badges';
import { auth, db } from '../lib/firebase';

const BASE_STORAGE_KEY = 'sarlayash_carnival_2026_v1';

function storageKey(uid?: string): string {
  return uid ? `${BASE_STORAGE_KEY}_${uid}` : BASE_STORAGE_KEY;
}

export function getEarnedWheelSpins(save: SaveState): number {
  const completedCount = Object.values(save.completedLevels).filter((l) => l.completed).length;
  // Earn a bonus wheel spin after completing 5, 10, and 15 levels!
  let earned = 0;
  if (completedCount >= 5) earned += 1;
  if (completedCount >= 10) earned += 1;
  if (completedCount >= 15) earned += 1;
  return earned;
}

export function getAvailableWheelSpins(save: SaveState): number {
  return Math.max(0, getEarnedWheelSpins(save) - (save.bonusWheelSpinsUsed ?? 0));
}

export function createDefaultSaveState(uid?: string, email?: string, displayName?: string): SaveState {
  return {
    version: 1,
    playerName: normalizePlayerName(displayName ?? 'Carnival Explorer'),
    unlockedLevel: 1,
    totalScore: 0,
    totalGifts: 0,
    totalGreetings: 0,
    completedLevels: {},
    earnedBadgeIds: [],
    soundEnabled: true,
    musicEnabled: true,
    showTouchControls: true,
    certificateIssuedAt: null,
    certificateCode: null,
    lastPlayedLevel: 1,
    completedTriviaLevels: [],
    bonusWheelSpinsUsed: 0,
    bonusWheelPoints: 0,
    bonusPrizes: [],
    googleUid: uid,
    googleEmail: email,
  };
}

function normalizeLoadedSave(parsed: Partial<SaveState>, defaults: SaveState): SaveState {
  const completedTriviaLevels = Array.isArray(parsed.completedTriviaLevels)
    ? Array.from(new Set(parsed.completedTriviaLevels.filter((n) => typeof n === 'number' && n >= 1 && n <= 15)))
    : [];
  const merged: SaveState = {
    ...defaults,
    ...parsed,
    playerName: normalizePlayerName(parsed.playerName ?? defaults.playerName),
    completedLevels: parsed.completedLevels ?? {},
    earnedBadgeIds: Array.isArray(parsed.earnedBadgeIds) ? parsed.earnedBadgeIds : [],
    completedTriviaLevels,
    bonusWheelSpinsUsed: Math.max(0, Number(parsed.bonusWheelSpinsUsed ?? 0) || 0),
    bonusWheelPoints: Math.max(0, Number(parsed.bonusWheelPoints ?? 0) || 0),
    bonusPrizes: Array.isArray(parsed.bonusPrizes) ? parsed.bonusPrizes.slice(0, 12) : [],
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
  const levelScore = Object.values(merged.completedLevels).reduce((sum, l) => sum + (l.bestScore || 0), 0);
  const triviaScore = completedTriviaLevels.length * 150;
  merged.totalScore = Math.max(merged.totalScore || 0, levelScore + triviaScore + (merged.bonusWheelPoints ?? 0));
  merged.earnedBadgeIds = computeEarnedBadgeIds(completedCount);
  if (completedCount >= 1) {
    merged.certificateCode = generateCertificateCode(merged.playerName, completedCount, merged.totalScore);
    if (!merged.certificateIssuedAt) {
      merged.certificateIssuedAt = new Date().toISOString();
    }
  }
  return merged;
}

export function loadSaveState(uid?: string, email?: string, displayName?: string): SaveState {
  const defaults = createDefaultSaveState(uid, email, displayName);
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(storageKey(uid));
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    return normalizeLoadedSave(parsed, defaults);
  } catch {
    return defaults;
  }
}

export function mergeSaveStates(local: SaveState, cloud: SaveState, uid: string, email?: string): SaveState {
  const mergedCompleted: SaveState['completedLevels'] = { ...cloud.completedLevels };
  for (const [keyStr, locRec] of Object.entries(local.completedLevels)) {
    const k = Number(keyStr);
    const cldRec = mergedCompleted[k];
    if (!cldRec) {
      mergedCompleted[k] = locRec;
    } else {
      mergedCompleted[k] = {
        levelId: k,
        completed: cldRec.completed || locRec.completed,
        stars: Math.max(cldRec.stars ?? 0, locRec.stars ?? 0),
        bestScore: Math.max(cldRec.bestScore ?? 0, locRec.bestScore ?? 0),
        bestTimeSec:
          cldRec.bestTimeSec && locRec.bestTimeSec
            ? Math.min(cldRec.bestTimeSec, locRec.bestTimeSec)
            : cldRec.bestTimeSec || locRec.bestTimeSec || 0,
        dsaSolved: cldRec.dsaSolved || locRec.dsaSolved,
        giftsCollected: Math.max(cldRec.giftsCollected ?? 0, locRec.giftsCollected ?? 0),
      };
    }
  }
  const completedTriviaLevels = Array.from(
    new Set([...(cloud.completedTriviaLevels ?? []), ...(local.completedTriviaLevels ?? [])])
  ).sort((a, b) => a - b);
  const bonusPrizes = Array.from(
    new Set([...(local.bonusPrizes ?? []), ...(cloud.bonusPrizes ?? [])])
  ).slice(0, 12);
  const bonusWheelSpinsUsed = Math.max(local.bonusWheelSpinsUsed ?? 0, cloud.bonusWheelSpinsUsed ?? 0);
  const bonusWheelPoints = Math.max(local.bonusWheelPoints ?? 0, cloud.bonusWheelPoints ?? 0);
  const totalGifts = Object.values(mergedCompleted).reduce((sum, l) => sum + (l.giftsCollected || 0), 0);
  const totalGreetings = Math.max(local.totalGreetings ?? 0, cloud.totalGreetings ?? 0);
  const levelScore = Object.values(mergedCompleted).reduce((sum, l) => sum + (l.bestScore || 0), 0);
  const totalScore = Math.max(
    local.totalScore ?? 0,
    cloud.totalScore ?? 0,
    levelScore + completedTriviaLevels.length * 150 + bonusWheelPoints
  );
  const completedCount = Object.values(mergedCompleted).filter((l) => l.completed).length;
  const unlockedLevel = Math.min(
    15,
    Math.max(1, local.unlockedLevel || 1, cloud.unlockedLevel || 1, Math.min(15, completedCount + 1))
  );
  const playerName = normalizePlayerName(
    local.playerName && local.playerName !== 'Carnival Explorer' ? local.playerName : cloud.playerName
  );
  const earnedBadgeIds = computeEarnedBadgeIds(completedCount);
  const certificateIssuedAt = local.certificateIssuedAt ?? cloud.certificateIssuedAt ?? (completedCount > 0 ? new Date().toISOString() : null);
  const certificateCode =
    completedCount > 0
      ? generateCertificateCode(playerName, completedCount, totalScore)
      : local.certificateCode ?? cloud.certificateCode;

  return {
    ...local,
    playerName,
    googleUid: uid,
    googleEmail: email ?? local.googleEmail ?? cloud.googleEmail,
    unlockedLevel,
    totalScore,
    totalGifts,
    totalGreetings,
    completedLevels: mergedCompleted,
    earnedBadgeIds,
    completedTriviaLevels,
    bonusWheelSpinsUsed,
    bonusWheelPoints,
    bonusPrizes,
    certificateIssuedAt,
    certificateCode,
    lastPlayedLevel: Math.min(unlockedLevel, Math.max(1, local.lastPlayedLevel || cloud.lastPlayedLevel || 1)),
    soundEnabled: local.soundEnabled,
    musicEnabled: local.musicEnabled,
    showTouchControls: local.showTouchControls,
  };
}

export async function loadCloudSave(
  uid: string,
  email?: string,
  displayName?: string
): Promise<SaveState> {
  const local = loadSaveState(uid, email, displayName);
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    return local;
  }
  try {
    const snap = await getDoc(doc(db, 'players', uid));
    if (!snap.exists()) {
      return local;
    }
    const cloud = normalizeLoadedSave(snap.data() as Partial<SaveState>, local);
    const merged = mergeSaveStates(local, cloud, uid, email);
    persistSaveState(merged, uid, false);
    return merged;
  } catch {
    // Firestore unavailable or rules not yet configured — fall back cleanly to local per-user save
    return local;
  }
}

export async function syncCloudSave(uid: string, state: SaveState): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    return;
  }
  try {
    await setDoc(
      doc(db, 'players', uid),
      {
        version: state.version,
        playerName: state.playerName,
        googleEmail: state.googleEmail ?? '',
        unlockedLevel: state.unlockedLevel,
        totalScore: state.totalScore,
        totalGifts: state.totalGifts,
        totalGreetings: state.totalGreetings,
        completedLevels: state.completedLevels,
        earnedBadgeIds: state.earnedBadgeIds,
        completedTriviaLevels: state.completedTriviaLevels ?? [],
        bonusWheelSpinsUsed: state.bonusWheelSpinsUsed ?? 0,
        bonusWheelPoints: state.bonusWheelPoints ?? 0,
        bonusPrizes: state.bonusPrizes ?? [],
        certificateIssuedAt: state.certificateIssuedAt,
        certificateCode: state.certificateCode,
        lastPlayedLevel: state.lastPlayedLevel,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch {
    // Keep local save intact if Firestore write fails/offline
  }
}

export function persistSaveState(state: SaveState, uid?: string, syncCloud = true): void {
  const effectiveUid = uid ?? state.googleUid;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(storageKey(effectiveUid), JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }
  if (syncCloud && effectiveUid) {
    void syncCloudSave(effectiveUid, state);
  }
}

export function clearSaveState(uid?: string, email?: string, displayName?: string): SaveState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(storageKey(uid));
    } catch {
      // Ignore
    }
  }
  const fresh = createDefaultSaveState(uid, email, displayName);
  if (uid) {
    void syncCloudSave(uid, fresh);
  }
  return fresh;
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
  const levelScore = completedValues.reduce((sum, l) => sum + l.bestScore, 0);
  const triviaScore = (prev.completedTriviaLevels?.length ?? 0) * 150;
  const totalScore = levelScore + triviaScore + (prev.bonusWheelPoints ?? 0);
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

export function recordTriviaCompletion(prev: SaveState, levelId: number): SaveState {
  const current = prev.completedTriviaLevels ?? [];
  if (current.includes(levelId)) return prev;
  const completedTriviaLevels = [...current, levelId].sort((a, b) => a - b);
  const levelScore = Object.values(prev.completedLevels).reduce((sum, l) => sum + l.bestScore, 0);
  const completedCount = Object.values(prev.completedLevels).filter((l) => l.completed).length;
  const totalScore = levelScore + completedTriviaLevels.length * 150 + (prev.bonusWheelPoints ?? 0);
  const next: SaveState = {
    ...prev,
    completedTriviaLevels,
    totalScore,
    certificateCode:
      completedCount > 0 ? generateCertificateCode(prev.playerName, completedCount, totalScore) : prev.certificateCode,
  };
  persistSaveState(next);
  return next;
}

export function recordBonusWheelSpin(prev: SaveState, prizeLabel: string, points: number): SaveState {
  const bonusWheelSpinsUsed = (prev.bonusWheelSpinsUsed ?? 0) + 1;
  const bonusWheelPoints = (prev.bonusWheelPoints ?? 0) + points;
  const bonusPrizes = [prizeLabel, ...(prev.bonusPrizes ?? [])].slice(0, 10);
  const levelScore = Object.values(prev.completedLevels).reduce((sum, l) => sum + l.bestScore, 0);
  const completedCount = Object.values(prev.completedLevels).filter((l) => l.completed).length;
  const totalScore = levelScore + (prev.completedTriviaLevels?.length ?? 0) * 150 + bonusWheelPoints;
  const next: SaveState = {
    ...prev,
    bonusWheelSpinsUsed,
    bonusWheelPoints,
    bonusPrizes,
    totalScore,
    certificateCode:
      completedCount > 0 ? generateCertificateCode(prev.playerName, completedCount, totalScore) : prev.certificateCode,
  };
  persistSaveState(next);
  return next;
}
