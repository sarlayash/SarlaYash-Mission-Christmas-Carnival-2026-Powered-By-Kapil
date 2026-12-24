import QRCode from 'qrcode';
import { generateBadgeVerificationCode, generateCertificateCode, normalizePlayerName } from '../data/badges';
import { BadgeDef, SaveState } from '../types/game';

/**
 * Draws a real, crisp, high-contrast scannable QR code directly onto a 2D canvas
 * synchronously using QRCode.create so certificates and badges always contain a
 * real printed QR verification matrix with zero async flicker.
 */
function drawPrintedQrCode(
  ctx: CanvasRenderingContext2D,
  payload: string,
  x: number,
  y: number,
  size: number,
  darkColor = '#0B2220',
  lightColor = '#FFFFFF'
): void {
  const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' });
  const moduleCount = qr.modules.size;
  const quietZone = 2;
  const totalModules = moduleCount + quietZone * 2;
  const cell = size / totalModules;

  // Crisp white backing card for effortless scanning
  ctx.fillStyle = lightColor;
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 8);
  ctx.fill();

  ctx.fillStyle = darkColor;
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (qr.modules.get(row, col)) {
        const px = x + (col + quietZone) * cell;
        const py = y + (row + quietZone) * cell;
        // Slight overlap (+0.35px) removes subpixel white hairline seams
        ctx.fillRect(px, py, cell + 0.35, cell + 0.35);
      }
    }
  }
}

/**
 * Draws a lush glossy crimson-red satin ribbon bow with flowing tails and a gold brooch.
 */
