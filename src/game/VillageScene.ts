import Phaser from 'phaser';
import { getLevelById } from '../data/levels';
import { HudSnapshot, LevelConfig, NpcDef } from '../types/game';
import { audioEngine } from './audio';
import { gameBridge } from './PhaserGameBridge';
import { generateGameTextures } from './textures';

interface NpcEntity {
  def: NpcDef;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  beacon?: Phaser.GameObjects.Text;
  baseX: number;
  baseY: number;
  phase: number;
  greeted: boolean;
}

interface MovingPlatformEntity {
  sprite: Phaser.Physics.Arcade.Image;
  baseX: number;
  moveRange: number;
  moveSpeed: number;
  phase: number;
  prevX: number;
}

interface CollectibleEntity {
  id: string;
  points: number;
  sprite: Phaser.Physics.Arcade.Image;
  baseY: number;
  phase: number;
  collected: boolean;
  isStar: boolean;
}

export class VillageScene extends Phaser.Scene {
  private level!: LevelConfig;
  private player!: Phaser.Physics.Arcade.Sprite;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyE!: Phaser.Input.Keyboard.Key;
  private keyEnter!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;

  private groundGroup!: Phaser.Physics.Arcade.StaticGroup;
  private platformGroup!: Phaser.Physics.Arcade.StaticGroup;
  private movingPlatforms: MovingPlatformEntity[] = [];
  private collectibles: CollectibleEntity[] = [];
  private npcEntities: NpcEntity[] = [];
  private flyingSleigh?: Phaser.GameObjects.Image;
  private auroraGraphics?: Phaser.GameObjects.Graphics;
  private garlandBulbs: Phaser.GameObjects.Arc[] = [];
  private speechBubble?: Phaser.GameObjects.Container;
  private speechHideTimer = 0;

  private giftsCollected = 0;
  private score = 0;
  private greetingsCount = 0;
  private elapsedSec = 0;
  private dsaSolved = false;
  private toastText: string | null = null;
  private toastTimer = 0;
  private hudEmitTimer = 0;

  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private stepTimer = 0;
  private wasOnGround = true;
  private playerState: 'idle' | 'walk' | 'jump' | 'fall' | 'cheer' = 'idle';
  private cheerTimer = 0;
  private sleighFlyActive = false;

  private readonly groundY = 580;

  constructor() {
    super('VillageScene');
  }

  public preload(): void {
    // Generated storybook backdrop (served from /src/assets/images/...)
    if (!this.textures.exists('storybook_bg')) {
      this.load.image(
        'storybook_bg',
        `${import.meta.env.BASE_URL}src/assets/images/carnival_village_bg_1798042483524.jpg`
      );
    }
  }

  public create(): void {
    generateGameTextures(this);
    this.createPlayerAnims();

    if (this.input.keyboard) {
      this.input.keyboard.disableGlobalCapture();
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.keyE = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
      this.keyEnter = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
      this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    }

    gameBridge.registerSceneHooks({
      loadLevel: (levelId: number) => {
        this.scene.restart({ levelId });
      },
      markDsaSolved: () => {
        this.dsaSolved = true;
        this.cheerTimer = 1.6;
        this.showToast('Station cleared! Sleigh lights energized.');
        this.spawnSparkleBurst(this.player.x, this.player.y - 24, 0xe6bf6a, 24);
        audioEngine.playSleighBells();
        if (this.level.isFinale) {
          this.launchSleighFlyby();
        }
        this.emitHud(true);
      },
      triggerSleighFlyby: () => {
        this.launchSleighFlyby();
      },
    });

    const data = this.scene.settings.data as { levelId?: number } | undefined;
    const levelId = data?.levelId ?? gameBridge.currentLevelId ?? 1;
    this.buildLevel(getLevelById(levelId));

    this.events.once('shutdown', () => {
      this.movingPlatforms = [];
      this.collectibles = [];
      this.npcEntities = [];
      this.garlandBulbs = [];
    });
  }

