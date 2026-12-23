import { generateBadgeVerificationCode, generateCertificateCode, normalizePlayerName } from '../data/badges';
import { BadgeDef, SaveState } from '../types/game';

/**
 * Generates a crisp 512x512 verified PNG badge data URL using HTML5 Canvas.
 */
export function renderBadgePng(badge: BadgeDef, playerName: string): string {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const safeName = normalizePlayerName(playerName);
  const code = generateBadgeVerificationCode(badge.id, safeName);

  // Dark alpine background card
  const bg = ctx.createRadialGradient(256, 200, 30, 256, 256, 280);
  bg.addColorStop(0, '#133A34');
  bg.addColorStop(1, '#071614');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Hairline antique gold frame
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.5)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, size - 40, size - 40);

  // Ribbons
  ctx.fillStyle = badge.ribbonHex;
  ctx.beginPath();
  ctx.moveTo(192, 270);
  ctx.lineTo(156, 396);
  ctx.lineTo(212, 368);
  ctx.lineTo(240, 396);
  ctx.lineTo(248, 270);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(320, 270);
  ctx.lineTo(356, 396);
  ctx.lineTo(300, 368);
  ctx.lineTo(272, 396);
  ctx.lineTo(264, 270);
  ctx.closePath();
  ctx.fill();

  // Outer scalloped seal ring
  ctx.fillStyle = badge.accentHex;
  ctx.beginPath();
  const points = 28;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? 116 : 104;
    const a = (i * Math.PI) / points;
    const px = 256 + Math.cos(a) * r;
    const py = 200 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Inner enamel medallion
  ctx.fillStyle = '#0D2623';
  ctx.beginPath();
  ctx.arc(256, 200, 88, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FAF6EE';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Seal symbol
  ctx.fillStyle = '#F6D483';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge.sealSymbol, 256, 202);

  // Typography
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#E6BF6A';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('SARLAYASH CHRISTMAS CARNIVAL 2026', 256, 62);

  ctx.fillStyle = '#FAF6EE';
  ctx.font = '700 32px Georgia, serif';
  ctx.fillText(badge.title, 256, 434);

  ctx.fillStyle = 'rgba(244, 247, 250, 0.78)';
  ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillText(`Awarded to ${safeName}`, 256, 462);

  ctx.fillStyle = '#D4A853';
  ctx.font = '600 13px monospace';
  ctx.fillText(`VERIFIED · ${code}`, 256, 486);

  return canvas.toDataURL('image/png');
}

/**
 * Generates a high-resolution 1600x1130 printable & verifiable PNG certificate.
 */
export function renderCertificatePng(save: SaveState): string {
  const w = 1600;
  const h = 1130;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const safeName = normalizePlayerName(save.playerName);
  const completedCount = Object.values(save.completedLevels).filter((l) => l.completed).length;
  const totalStars = Object.values(save.completedLevels).reduce((s, l) => s + l.stars, 0);
  const certCode = generateCertificateCode(safeName, completedCount, save.totalScore);
  const issuedDate = save.certificateIssuedAt
    ? new Date(save.certificateIssuedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

  // Warm ivory archival parchment ground
  ctx.fillStyle = '#FAF6EE';
  ctx.fillRect(0, 0, w, h);

  // Outer deep pine architectural border
  ctx.strokeStyle = '#0F3D2E';
  ctx.lineWidth = 28;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  // Inner antique gold hairline borders
  ctx.strokeStyle = '#C8933A';
  ctx.lineWidth = 4;
  ctx.strokeRect(62, 62, w - 124, h - 124);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(76, 76, w - 152, h - 152);

  // Corner gold ornaments
  const corners = [
    [94, 94],
    [w - 94, 94],
    [94, h - 94],
    [w - 94, h - 94],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = '#B91C1C';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#C8933A';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Header kicker
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8C1D18';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText('SARLAYASH MISSION CHRISTMAS CARNIVAL 2026', w / 2, 168);

  // Main Display Title
  ctx.fillStyle = '#0F3D2E';
  ctx.font = '700 68px Georgia, serif';
  ctx.fillText('Certificate of Achievement', w / 2, 256);

  // Subtitle rule
  ctx.strokeStyle = '#C8933A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 220, 290);
  ctx.lineTo(w / 2 + 220, 290);
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.font = '500 26px system-ui, sans-serif';
  ctx.fillText('This certifies that', w / 2, 362);

  // Recipient Name
  ctx.fillStyle = '#112220';
  ctx.font = '700 76px Georgia, serif';
  ctx.fillText(safeName, w / 2, 466);

  ctx.strokeStyle = '#0F3D2E';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 360, 492);
  ctx.lineTo(w / 2 + 360, 492);
  ctx.stroke();

  // Body prose
  ctx.fillStyle = '#334155';
  ctx.font = '500 25px system-ui, sans-serif';
  ctx.fillText(
    'has successfully navigated the snowy village carnival, greeted Santa, families,',
    w / 2,
    562
  );
  ctx.fillText(
    'elves, and reindeer, and solved activity-driven Data Structures & Algorithms missions.',
    w / 2,
    602
  );

  // Stats strip (clean typographic, no heavy boxes)
  const stats = [
    { label: 'LEVELS CLEARED', value: `${completedCount} / 15` },
    { label: 'STARS EARNED', value: `${totalStars} / 45` },
    { label: 'TOTAL SCORE', value: `${save.totalScore.toLocaleString()}` },
    { label: 'BADGES UNLOCKED', value: `${save.earnedBadgeIds.length} / 5` },
  ];
  const startX = 280;
  const colGap = 346;
  ctx.strokeStyle = 'rgba(15, 61, 46, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(180, 668);
  ctx.lineTo(w - 180, 668);
  ctx.moveTo(180, 774);
  ctx.lineTo(w - 180, 774);
  ctx.stroke();

  stats.forEach((st, i) => {
    const sx = startX + i * colGap;
    ctx.fillStyle = '#64748B';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(st.label, sx, 706);
    ctx.fillStyle = '#0F3D2E';
    ctx.font = '700 34px Georgia, serif';
    ctx.fillText(st.value, sx, 748);
  });

  // Left signature block
  ctx.fillStyle = '#0F3D2E';
  ctx.font = 'italic 36px Georgia, serif';
  ctx.fillText('Kapil', 390, 918);
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(230, 934);
  ctx.lineTo(550, 934);
  ctx.stroke();
  ctx.fillStyle = '#475569';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('POWERED BY KAPIL · MISSION DIRECTOR', 390, 964);

  // Center Gold Embossed Seal
  ctx.fillStyle = completedCount === 15 ? '#B91C1C' : '#0F3D2E';
  ctx.beginPath();
  ctx.arc(w / 2, 912, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#C8933A';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#F6D483';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText(completedCount === 15 ? '✦' : '★', w / 2, 908);
  ctx.fillStyle = '#FAF6EE';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('VERIFIED 2026', w / 2, 944);

  // Right date & code block
  ctx.fillStyle = '#0F3D2E';
  ctx.font = '600 22px Georgia, serif';
  ctx.fillText(issuedDate, 1210, 918);
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(1050, 934);
  ctx.lineTo(1370, 934);
  ctx.stroke();
  ctx.fillStyle = '#475569';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('DATE OF ISSUE', 1210, 964);

  // Verification footer code
  ctx.fillStyle = '#475569';
  ctx.font = '600 18px monospace';
  ctx.fillText(`VERIFICATION ID: ${certCode}`, w / 2, 1032);

  return canvas.toDataURL('image/png');
}

export function triggerPngDownload(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