function drawRedSilkBow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Flowing ribbon tails
  const drawTail = (dir: -1 | 1) => {
    const grad = ctx.createLinearGradient(0, 0, dir * 56, 78);
    grad.addColorStop(0, '#991B1B');
    grad.addColorStop(0.55, '#DC2626');
    grad.addColorStop(1, '#7F1D1D');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(dir * 6, 8);
    ctx.quadraticCurveTo(dir * 38, 34, dir * 64, 72);
    ctx.lineTo(dir * 42, 66);
    ctx.lineTo(dir * 34, 84);
    ctx.quadraticCurveTo(dir * 16, 44, 0, 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#E6BF6A';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  };
  drawTail(-1);
  drawTail(1);

  // Rear satin loops
  const drawLoop = (dir: -1 | 1, outerX: number, outerY: number, rot: number) => {
    ctx.save();
    ctx.rotate(rot);
    const loopGrad = ctx.createLinearGradient(0, -outerY, dir * outerX, outerY);
    loopGrad.addColorStop(0, '#EF4444');
    loopGrad.addColorStop(0.45, '#B91C1C');
    loopGrad.addColorStop(1, '#6E1414');
    ctx.fillStyle = loopGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(dir * outerX * 0.45, -outerY * 1.15, dir * outerX * 1.18, -outerY * 0.9, dir * outerX, 0);
    ctx.bezierCurveTo(dir * outerX * 1.12, outerY * 0.72, dir * outerX * 0.4, outerY * 0.85, 0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#F6D483';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner crease sheen
    ctx.strokeStyle = 'rgba(255, 224, 224, 0.36)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(dir * 12, -4);
    ctx.quadraticCurveTo(dir * outerX * 0.56, -outerY * 0.42, dir * outerX * 0.72, -2);
    ctx.stroke();
    ctx.restore();
  };

  drawLoop(-1, 66, 36, -0.14);
  drawLoop(1, 66, 36, 0.14);
  drawLoop(-1, 46, 26, 0.24);
  drawLoop(1, 46, 26, -0.24);

  // Center knotted satin band with antique gold edge
  const knotGrad = ctx.createLinearGradient(-16, -16, 16, 16);
  knotGrad.addColorStop(0, '#EF4444');
  knotGrad.addColorStop(0.5, '#B91C1C');
  knotGrad.addColorStop(1, '#7F1D1D');
  ctx.fillStyle = knotGrad;
  ctx.beginPath();
  ctx.roundRect(-16, -15, 32, 30, 10);
  ctx.fill();
  ctx.strokeStyle = '#F6D483';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Tiny center star highlight
  ctx.fillStyle = '#F6D483';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦', 0, 1);

  ctx.restore();
}

/**
 * Draws a subtle festive holly cluster (two evergreen leaves + 3 glossy red berries).
 */
function drawHollyCluster(ctx: CanvasRenderingContext2D, x: number, y: number, angle = 0, scale = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  const drawLeaf = (rot: number) => {
    ctx.save();
    ctx.rotate(rot);
    ctx.fillStyle = '#17493D';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(14, -12, 26, -6);
    ctx.quadraticCurveTo(22, 0, 32, 4);
    ctx.quadraticCurveTo(18, 12, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3B9E78';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  };

  drawLeaf(-0.45);
  drawLeaf(2.65);

  const berries = [
    [-4, -3],
    [4, -3],
    [0, 4],
  ];
  for (const [bx, by] of berries) {
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(bx - 1.6, by - 1.6, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Generates a festive 640x640 Christmas-Gift-Wrapped PNG Badge with glossy red silk ribbons,
 * sculpted ribbon bow, gold seal medallion, AND a real printed scannable QR verification code.
 */
export function renderBadgePng(badge: BadgeDef, playerName: string): string {
  const size = 640;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const safeName = normalizePlayerName(playerName);
  const code = generateBadgeVerificationCode(badge.id, safeName);

  // Deep festive velvet pine backdrop
  const bg = ctx.createRadialGradient(320, 250, 40, 320, 320, 420);
  bg.addColorStop(0, '#17493D');
  bg.addColorStop(0.7, '#0B2220');
  bg.addColorStop(1, '#061412');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Soft snow bokeh sparkles across wrapping
  for (let i = 0; i < 36; i++) {
    const sx = (i * 157 + 41) % size;
    const sy = (i * 113 + 29) % size;
    const sr = 1.6 + (i % 4) * 1.1;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(246, 212, 131, 0.28)' : 'rgba(250, 246, 238, 0.16)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gift Box Outer Gold Card Frame
  ctx.strokeStyle = 'rgba(230, 191, 106, 0.65)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, size - 40, size - 40);

  // Gift Box Inner Cream Wrapping Zone
  const boxX = 68;
  const boxY = 122;
  const boxW = size - 136;
  const boxH = 446;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#FAF6EE';
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 18);
  ctx.fill();
  ctx.restore();

  // Subtle gold inner border inside gift card
  ctx.strokeStyle = '#C8933A';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(boxX + 10, boxY + 10, boxW - 20, boxH - 20, 12);
  ctx.stroke();

  // Glossy Crimson Red Cross Ribbons wrapping the gift card!
  const drawSatinBand = (rx: number, ry: number, rw: number, rh: number, vertical: boolean) => {
    const grad = vertical
      ? ctx.createLinearGradient(rx, ry, rx + rw, ry)
      : ctx.createLinearGradient(rx, ry, rx, ry + rh);
    grad.addColorStop(0, '#7F1D1D');
    grad.addColorStop(0.28, '#DC2626');
    grad.addColorStop(0.5, '#EF4444');
    grad.addColorStop(0.75, '#B91C1C');
    grad.addColorStop(1, '#6E1414');
    ctx.fillStyle = grad;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.strokeStyle = '#E6BF6A';
    ctx.lineWidth = 1.6;
    if (vertical) {
      ctx.beginPath();
      ctx.moveTo(rx + 3, ry);
      ctx.lineTo(rx + 3, ry + rh);
      ctx.moveTo(rx + rw - 3, ry);
      ctx.lineTo(rx + rw - 3, ry + rh);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(rx, ry + 3);
      ctx.lineTo(rx + rw, ry + 3);
      ctx.moveTo(rx, ry + rh - 3);
      ctx.lineTo(rx + rw, ry + rh - 3);
      ctx.stroke();
    }
  };

  drawSatinBand(size / 2 - 22, boxY, 44, boxH, true);
  drawSatinBand(boxX, 278, boxW, 38, false);

  // Gift Box Lid Accent Trim
  ctx.fillStyle = '#0F3D2E';
  ctx.beginPath();
  ctx.roundRect(boxX - 10, boxY - 8, boxW + 20, 34, 10);
  ctx.fill();
  ctx.strokeStyle = '#E6BF6A';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Red silk bow crowning the gift top!
  drawRedSilkBow(ctx, size / 2, boxY + 2, 1.05);

  // Scalloped Medallion Seal resting over ribbon cross
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = badge.accentHex;
  ctx.beginPath();
  const points = 28;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? 86 : 76;
    const a = (i * Math.PI) / points;
    const px = size / 2 + Math.cos(a) * r;
    const py = 296 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#0B2220';
  ctx.beginPath();
  ctx.arc(size / 2, 296, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FAF6EE';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#F6D483';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge.sealSymbol, size / 2, 298);

  // Header kicker above gift box
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#E6BF6A';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('SARLAYASH CHRISTMAS CARNIVAL 2026', size / 2, 56);

  // Badge Title & Recipient Card Ribbon Tag (left of QR)
  ctx.fillStyle = '#FAF6EE';
  ctx.strokeStyle = '#C8933A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(boxX + 20, 396, boxW - 40, 152, 12);
  ctx.fill();
  ctx.stroke();

  // Left text inside tag
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8C1D18';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('QR VERIFIED GIFT BADGE', boxX + 38, 424);

  ctx.fillStyle = '#0F3D2E';
  ctx.font = '700 28px Georgia, serif';
  ctx.fillText(badge.title, boxX + 38, 458, 286);

  ctx.fillStyle = '#334155';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(`Awarded to ${safeName}`, boxX + 38, 486, 286);

  ctx.fillStyle = '#0F3D2E';
  ctx.font = '700 14px monospace';
  ctx.fillText(`CODE: ${code}`, boxX + 38, 514);

  ctx.fillStyle = '#64748B';
  ctx.font = '500 12px system-ui, sans-serif';
  ctx.fillText('Powered by Kapil · Scan QR to verify', boxX + 38, 534);

  // REAL PRINTED SCANNABLE QR CODE on right side of tag
  const qrSize = 118;
  const qrX = boxX + boxW - qrSize - 32;
  const qrY = 412;
  ctx.strokeStyle = '#B91C1C';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(qrX - 4, qrY - 4, qrSize + 8, qrSize + 8, 10);
  ctx.stroke();
  drawPrintedQrCode(ctx, code, qrX, qrY, qrSize);

  // Corner holly accents
  drawHollyCluster(ctx, boxX + 20, boxY + 26, -0.35, 0.72);
  drawHollyCluster(ctx, boxX + boxW - 20, boxY + 26, 0.35, 0.72);

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(250, 246, 238, 0.78)';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('OFFICIAL DIGITAL COLLECTIBLE · SARLAYASH 2026', size / 2, 608);

  return canvas.toDataURL('image/png');
}

/**
 * Generates a high-resolution 1600x1130 printable Christmas-Gift Red-Ribbon
 * Certificate PNG with glossy satin ribbons, top bow, holly corners, embossed seal,
 * AND a real printed scannable QR verification code!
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
  const triviaCount = save.completedTriviaLevels?.length ?? 0;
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

  // Warm ivory archival gift parchment
  ctx.fillStyle = '#FAF6EE';
  ctx.fillRect(0, 0, w, h);

  // Subtle festive snowflake watermark flecks in background
  for (let i = 0; i < 40; i++) {
    const sx = (i * 227 + 60) % w;
    const sy = (i * 151 + 40) % h;
    ctx.fillStyle = 'rgba(200, 147, 58, 0.08)';
    ctx.beginPath();
    ctx.arc(sx, sy, 3 + (i % 4) * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep alpine evergreen gift outer border
  ctx.strokeStyle = '#0F3D2E';
  ctx.lineWidth = 36;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Glossy Crimson Red Gift Ribbon Cross Bands behind inner parchment border!
  const drawGiftRibbon = (rx: number, ry: number, rw: number, rh: number, vertical: boolean) => {
    const grad = vertical
      ? ctx.createLinearGradient(rx, ry, rx + rw, ry)
      : ctx.createLinearGradient(rx, ry, rx, ry + rh);
    grad.addColorStop(0, '#7F1D1D');
    grad.addColorStop(0.28, '#DC2626');
    grad.addColorStop(0.5, '#EF4444');
    grad.addColorStop(0.75, '#B91C1C');
    grad.addColorStop(1, '#6E1414');
    ctx.fillStyle = grad;
    ctx.fillRect(rx, ry, rw, rh);

    ctx.strokeStyle = '#E6BF6A';
    ctx.lineWidth = 2.4;
    if (vertical) {
      ctx.beginPath();
      ctx.moveTo(rx + 5, ry);
      ctx.lineTo(rx + 5, ry + rh);
      ctx.moveTo(rx + rw - 5, ry);
      ctx.lineTo(rx + rw - 5, ry + rh);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(rx, ry + 5);
      ctx.lineTo(rx + rw, ry + 5);
      ctx.moveTo(rx, ry + rh - 5);
      ctx.lineTo(rx + rw, ry + rh - 5);
      ctx.stroke();
    }
  };

  // Top & Bottom red gift ribbons
  drawGiftRibbon(0, 36, w, 34, false);
  drawGiftRibbon(0, h - 70, w, 34, false);
  // Left & Right red gift ribbons
  drawGiftRibbon(36, 0, 34, h, true);
  drawGiftRibbon(w - 70, 0, 34, h, true);

  // Crisp inner ivory certificate card with antique gold frames
  ctx.fillStyle = '#FAF6EE';
  ctx.fillRect(86, 86, w - 172, h - 172);
  ctx.strokeStyle = '#C8933A';
  ctx.lineWidth = 4;
  ctx.strokeRect(86, 86, w - 172, h - 172);
  ctx.lineWidth = 1.6;
  ctx.strokeRect(102, 102, w - 204, h - 204);

  // Corner festive holly clusters
  drawHollyCluster(ctx, 114, 114, 0.78, 1.05);
  drawHollyCluster(ctx, w - 114, 114, 2.36, 1.05);
  drawHollyCluster(ctx, 114, h - 114, -0.78, 1.05);
  drawHollyCluster(ctx, w - 114, h - 114, -2.36, 1.05);

  // Lush red silk ribbon bow crowning the top center of the certificate gift!
  drawRedSilkBow(ctx, w / 2, 74, 1.38);

  // Header kicker
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#991B1B';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('SARLAYASH MISSION CHRISTMAS CARNIVAL 2026', w / 2, 224);

  // Main Display Title
  ctx.fillStyle = '#0F3D2E';
  ctx.font = '700 68px Georgia, serif';
  ctx.fillText('Certificate of Achievement', w / 2, 304);

  // Gold dividing ribbon line
  ctx.strokeStyle = '#C8933A';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 260, 332);
  ctx.lineTo(w / 2 + 260, 332);
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = '500 25px system-ui, sans-serif';
  ctx.fillText('This festive gift certificate proudly verifies that', w / 2, 386);

  // Recipient Name
  ctx.fillStyle = '#0B2220';
  ctx.font = '700 76px Georgia, serif';
  ctx.fillText(safeName, w / 2, 474, 1180);

  // Red & gold accent rule under name
  ctx.strokeStyle = '#B91C1C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 380, 498);
  ctx.lineTo(w / 2 + 380, 498);
  ctx.stroke();

  // Body prose
  ctx.fillStyle = '#334155';
  ctx.font = '500 23px system-ui, sans-serif';
  ctx.fillText(
    'successfully explored the snowy village carnival, greeted Santa, families, elves, and reindeer,',
    w / 2,
    552
  );
  ctx.fillText(
    'mastered Data Structures & Algorithms challenges, and answered Christmas Q&As with fun facts.',
    w / 2,
    588
  );

  // Stats strip (5 crisp columns)
  const stats = [
    { label: 'LEVELS', value: `${completedCount} / 15` },
    { label: 'STARS', value: `${totalStars} / 45` },
    { label: 'TOTAL SCORE', value: `${save.totalScore.toLocaleString()}` },
    { label: 'Q&As', value: `${triviaCount} / 15` },
    { label: 'BADGES', value: `${save.earnedBadgeIds.length} / 5` },
  ];
  ctx.strokeStyle = 'rgba(15, 61, 46, 0.22)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(160, 628);
  ctx.lineTo(w - 160, 628);
  ctx.moveTo(160, 728);
  ctx.lineTo(w - 160, 728);
  ctx.stroke();

  const colSpan = (w - 320) / stats.length;
  stats.forEach((st, i) => {
    const sx = 160 + colSpan * (i + 0.5);
    ctx.fillStyle = '#8C1D18';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(st.label, sx, 662);
    ctx.fillStyle = '#0F3D2E';
    ctx.font = '700 32px Georgia, serif';
    ctx.fillText(st.value, sx, 704);
  });

  // Left signature block
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0F3D2E';
  ctx.font = 'italic 40px Georgia, serif';
  ctx.fillText('Kapil', 340, 864);
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(190, 882);
  ctx.lineTo(490, 882);
  ctx.stroke();
  ctx.fillStyle = '#475569';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('POWERED BY KAPIL · DIRECTOR', 340, 910);
  ctx.fillStyle = '#64748B';
  ctx.font = '500 15px Georgia, serif';
  ctx.fillText(`Issued ${issuedDate}`, 340, 940);

  // Center Crimson & Gold Wax Seal with Red Ribbon Tails
  ctx.fillStyle = '#991B1B';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 42, 878);
  ctx.lineTo(w / 2 - 64, 982);
  ctx.lineTo(w / 2 - 30, 956);
  ctx.lineTo(w / 2 - 6, 982);
  ctx.lineTo(w / 2 - 2, 878);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w / 2 + 42, 878);
  ctx.lineTo(w / 2 + 64, 982);
  ctx.lineTo(w / 2 + 30, 956);
  ctx.lineTo(w / 2 + 6, 982);
  ctx.lineTo(w / 2 + 2, 878);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = completedCount === 15 ? '#B91C1C' : '#0F3D2E';
  ctx.beginPath();
  ctx.arc(w / 2, 858, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#E6BF6A';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = '#FAF6EE';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(w / 2, 858, 60, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#F6D483';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText(completedCount === 15 ? '✦' : '★', w / 2, 854);
  ctx.fillStyle = '#FAF6EE';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('QR VERIFIED', w / 2, 892);

  // Right Printed Scannable QR Verification Card
  const qrSize = 166;
  const qrBoxX = 1170;
  const qrBoxY = 762;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#B91C1C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(qrBoxX - 16, qrBoxY - 14, qrSize + 32, qrSize + 52, 12);
  ctx.fill();
  ctx.stroke();

  drawPrintedQrCode(ctx, certCode, qrBoxX, qrBoxY, qrSize);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#8C1D18';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('SCAN QR TO VERIFY', qrBoxX + qrSize / 2, qrBoxY + qrSize + 24);

  // Verification code printed clearly across bottom band
  ctx.fillStyle = '#0F3D2E';
  ctx.font = '700 19px monospace';
  ctx.fillText(`VERIFICATION ID: ${certCode}`, w / 2, 1004);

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