  private createPlayerAnims(): void {
    if (!this.anims.exists('player_idle')) {
      this.anims.create({
        key: 'player_idle',
        frames: [
          { key: 'player', frame: 0 },
          { key: 'player', frame: 1 },
        ],
        frameRate: 2.8,
        repeat: -1,
      });
    }
    if (!this.anims.exists('player_walk')) {
      this.anims.create({
        key: 'player_walk',
        frames: [
          { key: 'player', frame: 2 },
          { key: 'player', frame: 3 },
        ],
        frameRate: 7.5,
        repeat: -1,
      });
    }
    if (!this.anims.exists('player_jump')) {
      this.anims.create({
        key: 'player_jump',
        frames: [{ key: 'player', frame: 4 }],
        frameRate: 4,
      });
    }
    if (!this.anims.exists('player_cheer')) {
      this.anims.create({
        key: 'player_cheer',
        frames: [
          { key: 'player', frame: 5 },
          { key: 'player', frame: 0 },
        ],
        frameRate: 5,
        repeat: -1,
      });
    }
  }

  private buildLevel(level: LevelConfig): void {
    this.level = level;
    this.giftsCollected = 0;
    this.score = 0;
    this.greetingsCount = 0;
    this.elapsedSec = 0;
    this.dsaSolved = false;
    this.sleighFlyActive = false;
    this.cheerTimer = 0;
    this.toastText = `Level ${level.id}: ${level.title} · Gather ${level.requiredGifts} gifts`;
    this.toastTimer = 4.2;
    this.movingPlatforms = [];
    this.collectibles = [];
    this.npcEntities = [];
    this.garlandBulbs = [];
    this.flyingSleigh = undefined;
    this.speechBubble = undefined;
    this.auroraGraphics = undefined;
    this.speechHideTimer = 0;

    const worldH = 720;
    this.physics.world.setBounds(0, 0, level.worldWidth, worldH);
    this.cameras.main.setBounds(0, 0, level.worldWidth, worldH);

    // 1. Sky gradient backdrop
    const skyGfx = this.add.graphics().setScrollFactor(0);
    const topCol = Phaser.Display.Color.HexStringToColor(level.skyTop).color;
    const botCol = Phaser.Display.Color.HexStringToColor(level.skyBottom).color;
    skyGfx.fillGradientStyle(topCol, topCol, botCol, botCol, 1);
    skyGfx.fillRect(0, 0, 1920, worldH);

    // Storybook village parallax backdrop image (subtle alpha so Phaser sprites pop cleanly!)
    if (this.textures.exists('storybook_bg')) {
      const bg = this.add
        .image(640, 320, 'storybook_bg')
        .setScrollFactor(0.14, 0)
        .setAlpha(0.36)
        .setDepth(-4);
      const scale = Math.max(1500 / bg.width, 680 / bg.height);
      bg.setScale(scale);
    }

    // Subtle twilight vignette overlay for strong foreground figure-ground separation
    const scrim = this.add.graphics().setScrollFactor(0).setDepth(-3);
    scrim.fillStyle(0x071614, 0.32);
    scrim.fillRect(0, 0, 1920, worldH);

    // Aurora ribbons
    this.auroraGraphics = this.add.graphics().setScrollFactor(0.08, 0).setDepth(-2);

    // Distant snow-capped hills parallax layer
    const ridgeGfx = this.add.graphics().setScrollFactor(0.28, 0).setDepth(-2);
    ridgeGfx.fillStyle(0x0f2d32, 0.88);
    ridgeGfx.beginPath();
    ridgeGfx.moveTo(0, 585);
    for (let x = 0; x <= 2000; x += 180) {
      ridgeGfx.lineTo(x + 90, 445 + Math.sin(x * 0.008 + level.id) * 42);
      ridgeGfx.lineTo(x + 180, 520 + Math.cos(x * 0.01) * 18);
    }
    ridgeGfx.lineTo(2000, 720);
    ridgeGfx.lineTo(0, 720);
    ridgeGfx.closePath();
    ridgeGfx.fill();

    // Twinkling stars
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 197 + level.id * 53) % 1600);
      const sy = 22 + ((i * 89) % 210);
      const star = this.add.circle(sx, sy, 1.2 + (i % 3) * 0.7, 0xfaf6ee, 0.65).setScrollFactor(0.05, 0).setDepth(-2);
      this.tweens.add({
        targets: star,
        alpha: 0.18,
        duration: 1400 + (i % 5) * 420,
        yoyo: true,
        repeat: -1,
        delay: i * 90,
      });
    }

    // 2. Ground collision layer
    this.groundGroup = this.physics.add.staticGroup();
    for (let x = 64; x < level.worldWidth + 128; x += 128) {
      const tile = this.groundGroup.create(x, this.groundY + 60, 'tile_ground') as Phaser.Physics.Arcade.Image;
      tile.setOrigin(0.5, 0.5).setDepth(2);
      tile.refreshBody();
    }

    // 3. Overhead warm carnival string lights across the street
    this.buildGarlandLights(level.worldWidth);

    // 4. Scenery props (cottages, stalls, decorated trees, Ferris wheel, sleigh, snowman, lamps)
    for (const p of level.props) {
      const texKey = `prop_${p.kind}`;
      if (!this.textures.exists(texKey)) continue;
      const img = this.add.image(p.x, p.y, texKey).setOrigin(0.5, 1).setDepth(p.kind === 'ferris_wheel' ? 0 : 1);
      if (p.scale) img.setScale(p.scale);
      if (p.kind === 'arch_carnival') img.setDepth(5);
    }

    // 5. Elevated one-way platforms & moving snow lifts
    this.platformGroup = this.physics.add.staticGroup();
    for (const pl of level.platforms) {
      const texKey = pl.kind === 'snow_ledge' ? 'plat_snow' : 'plat_wood';
      if (pl.kind === 'moving') {
        const mp = this.physics.add.image(pl.x, pl.y, texKey).setImmovable(true).setDepth(3);
        (mp.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
        (mp.body as Phaser.Physics.Arcade.Body).checkCollision.down = false;
        (mp.body as Phaser.Physics.Arcade.Body).checkCollision.left = false;
        (mp.body as Phaser.Physics.Arcade.Body).checkCollision.right = false;
        mp.setDisplaySize(pl.w, 26);
        this.movingPlatforms.push({
          sprite: mp,
          baseX: pl.x,
          moveRange: pl.moveRange ?? 70,
          moveSpeed: pl.moveSpeed ?? 1.0,
          phase: Math.random() * Math.PI * 2,
          prevX: pl.x,
        });
      } else {
        const plat = this.platformGroup.create(pl.x, pl.y, texKey) as Phaser.Physics.Arcade.Image;
        plat.setDisplaySize(pl.w, 26).setDepth(3);
        plat.refreshBody();
        const body = plat.body as Phaser.Physics.Arcade.StaticBody;
        body.checkCollision.down = false;
        body.checkCollision.left = false;
        body.checkCollision.right = false;
      }
    }

    // 6. Living NPCs (Santa, children, families, elves, reindeer, baker)
    for (let i = 0; i < level.npcs.length; i++) {
      const def = level.npcs[i];
      const sprite = this.add.image(def.x, def.y, `npc_${def.kind}`).setOrigin(0.5, 1).setDepth(4);

      const labelText = def.isStation ? `DSA Station: ${level.dsa.topicLabel}` : def.name;
      const label = this.add
        .text(def.x, def.y - sprite.height - 14, labelText, {
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSize: def.isStation ? '13px' : '12px',
          fontStyle: 'bold',
          color: def.isStation ? '#F6D483' : '#FAF6EE',
          backgroundColor: def.isStation ? 'rgba(11, 34, 32, 0.88)' : 'rgba(9, 27, 24, 0.68)',
          padding: { x: 8, y: 3 },
        })
        .setOrigin(0.5, 1)
        .setDepth(8);

      let beacon: Phaser.GameObjects.Text | undefined;
      if (def.isStation) {
        beacon = this.add
          .text(def.x, def.y - sprite.height - 40, '▼', {
            fontFamily: 'system-ui, sans-serif',
            fontSize: '18px',
            color: '#F6D483',
          })
          .setOrigin(0.5, 1)
          .setDepth(9);
        this.tweens.add({
          targets: beacon,
          y: beacon.y - 10,
          duration: 620,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }

      this.npcEntities.push({
        def,
        sprite,
        label,
        beacon,
        baseX: def.x,
        baseY: def.y,
        phase: i * 1.1,
        greeted: false,
      });
    }

    // 7. Collectibles (gifts, cocoa, gingerbread, candy canes, bells, stars)
    for (let i = 0; i < level.collectibles.length; i++) {
      const col = level.collectibles[i];
      const sprite = this.physics.add
        .image(col.x, col.y, `col_${col.kind}`)
        .setDepth(5)
        .setBounce(0);
      (sprite.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
      this.collectibles.push({
        id: col.id,
        points: col.points,
        sprite,
        baseY: col.y,
        phase: i * 0.7,
        collected: false,
        isStar: col.kind === 'star',
      });
    }

    // 8. Optional ambient flying sleigh across the twilight sky
    if (level.hasFlyingSleigh) {
      this.flyingSleigh = this.add.image(-180, 145, 'flying_sleigh').setDepth(-1).setScale(1.05).setAlpha(0.95);
    }

    // 9. Player character
    this.player = this.physics.add
      .sprite(115, this.groundY - 60, 'player', 0)
      .setDepth(6)
      .setCollideWorldBounds(true);
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    pBody.setGravityY(1080);
    pBody.setSize(28, 52);
    pBody.setOffset(10, 10);
    this.player.play('player_idle');

    // Colliders
    this.physics.add.collider(this.player, this.groundGroup);
    this.physics.add.collider(this.player, this.platformGroup);
    for (const mp of this.movingPlatforms) {
      this.physics.add.collider(this.player, mp.sprite);
    }

    // Gentle snow particle system covering the camera viewport
    this.add.particles(0, -10, 'particle_snow', {
      x: { min: 0, max: level.worldWidth },
      y: { min: -20, max: 10 },
      speedY: { min: 32, max: 72 },
      speedX: { min: -28, max: 20 },
      scale: { min: 0.25, max: 0.78 },
      alpha: { min: 0.3, max: 0.85 },
      lifespan: 11000,
      frequency: 110,
      quantity: 2,
    }).setDepth(10);

    // Camera follow
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    this.cameras.main.setDeadzone(110, 60);

    this.emitHud(true);
  }

  private buildGarlandLights(worldWidth: number): void {
    const wireGfx = this.add.graphics().setDepth(3);
    wireGfx.lineStyle(2, 0x263535, 0.85);
    const span = 260;
    const baseY = 235;
    for (let x = 0; x < worldWidth; x += span) {
      const midX = x + span / 2;
      const curve = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(x, baseY),
        new Phaser.Math.Vector2(midX, baseY + 52),
        new Phaser.Math.Vector2(x + span, baseY)
      );
      curve.draw(wireGfx, 18);
      for (let t = 0.14; t <= 0.88; t += 0.18) {
        const pt = curve.getPoint(t);
        const col = Math.round(t * 10) % 2 === 0 ? 0xf6d483 : 0xe85d5d;
        const bulb = this.add.circle(pt.x, pt.y + 3, 4.2, col, 0.92).setDepth(4);
        this.garlandBulbs.push(bulb);
      }
    }
  }

  private launchSleighFlyby(): void {
    if (!this.flyingSleigh || !this.flyingSleigh.active) {
      this.flyingSleigh = this.add.image(this.player.x - 280, 170, 'flying_sleigh').setDepth(7).setScale(1.25);
    }
    this.sleighFlyActive = true;
    this.flyingSleigh.setPosition(Math.max(40, this.cameras.main.scrollX - 180), 190).setDepth(7).setScale(1.25);
    audioEngine.playSleighBells();
    this.tweens.add({
      targets: this.flyingSleigh,
      x: this.cameras.main.scrollX + 1400,
      y: 95,
      duration: 4200,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.sleighFlyActive = false;
      },
    });
  }

  private showSpeechBubble(x: number, y: number, speaker: string, text: string): void {
    this.speechBubble?.destroy();
    const wrapText = this.add
      .text(0, 0, `${speaker}: ${text}`, {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '12px',
        color: '#FAF6EE',
        wordWrap: { width: 250 },
        align: 'center',
      })
      .setOrigin(0.5, 0.5);

    const padX = 14;
    const padY = 10;
    const bg = this.add.graphics();
    bg.fillStyle(0x0b2220, 0.94);
    bg.lineStyle(1.5, 0xd4a853, 0.85);
    bg.fillRoundedRect(
      -wrapText.width / 2 - padX,
      -wrapText.height / 2 - padY,
      wrapText.width + padX * 2,
      wrapText.height + padY * 2,
      10
    );
    bg.strokeRoundedRect(
      -wrapText.width / 2 - padX,
      -wrapText.height / 2 - padY,
      wrapText.width + padX * 2,
      wrapText.height + padY * 2,
      10
    );

    const clampedX = Phaser.Math.Clamp(x, 155, this.level.worldWidth - 155);
    this.speechBubble = this.add.container(clampedX, y - 115, [bg, wrapText]).setDepth(15);
    this.speechHideTimer = 4.6;
  }

  private spawnSparkleBurst(x: number, y: number, tint: number, count = 12): void {
    for (let i = 0; i < count; i++) {
      const p = this.add.circle(x, y, 2.5 + Math.random() * 2.5, tint, 0.95).setDepth(12);
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const dist = 34 + Math.random() * 44;
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 14,
        alpha: 0,
        scale: 0.2,
        duration: 540 + Math.random() * 200,
        onComplete: () => p.destroy(),
      });
    }
  }

  private showToast(text: string, duration = 3.2): void {
    this.toastText = text;
    this.toastTimer = duration;
  }

  public update(time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.drawAurora(time);

    // Subtle garland twinkle
    for (let i = 0; i < this.garlandBulbs.length; i++) {
      this.garlandBulbs[i].setAlpha(0.62 + 0.38 * Math.sin(time * 0.003 + i * 0.9));
    }

    if (gameBridge.paused) {
      if (this.input.keyboard && this.input.keyboard.enabled) {
        this.input.keyboard.enabled = false;
      }
      return;
    }
    if (this.input.keyboard && !this.input.keyboard.enabled) {
      const tag = document.activeElement?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        this.input.keyboard.enabled = true;
      }
    }

    this.elapsedSec += dt;

    // Move snow lifts and gently carry player standing on them
    for (const mp of this.movingPlatforms) {
      mp.prevX = mp.sprite.x;
      const nextX = mp.baseX + Math.sin(time * 0.001 * mp.moveSpeed + mp.phase) * mp.moveRange;
      mp.sprite.setX(nextX);
      const mBody = mp.sprite.body as Phaser.Physics.Arcade.Body;
      mBody.updateFromGameObject();
      const dx = nextX - mp.prevX;
      const pBody = this.player.body as Phaser.Physics.Arcade.Body;
      const standingOn =
        pBody.blocked.down &&
        Math.abs(pBody.bottom - mBody.top) < 10 &&
        pBody.right > mBody.left &&
        pBody.left < mBody.right;
      if (standingOn) {
        this.player.x += dx;
      }
    }

    // Bobbing collectibles + pickup check
    for (const col of this.collectibles) {
      if (col.collected) continue;
      col.sprite.y = col.baseY + Math.sin(time * 0.004 + col.phase) * 6;
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y - 6, col.sprite.x, col.sprite.y);
      if (dist < 42) {
        col.collected = true;
        this.giftsCollected += 1;
        this.score += col.points;
        audioEngine.playCollect(col.isStar);
        this.spawnSparkleBurst(col.sprite.x, col.sprite.y, col.isStar ? 0xf6d483 : 0xdc2626, col.isStar ? 18 : 10);
        col.sprite.destroy();
        if (this.giftsCollected === this.level.requiredGifts) {
          this.showToast('Gift quota reached! Head to the Elf DSA Station ahead.');
          audioEngine.playSuccess();
        }
        this.emitHud(true);
      }
    }

    // Gentle NPC idle/patrol animation
    for (const npc of this.npcEntities) {
      if (npc.def.patrolRange) {
        const nextX = npc.baseX + Math.sin(time * 0.0012 + npc.phase) * npc.def.patrolRange;
        npc.sprite.setFlipX(nextX < npc.sprite.x);
        npc.sprite.x = nextX;
        npc.label.x = nextX;
      }
      npc.sprite.y = npc.baseY + Math.abs(Math.sin(time * 0.0028 + npc.phase)) * -3;
    }

    // Ambient sleigh flyby
    if (this.flyingSleigh && this.flyingSleigh.active && !this.sleighFlyActive) {
      this.flyingSleigh.x += 48 * dt;
      this.flyingSleigh.y = 140 + Math.sin(time * 0.0015) * 18;
      if (this.flyingSleigh.x > this.level.worldWidth + 240) {
        this.flyingSleigh.x = -240;
      }
    }

    // Speech bubble fade timer
    if (this.speechHideTimer > 0) {
      this.speechHideTimer -= dt;
      if (this.speechHideTimer <= 0) {
        this.speechBubble?.destroy();
        this.speechBubble = undefined;
      }
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastText = null;
      }
    }

    this.updatePlayerMovement(dt);
    this.handleNearbyInteraction();

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.1) {
      this.hudEmitTimer = 0;
      this.emitHud(false);
    }
  }

  private drawAurora(time: number): void {
    const g = this.auroraGraphics;
    if (!g) return;
    g.clear();
    const tint = this.level?.auroraTint ?? 0x52d6a6;
    g.lineStyle(34, tint, 0.08);
    g.beginPath();
    for (let x = -40; x <= 1650; x += 60) {
      const y = 110 + Math.sin(x * 0.004 + time * 0.00045) * 34 + Math.cos(x * 0.007) * 16;
      if (x === -40) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokePath();

    g.lineStyle(18, 0xe6bf6a, 0.05);
    g.beginPath();
    for (let x = -40; x <= 1650; x += 60) {
      const y = 148 + Math.cos(x * 0.005 + time * 0.00038) * 26;
      if (x === -40) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokePath();
  }

  private updatePlayerMovement(dt: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down;

    if (onGround && !this.wasOnGround) {
      audioEngine.playLand();
      this.spawnSparkleBurst(this.player.x, body.bottom, 0xf4f7fa, 5);
    }
    this.wasOnGround = onGround;

    if (onGround) this.coyoteTimer = 0.12;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    const kbLeft = Boolean(this.cursors?.left.isDown || this.keyA?.isDown);
    const kbRight = Boolean(this.cursors?.right.isDown || this.keyD?.isDown);
    const moveLeft = Boolean(kbLeft || gameBridge.input.left);
    const moveRight = Boolean(kbRight || gameBridge.input.right);

    const kbJumpJust = Boolean(
      (this.cursors && Phaser.Input.Keyboard.JustDown(this.cursors.up)) ||
      (this.keyW && Phaser.Input.Keyboard.JustDown(this.keyW)) ||
      (this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace))
    );
    const kbJumpHeld = Boolean(this.cursors?.up.isDown || this.keyW?.isDown || this.keySpace?.isDown);

    if (kbJumpJust || gameBridge.input.jumpPressed) {
      this.jumpBufferTimer = 0.12;
      gameBridge.input.jumpPressed = false;
      audioEngine.unlock();
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    const speed = 265;
    if (moveLeft && !moveRight) {
      body.setVelocityX(-speed);
      this.player.setFlipX(true);
    } else if (moveRight && !moveLeft) {
      body.setVelocityX(speed);
      this.player.setFlipX(false);
    } else {
      body.setVelocityX(body.velocity.x * 0.72);
      if (Math.abs(body.velocity.x) < 12) body.setVelocityX(0);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      body.setVelocityY(-545);
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;
      audioEngine.playJump();
      this.spawnSparkleBurst(this.player.x, body.bottom, 0xf4f7fa, 6);
    }

    // Variable jump height cut
    if (!kbJumpHeld && !gameBridge.input.jumpHeld && body.velocity.y < -220) {
      body.setVelocityY(body.velocity.y * 0.9);
    }

    // Animation state machine
    if (this.cheerTimer > 0) {
      this.cheerTimer -= dt;
      this.playerState = 'cheer';
      this.player.play('player_cheer', true);
    } else if (!onGround) {
      this.playerState = body.velocity.y < 0 ? 'jump' : 'fall';
      this.player.play('player_jump', true);
    } else if (Math.abs(body.velocity.x) > 25) {
      this.playerState = 'walk';
      this.player.play('player_walk', true);
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.27;
        audioEngine.playStep();
      }
    } else {
      this.playerState = 'idle';
      this.player.play('player_idle', true);
    }
  }

  private getNearbyPrompt(): HudSnapshot['nearbyPrompt'] {
    // Check parked sleigh launchpad at end of level
    const sleighX = this.level.worldWidth - 190;
    if (this.dsaSolved && Math.abs(this.player.x - sleighX) < 110) {
      return {
        id: 'sleigh',
        label: this.level.isFinale ? 'Launch Grand Sleigh' : 'Board Sleigh · Complete Level',
        kind: 'sleigh',
      };
    }

    let closest: NpcEntity | null = null;
    let closestDist = 96;
    for (const npc of this.npcEntities) {
      const dist = Math.abs(this.player.x - npc.sprite.x);
      if (dist < closestDist) {
        closestDist = dist;
        closest = npc;
      }
    }

    if (!closest) return null;
    if (closest.def.isStation) {
      return {
        id: closest.def.id,
        label: this.dsaSolved
          ? `Replay ${this.level.dsa.stationName}`
          : this.giftsCollected >= this.level.requiredGifts
            ? `Open ${this.level.dsa.stationName}`
            : `Start ${this.level.dsa.stationName} (${this.giftsCollected}/${this.level.requiredGifts} gifts)`,
        kind: 'station',
      };
    }
    return {
      id: closest.def.id,
      label: `Talk to ${closest.def.name}`,
      kind: 'npc',
      greeting: closest.def.greeting,
    };
  }

  private handleNearbyInteraction(): void {
    const interactJust = Boolean(
      (this.keyE && Phaser.Input.Keyboard.JustDown(this.keyE)) ||
      (this.keyEnter && Phaser.Input.Keyboard.JustDown(this.keyEnter)) ||
      gameBridge.input.interactPressed
    );
    if (!interactJust) return;
    gameBridge.input.interactPressed = false;
    audioEngine.unlock();

    const prompt = this.getNearbyPrompt();
    if (!prompt) return;

    if (prompt.kind === 'sleigh') {
      audioEngine.playSleighBells();
      gameBridge.emitSleighLaunch();
      return;
    }

    if (prompt.kind === 'station') {
      gameBridge.emitOpenDsa(this.level.id);
      return;
    }

    const npc = this.npcEntities.find((n) => n.def.id === prompt.id);
    if (npc) {
      audioEngine.playGreet();
      if (!npc.greeted) {
        npc.greeted = true;
        this.greetingsCount += 1;
        this.score += 50;
        this.spawnSparkleBurst(npc.sprite.x, npc.sprite.y - 44, 0xf6d483, 8);
      }
      this.showSpeechBubble(npc.sprite.x, npc.sprite.y, npc.def.name, npc.def.greeting);
      this.emitHud(true);
    }
  }

  private emitHud(force: boolean): void {
    if (!this.level) return;
    if (!force && !this.player) return;
    gameBridge.emitHud({
      levelId: this.level.id,
      giftsCollected: this.giftsCollected,
      giftsTotal: this.collectibles.length,
      giftsRequired: this.level.requiredGifts,
      score: this.score,
      greetingsCount: this.greetingsCount,
      elapsedSec: Math.round(this.elapsedSec),
      dsaUnlocked: this.giftsCollected >= this.level.requiredGifts,
      dsaSolved: this.dsaSolved,
      nearbyPrompt: this.getNearbyPrompt(),
      toastText: this.toastText,
      playerState: this.playerState,
    });
  }
}
