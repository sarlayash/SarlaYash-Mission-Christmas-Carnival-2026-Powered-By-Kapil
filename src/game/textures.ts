import Phaser from 'phaser';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function registerCanvas(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement): void {
  if (scene.textures.exists(key)) {
    return;
  }
  scene.textures.addCanvas(key, canvas);
}

function registerSpritesheet(
  scene: Phaser.Scene,
  key: string,
  canvas: HTMLCanvasElement,
  frameWidth: number,
  frameHeight: number
): void {
  if (scene.textures.exists(key)) {
    return;
  }
  const source = scene.textures.addCanvas(key, canvas);
  if (!source) return;
  const count = Math.floor(canvas.width / frameWidth);
  for (let i = 0; i < count; i++) {
    source.add(i, 0, i * frameWidth, 0, frameWidth, frameHeight);
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Generates crisp storybook-style multi-frame sprite sheets and village prop textures
 * directly into Phaser's TextureManager so everything renders fast and reliably offline.
 */
export function generateGameTextures(scene: Phaser.Scene): void {
  // Never destroy/recreate procedural textures — Phaser animations and active particles hold frame references!
  if (
    scene.textures.exists('player') &&
    scene.textures.exists('particle_snow') &&
    scene.textures.exists('moon_crescent') &&
    scene.textures.exists('tile_ground') &&
    scene.textures.exists('prop_sleigh_parked')
  ) {
    return;
  }
  generatePlayerSheet(scene);
  generateSantaTexture(scene);
  generateElfTexture(scene);
  generateChildTexture(scene, 'npc_child_red', '#C8292E', '#F4C542');
  generateChildTexture(scene, 'npc_child_blue', '#2563A8', '#E2E8F0');
  generateFamilyTexture(scene);
  generateBakerTexture(scene);
  generateReindeerTexture(scene, 'npc_reindeer', false);
  generateReindeerTexture(scene, 'npc_rudolph', true);
  generateCottageTextures(scene);
  generateCarnivalStallTextures(scene);
  generateTreeTextures(scene);
  generateDecorTextures(scene);
  generateSleighTextures(scene);
  generateCollectibleTextures(scene);
  generateTileTextures(scene);
}

function generatePlayerSheet(scene: Phaser.Scene): void {
  // 6 frames of 48x64: 0=idle0, 1=idle1, 2=walk0, 3=walk1, 4=jump, 5=cheer
  const [canvas, ctx] = makeCanvas(48 * 6, 64);

  const drawFrame = (fx: number, stride: number, bob: number, armsUp: boolean, scarfSwing: number) => {
    const cx = fx + 24;
    const base = 60 + bob;

    // Ground contact shadow hint (subtle)
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, 61, 12, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boots & legs
    ctx.strokeStyle = '#1E1A18';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#3B2820';
    ctx.fillRect(cx - 8 - stride, base - 10, 7, 10);
    ctx.fillRect(cx + 1 + stride, base - 10, 7, 10);

    // Dark trousers
    ctx.fillStyle = '#1D3342';
    ctx.fillRect(cx - 9 - stride * 0.5, base - 20, 8, 12);
    ctx.fillRect(cx + 1 + stride * 0.5, base - 20, 8, 12);

    // Winter parka coat (festive evergreen with gold zipper & fur trim)
    ctx.fillStyle = '#145946';
    drawRoundedRect(ctx, cx - 12, base - 38, 24, 21, 6);
    ctx.fill();
    ctx.strokeStyle = '#0B2F25';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Cream fur hem
    ctx.fillStyle = '#F4EFE6';
    drawRoundedRect(ctx, cx - 13, base - 20, 26, 5, 2.5);
    ctx.fill();

    // Gold buttons
    ctx.fillStyle = '#E6BF6A';
    ctx.beginPath();
    ctx.arc(cx, base - 31, 1.8, 0, Math.PI * 2);
    ctx.arc(cx, base - 25, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Arms
    ctx.fillStyle = '#114A3B';
    if (armsUp) {
      drawRoundedRect(ctx, cx - 17, base - 47, 6, 15, 3);
      ctx.fill();
      drawRoundedRect(ctx, cx + 11, base - 47, 6, 15, 3);
      ctx.fill();
      ctx.fillStyle = '#C8292E';
      ctx.beginPath();
      ctx.arc(cx - 14, base - 48, 3.8, 0, Math.PI * 2);
      ctx.arc(cx + 14, base - 48, 3.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawRoundedRect(ctx, cx - 15 + stride * 0.3, base - 35, 6, 14, 3);
      ctx.fill();
      drawRoundedRect(ctx, cx + 9 - stride * 0.3, base - 35, 6, 14, 3);
      ctx.fill();
      ctx.fillStyle = '#C8292E';
      ctx.beginPath();
      ctx.arc(cx - 12 + stride * 0.3, base - 21, 3.5, 0, Math.PI * 2);
      ctx.arc(cx + 12 - stride * 0.3, base - 21, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flowing crimson scarf
    ctx.fillStyle = '#DC2626';
    drawRoundedRect(ctx, cx - 10, base - 40, 20, 6, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 6, base - 35);
    ctx.lineTo(cx - 14 - scarfSwing, base - 25);
    ctx.lineTo(cx - 9 - scarfSwing, base - 22);
    ctx.lineTo(cx - 2, base - 34);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = '#F5CFB3';
    ctx.beginPath();
    ctx.arc(cx, base - 47, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9E6E4E';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Cheeks & eyes
    ctx.fillStyle = '#E8927C';
    ctx.beginPath();
    ctx.arc(cx + 5, base - 45, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.arc(cx + 3.5, base - 48, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Cozy knitted beanie
    ctx.fillStyle = '#B91C1C';
    ctx.beginPath();
    ctx.arc(cx, base - 50, 10.5, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FAF6EE';
    drawRoundedRect(ctx, cx - 11, base - 52, 22, 5, 2.5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx - 1, base - 60, 4.2, 0, Math.PI * 2);
    ctx.fill();
  };

  drawFrame(0, 0, 0, false, 1);
  drawFrame(48, 0, -1.5, false, 2);
  drawFrame(96, 5, -1.5, false, 5);
  drawFrame(144, -5, -1, false, 3);
  drawFrame(192, 4, -5, true, 7);
  drawFrame(240, 0, -3, true, 2);

  registerSpritesheet(scene, 'player', canvas, 48, 64);
}

function generateSantaTexture(scene: Phaser.Scene): void {
  const [canvas, ctx] = makeCanvas(64, 80);
  const cx = 32;
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, 75, 18, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boots
  ctx.fillStyle = '#1C1917';
  drawRoundedRect(ctx, cx - 15, 62, 12, 14, 3);
  ctx.fill();
  drawRoundedRect(ctx, cx + 3, 62, 12, 14, 3);
  ctx.fill();
  // Red coat
  ctx.fillStyle = '#B91C1C';
  drawRoundedRect(ctx, cx - 20, 30, 40, 36, 12);
  ctx.fill();
  // White trim
  ctx.fillStyle = '#FAF6EE';
  drawRoundedRect(ctx, cx - 21, 59, 42, 7, 3.5);
  ctx.fill();
  ctx.fillRect(cx - 3, 30, 6, 32);
  // Belt + gold buckle
  ctx.fillStyle = '#1C1917';
  ctx.fillRect(cx - 20, 47, 40, 6);
  ctx.fillStyle = '#E6BF6A';
  drawRoundedRect(ctx, cx - 7, 46, 14, 8, 2);
  ctx.fill();
  ctx.fillStyle = '#1C1917';
  ctx.fillRect(cx - 3.5, 48.5, 7, 3);
  // Arms
  ctx.fillStyle = '#B91C1C';
  drawRoundedRect(ctx, cx - 27, 32, 9, 20, 4);
  ctx.fill();
  drawRoundedRect(ctx, cx + 18, 24, 9, 20, 4);
  ctx.fill();
  ctx.fillStyle = '#FAF6EE';
  ctx.beginPath();
  ctx.arc(cx - 22.5, 52, 4.5, 0, Math.PI * 2);
  ctx.arc(cx + 22.5, 24, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Face
  ctx.fillStyle = '#F5CBB0';
  ctx.beginPath();
  ctx.arc(cx, 22, 11.5, 0, Math.PI * 2);
  ctx.fill();
  // Fluffy beard
  ctx.fillStyle = '#FAF6EE';
  ctx.beginPath();
  ctx.moveTo(cx - 12, 23);
  ctx.quadraticCurveTo(cx - 14, 41, cx, 43);
  ctx.quadraticCurveTo(cx + 14, 41, cx + 12, 23);
  ctx.closePath();
  ctx.fill();
  // Eyes & rosy nose
  ctx.fillStyle = '#1C1917';
  ctx.beginPath();
  ctx.arc(cx - 4.5, 19.5, 1.5, 0, Math.PI * 2);
  ctx.arc(cx + 4.5, 19.5, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D96F5C';
  ctx.beginPath();
  ctx.arc(cx, 22.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Hat
  ctx.fillStyle = '#B91C1C';
  ctx.beginPath();
  ctx.moveTo(cx - 12, 16);
  ctx.quadraticCurveTo(cx + 2, 0, cx + 16, 13);
  ctx.lineTo(cx + 11, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FAF6EE';
  drawRoundedRect(ctx, cx - 13, 13, 26, 5.5, 2.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + 16, 13, 4.5, 0, Math.PI * 2);
  ctx.fill();
  registerCanvas(scene, 'npc_santa', canvas);
}

function generateElfTexture(scene: Phaser.Scene): void {
  const [canvas, ctx] = makeCanvas(48, 64);
  const cx = 24;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(cx, 60, 12, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Curled elf shoes
  ctx.fillStyle = '#92400E';
  drawRoundedRect(ctx, cx - 11, 52, 9, 8, 3);
  ctx.fill();
  drawRoundedRect(ctx, cx + 2, 52, 9, 8, 3);
  ctx.fill();
  // Striped tights
  ctx.fillStyle = '#FAF6EE';
  ctx.fillRect(cx - 7, 42, 5, 11);
  ctx.fillRect(cx + 2, 42, 5, 11);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(cx - 7, 45, 5, 3);
  ctx.fillRect(cx + 2, 45, 5, 3);
  // Tunic
  ctx.fillStyle = '#15803D';
  ctx.beginPath();
  ctx.moveTo(cx - 12, 44);
  ctx.lineTo(cx - 9, 26);
  ctx.lineTo(cx + 9, 26);
  ctx.lineTo(cx + 12, 44);
  ctx.closePath();
  ctx.fill();
  // Gold collar
  ctx.fillStyle = '#E6BF6A';
  ctx.beginPath();
  ctx.moveTo(cx - 9, 26);
  ctx.lineTo(cx, 33);
  ctx.lineTo(cx + 9, 26);
  ctx.closePath();
  ctx.fill();
  // Head
  ctx.fillStyle = '#F5CFB3';
  ctx.beginPath();
  ctx.arc(cx, 19, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1C1917';
  ctx.beginPath();
  ctx.arc(cx - 3, 18.5, 1.3, 0, Math.PI * 2);
  ctx.arc(cx + 3, 18.5, 1.3, 0, Math.PI * 2);
  ctx.fill();
  // Pointy hat
  ctx.fillStyle = '#16A34A';
  ctx.beginPath();
  ctx.moveTo(cx - 10, 14);
  ctx.lineTo(cx + 4, 1);
  ctx.lineTo(cx + 10, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#DC2626';
  drawRoundedRect(ctx, cx - 10.5, 12, 21, 4, 2);
  ctx.fill();
  ctx.fillStyle = '#E6BF6A';
  ctx.beginPath();
  ctx.arc(cx + 4, 2, 3, 0, Math.PI * 2);
  ctx.fill();
  // Holding gift clipboard
  ctx.fillStyle = '#D4A853';
  drawRoundedRect(ctx, cx + 8, 30, 9, 11, 2);
  ctx.fill();
  ctx.fillStyle = '#FAF6EE';
  ctx.fillRect(cx + 9.5, 32, 6, 7);
  registerCanvas(scene, 'npc_elf', canvas);
}

function generateChildTexture(scene: Phaser.Scene, key: string, coatColor: string, scarfColor: string): void {
  const [canvas, ctx] = makeCanvas(44, 56);
  const cx = 22;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(cx, 52, 10, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.fillRect(cx - 6, 42, 5, 9);
  ctx.fillRect(cx + 1, 42, 5, 9);
  ctx.fillStyle = coatColor;
  drawRoundedRect(ctx, cx - 10, 26, 20, 18, 6);
  ctx.fill();
  ctx.fillStyle = scarfColor;
  drawRoundedRect(ctx, cx - 9, 24, 18, 4.5, 2);
  ctx.fill();
  ctx.fillStyle = '#F5CFB3';
  ctx.beginPath();
  ctx.arc(cx, 17, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1C1917';
  ctx.beginPath();
  ctx.arc(cx - 2.6, 16.5, 1.3, 0, Math.PI * 2);
  ctx.arc(cx + 2.6, 16.5, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = scarfColor;
  ctx.beginPath();
  ctx.arc(cx, 14, 8.2, Math.PI, 0, false);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FAF6EE';
  ctx.beginPath();
  ctx.arc(cx, 5.5, 3, 0, Math.PI * 2);
  ctx.fill();
  registerCanvas(scene, key, canvas);
}

function generateFamilyTexture(scene: Phaser.Scene): void {
  const [canvas, ctx] = makeCanvas(86, 76);
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(43, 72, 34, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Parent 1 (left, navy coat)
  ctx.fillStyle = '#1E3A5F';
  drawRoundedRect(ctx, 10, 30, 24, 34, 7);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.fillRect(14, 62, 6, 10);
  ctx.fillRect(24, 62, 6, 10);
  ctx.fillStyle = '#F5CFB3';
  ctx.beginPath();
  ctx.arc(22, 20, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#B91C1C';
  drawRoundedRect(ctx, 14, 27, 16, 5, 2.5);
  ctx.fill();
  ctx.fillStyle = '#3B2820';
  ctx.beginPath();
  ctx.arc(22, 16, 9, Math.PI, 0, false);
  ctx.fill();

  // Parent 2 (right, burgundy coat)
  ctx.fillStyle = '#7F1D1D';
  drawRoundedRect(ctx, 50, 32, 24, 32, 7);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.fillRect(54, 62, 6, 10);
  ctx.fillRect(64, 62, 6, 10);
  ctx.fillStyle = '#E8BE9E';
  ctx.beginPath();
  ctx.arc(62, 22, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E6BF6A';
  drawRoundedRect(ctx, 54, 29, 16, 5, 2.5);
  ctx.fill();
  ctx.fillStyle = '#1E1A18';
  ctx.beginPath();
  ctx.arc(62, 18, 9, Math.PI, 0, false);
  ctx.fill();

  // Child between them
  ctx.fillStyle = '#15803D';
  drawRoundedRect(ctx, 34, 46, 18, 19, 5);
  ctx.fill();
  ctx.fillStyle = '#F5CFB3';
  ctx.beginPath();
  ctx.arc(43, 39, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F6D483';
  ctx.beginPath();
  ctx.arc(43, 36, 7, Math.PI, 0, false);
  ctx.fill();
  registerCanvas(scene, 'npc_family', canvas);
}

function generateBakerTexture(scene: Phaser.Scene): void {
  const [canvas, ctx] = makeCanvas(56, 72);
  const cx = 28;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(cx, 68, 14, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7C2D12';
  drawRoundedRect(ctx, cx - 14, 30, 28, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#FAF6EE';
  ctx.fillRect(cx - 10, 32, 20, 26);
  ctx.fillStyle = '#F5CFB3';
  ctx.beginPath();
  ctx.arc(cx, 21, 9, 0, Math.PI * 2);
  ctx.fill();
  // Chef toque
  ctx.fillStyle = '#FAF6EE';
  ctx.beginPath();
  ctx.arc(cx - 5, 11, 6, 0, Math.PI * 2);
  ctx.arc(cx + 5, 11, 6, 0, Math.PI * 2);
  ctx.arc(cx, 8, 7, 0, Math.PI * 2);
  ctx.fill();
  drawRoundedRect(ctx, cx - 9, 12, 18, 6, 2);
  ctx.fill();
  // Tray of cookies
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(cx + 6, 40, 18, 4);
  ctx.fillStyle = '#C27834';
  ctx.beginPath();
  ctx.arc(cx + 12, 38, 3, 0, Math.PI * 2);
  ctx.arc(cx + 19, 38, 3, 0, Math.PI * 2);
  ctx.fill();
  registerCanvas(scene, 'npc_baker', canvas);
}

function generateReindeerTexture(scene: Phaser.Scene, key: string, rudolph: boolean): void {
  const [canvas, ctx] = makeCanvas(82, 72);
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(42, 68, 25, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs
  ctx.fillStyle = '#6B4226';
  ctx.fillRect(24, 46, 5, 21);
  ctx.fillRect(32, 48, 4.5, 19);
  ctx.fillRect(48, 46, 5, 21);
  ctx.fillRect(55, 48, 4.5, 19);
  // Hooves
  ctx.fillStyle = '#29201B';
  ctx.fillRect(23.5, 64, 6, 4);
  ctx.fillRect(31.5, 64, 5.5, 4);
  ctx.fillRect(47.5, 64, 6, 4);
  ctx.fillRect(54.5, 64, 5.5, 4);
  // Body
  ctx.fillStyle = '#8B5A34';
  drawRoundedRect(ctx, 18, 30, 44, 22, 11);
  ctx.fill();
  // Fluffy tail
  ctx.fillStyle = '#E8D5BC';
  ctx.beginPath();
  ctx.arc(17, 36, 5, 0, Math.PI * 2);
  ctx.fill();
  // Neck & head
  ctx.fillStyle = '#8B5A34';
  ctx.beginPath();
  ctx.moveTo(49, 34);
  ctx.lineTo(59, 18);
  ctx.lineTo(68, 22);
  ctx.lineTo(60, 40);
  ctx.closePath();
  ctx.fill();
  drawRoundedRect(ctx, 56, 16, 20, 13, 6);
  ctx.fill();
  // Antlers
  ctx.strokeStyle = '#52341E';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(60, 17);
  ctx.lineTo(55, 5);
  ctx.moveTo(57, 10);
  ctx.lineTo(50, 7);
  ctx.moveTo(63, 17);
  ctx.lineTo(69, 4);
  ctx.moveTo(66, 9);
  ctx.lineTo(74, 7);
  ctx.stroke();
  // Festive collar + bells
  ctx.fillStyle = '#B91C1C';
  ctx.fillRect(51, 30, 11, 5);
  ctx.fillStyle = '#E6BF6A';
  ctx.beginPath();
  ctx.arc(54, 37, 2.8, 0, Math.PI * 2);
  ctx.arc(59, 37, 2.8, 0, Math.PI * 2);
  ctx.fill();
  // Eye
  ctx.fillStyle = '#1C1917';
  ctx.beginPath();
  ctx.arc(64, 21, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Nose
  if (rudolph) {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
    ctx.beginPath();
    ctx.arc(76, 23, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EF4444';
  } else {
    ctx.fillStyle = '#2A1D17';
  }
  ctx.beginPath();
  ctx.arc(76, 23, 3.6, 0, Math.PI * 2);
  ctx.fill();
  registerCanvas(scene, key, canvas);
}

function generateCottageTextures(scene: Phaser.Scene): void {
  const build = (key: string, wall: string, roof: string) => {
    const [canvas, ctx] = makeCanvas(180, 168);
    // Chimney
    ctx.fillStyle = '#57534E';
    ctx.fillRect(126, 20, 22, 42);
    ctx.fillStyle = '#F4F7FA';
    drawRoundedRect(ctx, 123, 18, 28, 7, 3);
    ctx.fill();
    // Timber wall
    ctx.fillStyle = wall;
    ctx.fillRect(22, 72, 136, 94);
    ctx.strokeStyle = '#3B281E';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 72, 136, 94);
    // Door
    ctx.fillStyle = '#5C261E';
    drawRoundedRect(ctx, 76, 114, 28, 52, 4);
    ctx.fill();
    ctx.fillStyle = '#E6BF6A';
    ctx.beginPath();
    ctx.arc(98, 141, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Wreath on door
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(90, 129, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(90, 123, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Glowing amber windows
    const windows = [38, 118];
    for (const wx of windows) {
      ctx.fillStyle = '#F6C453';
      ctx.fillRect(wx, 94, 26, 28);
      ctx.strokeStyle = '#432B1D';
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, 94, 26, 28);
      ctx.beginPath();
      ctx.moveTo(wx + 13, 94);
      ctx.lineTo(wx + 13, 122);
      ctx.moveTo(wx, 108);
      ctx.lineTo(wx + 26, 108);
      ctx.stroke();
    }
    // Roof
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(8, 76);
    ctx.lineTo(90, 18);
    ctx.lineTo(172, 76);
    ctx.closePath();
    ctx.fill();
    // Thick snow cap on roof
    ctx.fillStyle = '#F4F7FA';
    ctx.beginPath();
    ctx.moveTo(6, 76);
    ctx.lineTo(90, 15);
    ctx.lineTo(174, 76);
    ctx.lineTo(160, 82);
    ctx.lineTo(90, 29);
    ctx.lineTo(20, 82);
    ctx.closePath();
    ctx.fill();
    // Warm string lights along eaves
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#F6D483' : '#DC2626';
      ctx.beginPath();
      ctx.arc(22 + i * 17, 77, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    registerCanvas(scene, key, canvas);
  };
  build('prop_cottage_warm', '#7C5438', '#4A2B24');
  build('prop_cottage_pine', '#2E4C46', '#332824');
}

function generateCarnivalStallTextures(scene: Phaser.Scene): void {
  const build = (key: string, stripeA: string, stripeB: string, signText: string) => {
    const [canvas, ctx] = makeCanvas(136, 124);
    // Wooden poles
    ctx.fillStyle = '#6B4226';
    ctx.fillRect(14, 44, 8, 80);
    ctx.fillRect(114, 44, 8, 80);
    // Back warm interior
    ctx.fillStyle = '#2B1F19';
    ctx.fillRect(20, 48, 96, 48);
    // Warm lamp glow inside
    ctx.fillStyle = 'rgba(246, 196, 83, 0.32)';
    ctx.fillRect(20, 48, 96, 40);
    // Wooden counter
    ctx.fillStyle = '#8B5A34';
    ctx.fillRect(10, 82, 116, 40);
    ctx.fillStyle = '#A9744A';
    ctx.fillRect(6, 78, 124, 9);
    // Signboard
    ctx.fillStyle = '#0F3D2E';
    drawRoundedRect(ctx, 24, 54, 88, 22, 4);
    ctx.fill();
    ctx.strokeStyle = '#D4A853';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#FAF6EE';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(signText, 68, 69);
    // Striped awning
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
      ctx.fillRect(8 + i * 20, 24, 20, 24);
      ctx.beginPath();
      ctx.arc(18 + i * 20, 48, 10, 0, Math.PI);
      ctx.fill();
    }
    // Snow on awning
    ctx.fillStyle = '#F4F7FA';
    drawRoundedRect(ctx, 6, 18, 124, 10, 5);
    ctx.fill();
    registerCanvas(scene, key, canvas);
  };
  build('prop_stall_cocoa', '#B91C1C', '#FAF6EE', 'HOT COCOA');
  build('prop_stall_bakery', '#92400E', '#FAF6EE', 'BAKERY');
  build('prop_stall_toys', '#15803D', '#FAF6EE', 'TOY SHOP');
  build('prop_stall_candy', '#DC2626', '#E6BF6A', 'CANDY');
}

function generateTreeTextures(scene: Phaser.Scene): void {
  const buildTree = (key: string, decorated: boolean) => {
    const [canvas, ctx] = makeCanvas(132, 186);
    // Trunk
    ctx.fillStyle = '#5C3A21';
    ctx.fillRect(54, 146, 24, 38);
    // Layered evergreen boughs
    const tiers = [
      { top: 18, bottom: 72, halfW: 34, fill: '#19614B' },
      { top: 48, bottom: 112, halfW: 48, fill: '#134F3D' },
      { top: 82, bottom: 152, halfW: 60, fill: '#0E4031' },
    ];
    for (const t of tiers) {
      ctx.fillStyle = t.fill;
      ctx.beginPath();
      ctx.moveTo(66, t.top);
      ctx.lineTo(66 - t.halfW, t.bottom);
      ctx.lineTo(66 + t.halfW, t.bottom);
      ctx.closePath();
      ctx.fill();
      // Subtle snow tips
      ctx.fillStyle = 'rgba(244,247,250,0.85)';
      ctx.beginPath();
      ctx.moveTo(66, t.top);
      ctx.lineTo(66 - t.halfW * 0.4, t.top + 18);
      ctx.quadraticCurveTo(66, t.top + 12, 66 + t.halfW * 0.4, t.top + 18);
      ctx.closePath();
      ctx.fill();
    }
    if (decorated) {
      // Gold star topper
      ctx.fillStyle = '#F6D483';
      ctx.beginPath();
      ctx.arc(66, 16, 10, 0, Math.PI * 2);
      ctx.fill();
      // Warm garland & baubles
      const baubles = [
        [52, 64, '#DC2626'], [78, 60, '#F6D483'], [44, 98, '#F6D483'],
        [66, 92, '#DC2626'], [88, 102, '#60A5FA'], [34, 136, '#DC2626'],
        [56, 130, '#F6D483'], [78, 138, '#FAF6EE'], [98, 132, '#DC2626'],
      ] as const;
      for (const [bx, by, col] of baubles) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    registerCanvas(scene, key, canvas);
  };
  buildTree('prop_tree_decorated', true);
  buildTree('prop_tree_pine', false);
}

function generateDecorTextures(scene: Phaser.Scene): void {
  // Snowman
  {
    const [canvas, ctx] = makeCanvas(56, 78);
    ctx.fillStyle = '#F4F7FA';
    ctx.beginPath();
    ctx.arc(28, 59, 17, 0, Math.PI * 2);
    ctx.arc(28, 37, 12.5, 0, Math.PI * 2);
    ctx.arc(28, 20, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    drawRoundedRect(ctx, 18, 27, 20, 5, 2.5);
    ctx.fill();
    ctx.fillRect(31, 29, 5, 13);
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(28, 20);
    ctx.lineTo(41, 22);
    ctx.lineTo(28, 24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1C1917';
    ctx.fillRect(19, 11, 18, 4);
    ctx.fillRect(22, 2, 12, 10);
    ctx.beginPath();
    ctx.arc(25, 17, 1.5, 0, Math.PI * 2);
    ctx.arc(31, 17, 1.5, 0, Math.PI * 2);
    ctx.arc(28, 35, 1.7, 0, Math.PI * 2);
    ctx.arc(28, 42, 1.7, 0, Math.PI * 2);
    ctx.fill();
    registerCanvas(scene, 'prop_snowman', canvas);
  }

  // Streetlamp with warm halo
  {
    const [canvas, ctx] = makeCanvas(64, 152);
    const grad = ctx.createRadialGradient(32, 26, 4, 32, 26, 32);
    grad.addColorStop(0, 'rgba(255, 221, 130, 0.72)');
    grad.addColorStop(1, 'rgba(255, 221, 130, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(32, 26, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(29, 34, 6, 116);
    ctx.fillRect(22, 142, 20, 8);
    ctx.fillStyle = '#F6D483';
    drawRoundedRect(ctx, 22, 16, 20, 22, 4);
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#DC2626';
    drawRoundedRect(ctx, 25, 58, 14, 7, 3);
    ctx.fill();
    registerCanvas(scene, 'prop_lamp', canvas);
  }

  // Carnival entrance arch
  {
    const [canvas, ctx] = makeCanvas(168, 176);
    ctx.fillStyle = '#5C3A21';
    ctx.fillRect(14, 48, 14, 126);
    ctx.fillRect(140, 48, 14, 126);
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(84, 68, 66, Math.PI, 0, false);
    ctx.stroke();
    ctx.strokeStyle = '#D4A853';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(84, 68, 66, Math.PI, 0, false);
    ctx.stroke();
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI + (Math.PI * i) / 8;
      ctx.fillStyle = i % 2 === 0 ? '#F6D483' : '#DC2626';
      ctx.beginPath();
      ctx.arc(84 + Math.cos(a) * 66, 68 + Math.sin(a) * 66, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#0F3D2E';
    drawRoundedRect(ctx, 32, 34, 104, 28, 6);
    ctx.fill();
    ctx.strokeStyle = '#E6BF6A';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FAF6EE';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('CARNIVAL 2026', 84, 52);
    registerCanvas(scene, 'prop_arch_carnival', canvas);
  }

  // Ferris wheel silhouette (festive rotating carnival anchor)
  {
    const [canvas, ctx] = makeCanvas(196, 224);
    const cx = 98, cy = 94, r = 74;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - 52, 222);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 52, 222);
    ctx.stroke();
    ctx.strokeStyle = '#D4A853';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(230, 191, 106, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      const gx = cx + Math.cos(a) * r;
      const gy = cy + Math.sin(a) * r;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(gx, gy);
      ctx.stroke();
      ctx.fillStyle = i % 2 === 0 ? '#DC2626' : '#F6D483';
      drawRoundedRect(ctx, gx - 6, gy - 4, 12, 10, 3);
      ctx.fill();
    }
    ctx.fillStyle = '#F6D483';
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.fill();
    registerCanvas(scene, 'prop_ferris_wheel', canvas);
  }
}

function generateSleighTextures(scene: Phaser.Scene): void {
  // Parked sleigh filled with presents
  const [canvas, ctx] = makeCanvas(168, 96);
  // Gold runners
  ctx.strokeStyle = '#D4A853';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(16, 86);
  ctx.lineTo(140, 86);
  ctx.quadraticCurveTo(158, 86, 152, 68);
  ctx.stroke();
  ctx.fillStyle = '#D4A853';
  ctx.fillRect(40, 68, 5, 18);
  ctx.fillRect(108, 68, 5, 18);
  // Gifts stacked inside
  ctx.fillStyle = '#15803D';
  ctx.fillRect(30, 26, 26, 26);
  ctx.fillStyle = '#E6BF6A';
  ctx.fillRect(41, 26, 4, 26);
  ctx.fillStyle = '#2563EB';
  ctx.fillRect(58, 32, 22, 22);
  ctx.fillStyle = '#FAF6EE';
  ctx.fillRect(67, 32, 4, 22);
  // Crimson ornate body
  ctx.fillStyle = '#991B1B';
  ctx.beginPath();
  ctx.moveTo(18, 42);
  ctx.lineTo(118, 48);
  ctx.quadraticCurveTo(136, 44, 134, 68);
  ctx.lineTo(24, 72);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#E6BF6A';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Lantern on bow
  ctx.fillStyle = '#F6D483';
  ctx.beginPath();
  ctx.arc(134, 48, 5, 0, Math.PI * 2);
  ctx.fill();
  registerCanvas(scene, 'prop_sleigh_parked', canvas);

  // Flying sleigh silhouette for sky flyby
  const [flyCanvas, fctx] = makeCanvas(240, 80);
  // Two miniature reindeer silhouettes pulling ahead
  const drawMiniDeer = (dx: number, dy: number, rudolph: boolean) => {
    fctx.fillStyle = '#6B4226';
    drawRoundedRect(fctx, dx, dy + 14, 30, 12, 6);
    fctx.fill();
    fctx.fillRect(dx + 22, dy + 4, 8, 12);
    fctx.fillRect(dx + 26, dy + 2, 12, 8);
    fctx.fillRect(dx + 4, dy + 24, 4, 12);
    fctx.fillRect(dx + 22, dy + 24, 4, 12);
    fctx.strokeStyle = '#E6BF6A';
    fctx.lineWidth = 1.8;
    fctx.beginPath();
    fctx.moveTo(dx + 24, dy + 4);
    fctx.lineTo(dx + 20, dy - 6);
    fctx.moveTo(dx + 28, dy + 4);
    fctx.lineTo(dx + 32, dy - 6);
    fctx.stroke();
    if (rudolph) {
      fctx.fillStyle = '#EF4444';
      fctx.beginPath();
      fctx.arc(dx + 39, dy + 6, 3.2, 0, Math.PI * 2);
      fctx.fill();
    }
  };
  drawMiniDeer(186, 18, true);
  drawMiniDeer(134, 24, false);
  // Golden glowing reins
  fctx.strokeStyle = 'rgba(246, 212, 131, 0.85)';
  fctx.lineWidth = 2;
  fctx.beginPath();
  fctx.moveTo(96, 44);
  fctx.lineTo(192, 34);
  fctx.stroke();
  // Flying sleigh + Santa silhouette
  fctx.fillStyle = '#B91C1C';
  drawRoundedRect(fctx, 18, 34, 78, 28, 10);
  fctx.fill();
  fctx.strokeStyle = '#E6BF6A';
  fctx.lineWidth = 3;
  fctx.beginPath();
  fctx.moveTo(8, 66);
  fctx.lineTo(100, 66);
  fctx.quadraticCurveTo(116, 66, 112, 52);
  fctx.stroke();
  fctx.fillStyle = '#DC2626';
  fctx.beginPath();
  fctx.arc(54, 24, 10, 0, Math.PI * 2);
  fctx.fill();
  fctx.fillStyle = '#FAF6EE';
  fctx.beginPath();
  fctx.arc(58, 26, 5, 0, Math.PI * 2);
  fctx.fill();
  registerCanvas(scene, 'flying_sleigh', flyCanvas);
}

function generateCollectibleTextures(scene: Phaser.Scene): void {
  // Gift box
  {
    const [c, ctx] = makeCanvas(36, 36);
    ctx.fillStyle = '#DC2626';
    drawRoundedRect(ctx, 5, 11, 26, 21, 3);
    ctx.fill();
    ctx.fillStyle = '#F6D483';
    ctx.fillRect(15.5, 11, 5, 21);
    ctx.fillRect(5, 19, 26, 4.5);
    ctx.beginPath();
    ctx.arc(14, 9, 4.5, 0, Math.PI * 2);
    ctx.arc(22, 9, 4.5, 0, Math.PI * 2);
    ctx.fill();
    registerCanvas(scene, 'col_gift', c);
  }
  // Hot cocoa mug
  {
    const [c, ctx] = makeCanvas(36, 36);
    ctx.strokeStyle = '#FAF6EE';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(26, 20, 5.5, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.fillStyle = '#B91C1C';
    drawRoundedRect(ctx, 8, 12, 18, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#FAF6EE';
    ctx.beginPath();
    ctx.arc(13, 12, 3, 0, Math.PI * 2);
    ctx.arc(18, 11, 3.2, 0, Math.PI * 2);
    ctx.arc(22, 12, 2.8, 0, Math.PI * 2);
    ctx.fill();
    registerCanvas(scene, 'col_cocoa', c);
  }
  // Gingerbread cookie
  {
    const [c, ctx] = makeCanvas(36, 36);
    ctx.fillStyle = '#B4692D';
    ctx.beginPath();
    ctx.arc(18, 10, 6, 0, Math.PI * 2);
    ctx.fill();
    drawRoundedRect(ctx, 11, 16, 14, 15, 5);
    ctx.fill();
    ctx.fillRect(6, 16, 24, 5);
    ctx.fillStyle = '#FAF6EE';
    ctx.beginPath();
    ctx.arc(16, 9, 1.3, 0, Math.PI * 2);
    ctx.arc(20, 9, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(18, 20, 2, 0, Math.PI * 2);
    ctx.arc(18, 26, 2, 0, Math.PI * 2);
    ctx.fill();
    registerCanvas(scene, 'col_cookie', c);
  }
  // Candy cane
  {
    const [c, ctx] = makeCanvas(36, 36);
    ctx.strokeStyle = '#FAF6EE';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(22, 31);
    ctx.lineTo(22, 12);
    ctx.arc(15, 12, 7, 0, Math.PI, true);
    ctx.stroke();
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 7;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(22, 31);
    ctx.lineTo(22, 12);
    ctx.arc(15, 12, 7, 0, Math.PI, true);
    ctx.stroke();
    registerCanvas(scene, 'col_candy_cane', c);
  }
  // Bell
  {
    const [c, ctx] = makeCanvas(36, 36);
    ctx.fillStyle = '#E6BF6A';
    ctx.beginPath();
    ctx.moveTo(18, 6);
    ctx.quadraticCurveTo(28, 12, 29, 26);
    ctx.lineTo(7, 26);
    ctx.quadraticCurveTo(8, 12, 18, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.arc(18, 28, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(18, 7, 3, 0, Math.PI * 2);
    ctx.fill();
    registerCanvas(scene, 'col_bell', c);
  }
  // Carnival Star
  {
    const [c, ctx] = makeCanvas(40, 40);
    const cx = 20, cy = 20;
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
    grad.addColorStop(0, 'rgba(246, 212, 131, 0.75)');
    grad.addColorStop(1, 'rgba(246, 212, 131, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F6D483';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 13 : 6;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    registerCanvas(scene, 'col_star', c);
  }
  // Snowflake particle
  {
    const [c, ctx] = makeCanvas(12, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(6, 6, 4.2, 0, Math.PI * 2);
    ctx.fill();
    registerCanvas(scene, 'particle_snow', c);
  }
}

function generateTileTextures(scene: Phaser.Scene): void {
  // Ground snow tile
  {
    const [c, ctx] = makeCanvas(128, 120);
    ctx.fillStyle = '#1E2E33';
    ctx.fillRect(0, 22, 128, 98);
    ctx.fillStyle = '#273D42';
    ctx.fillRect(0, 22, 128, 18);
    // Cobblestone details
    ctx.fillStyle = '#172529';
    for (let i = 0; i < 6; i++) {
      drawRoundedRect(ctx, 8 + i * 21, 52 + (i % 2) * 16, 16, 10, 3);
      ctx.fill();
    }
    // Thick snow blanket top
    ctx.fillStyle = '#E8EEF5';
    ctx.fillRect(0, 0, 128, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 128, 10);
    // Drifts
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = '#E8EEF5';
      ctx.beginPath();
      ctx.arc(14 + i * 26, 20, 12, 0, Math.PI);
      ctx.fill();
    }
    registerCanvas(scene, 'tile_ground', c);
  }
  // Wood bridge platform
  {
    const [c, ctx] = makeCanvas(180, 28);
    ctx.fillStyle = '#6E4427';
    drawRoundedRect(ctx, 0, 8, 180, 20, 5);
    ctx.fill();
    ctx.fillStyle = '#8B5A34';
    ctx.fillRect(4, 10, 172, 6);
    ctx.fillStyle = '#F4F7FA';
    drawRoundedRect(ctx, 0, 0, 180, 11, 5);
    ctx.fill();
    registerCanvas(scene, 'plat_wood', c);
  }
  // Snow ledge platform
  {
    const [c, ctx] = makeCanvas(180, 28);
    ctx.fillStyle = '#335361';
    drawRoundedRect(ctx, 0, 8, 180, 20, 8);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, 0, 0, 180, 13, 6);
    ctx.fill();
    registerCanvas(scene, 'plat_snow', c);
  }
  // Luminous transparent crescent moon (zero opaque cutout disc)
  {
    const [c, ctx] = makeCanvas(128, 128);
    const glow = ctx.createRadialGradient(64, 64, 14, 64, 64, 62);
    glow.addColorStop(0, 'rgba(250, 246, 238, 0.34)');
    glow.addColorStop(0.45, 'rgba(246, 212, 131, 0.14)');
    glow.addColorStop(1, 'rgba(246, 212, 131, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 128, 128);

    const [mc, mctx] = makeCanvas(128, 128);
    mctx.fillStyle = '#FAF6EE';
    mctx.beginPath();
    mctx.arc(64, 64, 24, 0, Math.PI * 2);
    mctx.fill();
    mctx.globalCompositeOperation = 'destination-out';
    mctx.beginPath();
    mctx.arc(73, 56, 21, 0, Math.PI * 2);
    mctx.fill();
    mctx.globalCompositeOperation = 'source-over';

    ctx.drawImage(mc, 0, 0);
    registerCanvas(scene, 'moon_crescent', c);
  }
}
