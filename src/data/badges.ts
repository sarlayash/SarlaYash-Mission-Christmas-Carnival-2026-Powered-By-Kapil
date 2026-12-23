import { BadgeDef, SaveState } from '../types/game';

export const BADGE_DEFINITIONS: BadgeDef[] = [
  {
    id: 'village_explorer',
    title: 'Village Explorer',
    subtitle: 'Cleared Level 1 in the Christmas Carnival',
    requiredLevels: 1,
    accentHex: '#3B9E78',
    ribbonHex: '#0F4736',
    sealSymbol: '★',
  },
  {
    id: 'data_elf',
    title: 'Data Elf Apprentice',
    subtitle: 'Mastered 5 Foundational DSA Stations',
    requiredLevels: 5,
    accentHex: '#D4A853',
    ribbonHex: '#7A541A',
    sealSymbol: '◆',
  },
  {
    id: 'sorting_maestro',
    title: 'Sorting Maestro',
    subtitle: 'Completed 9 Levels Through Sorting Row',
    requiredLevels: 9,
    accentHex: '#DC2626',
    ribbonHex: '#7F1D1D',
    sealSymbol: '▲',
  },
  {
    id: 'graph_pathfinder',
    title: 'Graph Pathfinder',
    subtitle: 'Navigated 14 Carnival Districts & Trees',
    requiredLevels: 14,
    accentHex: '#4FA8C5',
    ribbonHex: '#1A4E61',
    sealSymbol: '❖',
  },
  {
    id: 'sleigh_captain',
    title: 'Grand Sleigh Captain',
    subtitle: 'Completed All 15 Levels & Sleigh Launch',
    requiredLevels: 15,
    accentHex: '#E6BF6A',
    ribbonHex: '#8C1D18',
    sealSymbol: '✦',
  },
];

/**
 * Deterministic 32-bit FNV-1a + mixing integrity hash used to produce
 * verifiable badge and certificate codes offline without any server dependency.
 */
function hashString(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (h1 >>> 5);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const partA = (h1 >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
  const partB = (h2 >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
  return `${partA}-${partB}`;
}

export function normalizePlayerName(name: string): string {
  const cleaned = name.trim().replace(/\s+/g, ' ').slice(0, 32);
  return cleaned || 'Carnival Explorer';
}

export function generateBadgeVerificationCode(badgeId: string, playerName: string): string {
  const safeName = normalizePlayerName(playerName).toUpperCase();
  const digest = hashString(`SY2026|BADGE|${badgeId}|${safeName}|KAPIL`);
  return `SYB-${digest}`;
}

export function generateCertificateCode(playerName: string, completedCount: number, totalScore: number): string {
  const safeName = normalizePlayerName(playerName).toUpperCase();
  const bucket = `${completedCount}`.padStart(2, '0');
  const scoreHex = (Math.max(0, totalScore) % 0xffff).toString(16).toUpperCase().padStart(4, '0');
  const digest = hashString(`SY2026|CERT|${safeName}|${bucket}|${totalScore}|KAPIL`);
  return `SY26-${bucket}-${scoreHex}-${digest}`;
}

export function verifyCertificateCodeFormat(code: string, save: SaveState): {
  valid: boolean;
  matchesCurrentRecord: boolean;
  message: string;
} {
  const trimmed = code.trim().toUpperCase();
  const pattern = /^SY26-(\d{2})-([0-9A-F]{4})-([0-9A-F]{4})-([0-9A-F]{4})$/;
  const match = trimmed.match(pattern);
  if (!match) {
    return {
      valid: false,
      matchesCurrentRecord: false,
      message: 'Code format should look like SY26-15-XXXX-XXXX-XXXX.',
    };
  }
  const completedCount = Object.values(save.completedLevels).filter((l) => l.completed).length;
  const expected = generateCertificateCode(save.playerName, completedCount, save.totalScore);
  if (trimmed === expected) {
    return {
      valid: true,
      matchesCurrentRecord: true,
      message: `Verified authentic certificate for ${normalizePlayerName(save.playerName)} (${completedCount}/15 levels).`,
    };
  }
  return {
    valid: true,
    matchesCurrentRecord: false,
    message: `Valid SarlaYash 2026 certificate signature structure (${parseInt(match[1], 10)}/15 levels encoded).`,
  };
}

export function computeEarnedBadgeIds(completedCount: number): string[] {
  return BADGE_DEFINITIONS.filter((b) => completedCount >= b.requiredLevels).map((b) => b.id);
}
