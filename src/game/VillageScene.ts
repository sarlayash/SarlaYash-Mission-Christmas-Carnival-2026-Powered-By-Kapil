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
  stationGlow?: Phaser.GameObjects.Ellipse;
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
  halo: Phaser.GameObjects.Arc;
  baseY: number;
  phase: number;
  collected: boolean;
  isStar: boolean;
}

export class VillageScene extends Phaser.Scene {
  private level!: LevelConfig;
  private player!: Phaser.Physics.Arcade.Sprite;
  private playerGlow!: Phaser.GameObjects.Ellipse;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyS!: Phaser.Input.Keyboard.Key;
  private keyE!: Phaser.Input.Keyboard.Key;
  private keyEnter!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;

  private groundGroup!: Phaser.Physics.Arcade.StaticGroup;
  private platformGroup!: Phaser.Physics.Arcade.StaticGroup;
  private platformColliders: Phaser.Physics.Arcade.Collider[] = [];
  private movingPlatforms: MovingPlatformEntity[] = [];
  private collectibles: CollectibleEntity[] = [];
  private npcEntities: NpcEntity[] = [];
  private flyingSleigh?: Phaser.GameObjects.Image;
  private snowflakes: Array<{
    dot: Phaser.GameObjects.Arc;
    vx: number;
    vy: number;
    swayAmp: number;
    swayFreq: number;
    phase: number;
  }> = [];
  private auroraGraphics?: Phaser.GameObjects.Graphics;
  private skyGfx?: Phaser.GameObjects.Graphics;
  private scrimGfx?: Phaser.GameObjects.Graphics;
  private storybookBg?: Phaser.GameObjects.Image;
  private moonContainer?: Phaser.GameObjects.Container;
  private ferrisLights: Array<{ dot: Phaser.GameObjects.Arc; cx: number; cy: number; r: number; angle: number }> = [];
  private smokeTimer = 0;
  private chimneyCoords: Array<{ x: number; y: number }> = [];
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

  // Responsive, forgiving platformer physics state
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private airJumpsRemaining = 1;
  private dropThroughTimer = 0;
  private stepTimer = 0;
  private wasOnGround = true;
  private playerState: 'idle' | 'walk' | 'jump' | 'fall' | 'cheer' = 'idle';
  private cheerTimer = 0;
  private sleighFlyActive = false;

  // Native window keyboard fallback so movement & jumps ALWAYS work after OAuth popups,
  // React button focus, or Phaser scene restarts.
  private nativeHeld = new Set<string>();
  private nativeJustPressed = new Set<string>();
  private onNativeKeyDown?: (e: KeyboardEvent) => void;
  private onNativeKeyUp?: (e: KeyboardEvent) => void;
  private onWindowBlur?: () => void;

  private readonly groundY = 590;
  private readonly worldH = 720;

  constructor() {
    super('VillageScene');
  }

  public preload(): void {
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
      this.input.keyboard.enabled = true;
      this.input.keyboard.disableGlobalCapture();
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.keyS = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
      this.keyE = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
      this.keyEnter = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
      this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    }

    // Native window keyboard listeners ensure arrow/WASD/Space/E always work reliably
    // across desktop, touchscreen laptops, Google Sign-In popup return, and scene restarts.
    this.nativeHeld.clear();
    this.nativeJustPressed.clear();
    this.onNativeKeyDown = (e: KeyboardEvent) => {
      if (gameBridge.paused) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      const code = e.code;
      if (
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'Space' ||
        code === 'KeyA' ||
        code === 'KeyD' ||
        code === 'KeyW' ||
        code === 'KeyS' ||
        code === 'KeyE' ||
        code === 'Enter'
      ) {
        if (
          code === 'ArrowLeft' ||
          code === 'ArrowRight' ||
          code === 'ArrowUp' ||
          code === 'ArrowDown' ||
          code === 'Space'
        ) {
          e.preventDefault();
        }
        // If focus lingered on a HUD button, release it so Space/Enter act on the game
        if (document.activeElement instanceof HTMLButtonElement) {
          document.activeElement.blur();
        }
        if (!this.nativeHeld.has(code)) {
          this.nativeJustPressed.add(code);
        }
        this.nativeHeld.add(code);
        audioEngine.unlock();
      }
    };
    this.onNativeKeyUp = (e: KeyboardEvent) => {
      this.nativeHeld.delete(e.code);
    };
    this.onWindowBlur = () => {
      this.nativeHeld.clear();
      this.nativeJustPressed.clear();
      gameBridge.resetInput();
    };
    window.addEventListener('keydown', this.onNativeKeyDown, { passive: false });
    window.addEventListener('keyup', this.onNativeKeyUp);
    window.addEventListener('blur', this.onWindowBlur);

    gameBridge.registerSceneHooks({
      loadLevel: (levelId: number) => {
        this.rebuildLevel(levelId);
      },
      markDsaSolved: () => {
        this.dsaSolved = true;
        this.cheerTimer = 1.6;
        this.showToast('Station cleared! Head to Santa’s Sleigh →');
        if (this.player) {
          this.spawnSparkleBurst(this.player.x, this.player.y - 24, 0xe6bf6a, 24);
        }
        audioEngine.playSleighBells();
        if (this.level?.isFinale) {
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

    const handleResize = () => {
      if (!this.sys?.isActive()) return;
      this.applyViewportLayout();
    };
    this.scale.on('resize', handleResize);

    this.events.once('shutdown', () => {
      this.scale.off('resize', handleResize);
      if (this.onNativeKeyDown) window.removeEventListener('keydown', this.onNativeKeyDown);
      if (this.onNativeKeyUp) window.removeEventListener('keyup', this.onNativeKeyUp);
      if (this.onWindowBlur) window.removeEventListener('blur', this.onWindowBlur);
      this.nativeHeld.clear();
      this.nativeJustPressed.clear();
      this.clearLevelObjects();
    });
  }

  private clearLevelObjects(): void {
    for (const c of this.platformColliders) {
      c.destroy();
    }
    this.platformColliders = [];
    this.groundGroup?.clear(true, true);
    this.platformGroup?.clear(true, true);
    this.tweens.killAll();
    this.children.removeAll(true);
    this.movingPlatforms = [];
    this.collectibles = [];
    this.npcEntities = [];
    this.garlandBulbs = [];
    this.ferrisLights = [];
    this.chimneyCoords = [];
    this.snowflakes = [];
    this.flyingSleigh = undefined;
    this.speechBubble = undefined;
    this.auroraGraphics = undefined;
    this.skyGfx = undefined;
    this.scrimGfx = undefined;
    this.storybookBg = undefined;
    this.moonContainer = undefined;
  }

  private rebuildLevel(levelId: number): void {
    if (!this.sys?.isActive()) return;
    this.nativeHeld.clear();
    this.nativeJustPressed.clear();
    gameBridge.resetInput();
    this.cameras.main.stopFollow();
    this.clearLevelObjects();
    if (this.input.keyboard) {
      this.input.keyboard.enabled = true;
      this.input.keyboard.resetKeys();
    }
    this.buildLevel(getLevelById(levelId));
  }

  private applyViewportLayout(): void {
    if (!this.level) return;
    const vw = Math.max(320, this.scale.width);
    const vh = Math.max(320, this.scale.height);

    // Zoom scales smoothly with screen height so the full village + sky + ground always fit with zero edge clipping
    const zoom = Phaser.Math.Clamp(vh / 700, 0.72, 1.24);
    const cam = this.cameras.main;
    cam.setZoom(zoom);

    const visibleWorldH = vh / zoom;
    // Keep groundY comfortably above bottom edge (leaves room for mobile touch controls & bottom HUD)
    const desiredBottom = Math.max(this.worldH + 20, this.groundY + 125);
    const camTop = Math.min(0, desiredBottom - visibleWorldH);
    const camH = Math.max(desiredBottom - camTop, visibleWorldH);
    cam.setBounds(0, camTop, this.level.worldWidth, camH);

    // Refresh fixed sky & scrim graphics so they always fill full viewport width/height behind everything
    const bgW = Math.max(vw / zoom + 240, 2200);
    const bgH = Math.max(vh / zoom + 240, 1200);

    if (this.skyGfx) {
      this.skyGfx.clear();
      const topCol = Phaser.Display.Color.HexStringToColor(this.level.skyTop).color;
      const botCol = Phaser.Display.Color.HexStringToColor(this.level.skyBottom).color;
      this.skyGfx.fillGradientStyle(topCol, topCol, botCol, botCol, 1);
      this.skyGfx.fillRect(-bgW * 0.25, -bgH * 0.25, bgW * 1.5, bgH * 1.5);
    }

    if (this.scrimGfx) {
      this.scrimGfx.clear();
      this.scrimGfx.fillStyle(0x071614, 0.22);
      this.scrimGfx.fillRect(-bgW * 0.25, -bgH * 0.25, bgW * 1.5, bgH * 1.5);
    }

    if (this.storybookBg) {
      const targetW = Math.max(vw / zoom + 320, 1850);
      const targetH = Math.max(vh / zoom + 120, 760);
      const scale = Math.max(targetW / this.storybookBg.width, targetH / this.storybookBg.height);
      this.storybookBg.setScale(scale);
      this.storybookBg.setPosition(vw / 2, vh * 0.44);
    }

    if (this.moonContainer) {
      this.moonContainer.setPosition(Math.min(vw * 0.82, 1180), Math.max(84, vh * 0.17));
    }

    // Center camera slightly ahead of player vertically balanced
    cam.setFollowOffset(-Math.min(110, (vw / zoom) * 0.08), 55);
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
        frameRate: 8.5,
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
    this.airJumpsRemaining = 1;
    this.dropThroughTimer = 0;
    this.toastText = `L${level.id}: ${level.title} · Gather ${level.requiredGifts} gifts`;
    this.toastTimer = 3.8;
    this.movingPlatforms = [];
    this.collectibles = [];
    this.npcEntities = [];
    this.garlandBulbs = [];
    this.platformColliders = [];
    this.ferrisLights = [];
    this.chimneyCoords = [];
    this.smokeTimer = 0;
    this.flyingSleigh = undefined;
    this.speechBubble = undefined;
    this.auroraGraphics = undefined;
    this.speechHideTimer = 0;

    this.physics.world.setBounds(0, -140, level.worldWidth, this.worldH + 220);

    // 1. Sky gradient backdrop (DEPTH -10 so it sits BEHIND the aurora village image, stars, mountains & sleigh!)
    this.skyGfx = this.add.graphics().setScrollFactor(0).setDepth(-10);

    // Storybook village parallax backdrop artwork
    if (this.textures.exists('storybook_bg')) {
      this.storybookBg = this.add
        .image(640, 320, 'storybook_bg')
        .setScrollFactor(0.12, 0)
        .setAlpha(0.56)
        .setDepth(-8);
    }

    // Subtle twilight vignette overlay for crisp figure-ground readability
    this.scrimGfx = this.add.graphics().setScrollFactor(0).setDepth(-7);

    // Luminous transparent crescent moon (zero opaque cutout disc over the steeple)
    const moonSprite = this.add.image(0, 0, 'moon_crescent').setScale(1.06);
    this.moonContainer = this.add
      .container(1040, 112, [moonSprite])
      .setScrollFactor(0.03, 0)
      .setDepth(-6);

    // Aurora ribbons
    this.auroraGraphics = this.add.graphics().setScrollFactor(0.07, 0).setDepth(-5);

    // Twinkling stars
    for (let i = 0; i < 48; i++) {
      const sx = (i * 197 + level.id * 67) % 1900;
      const sy = 16 + ((i * 89) % 245);
      const star = this.add
        .circle(sx, sy, 1.1 + (i % 3) * 0.65, i % 5 === 0 ? 0xf6d483 : 0xfaf6ee, 0.72)
        .setScrollFactor(0.04, 0)
        .setDepth(-5);
      this.tweens.add({
        targets: star,
        alpha: 0.16,
        duration: 1300 + (i % 5) * 380,
        yoyo: true,
        repeat: -1,
        delay: i * 85,
      });
    }

    // Distant snow-capped alpine mountain ridges
    const backRidge = this.add.graphics().setScrollFactor(0.16, 0).setDepth(-4);
    backRidge.fillStyle(0x102d38, 0.72);
    backRidge.beginPath();
    backRidge.moveTo(-120, this.groundY + 10);
    for (let x = -120; x <= 2600; x += 220) {
      const peakY = 390 + Math.sin(x * 0.006 + level.id * 0.9) * 58;
      backRidge.lineTo(x + 110, peakY);
      backRidge.lineTo(x + 220, 495 + Math.cos(x * 0.009) * 24);
    }
    backRidge.lineTo(2600, 960);
    backRidge.lineTo(-120, 960);
    backRidge.closePath();
    backRidge.fill();

    // Closer pine-hill silhouette with delicate snow rim
    const ridgeGfx = this.add.graphics().setScrollFactor(0.28, 0).setDepth(-3);
    ridgeGfx.fillStyle(0x0d262b, 0.88);
    ridgeGfx.lineStyle(2, 0xd8ebf5, 0.22);
    ridgeGfx.beginPath();
    ridgeGfx.moveTo(-120, this.groundY + 15);
    for (let x = -120; x <= 2600; x += 170) {
      ridgeGfx.lineTo(x + 85, 470 + Math.sin(x * 0.009 + level.id) * 30);
      ridgeGfx.lineTo(x + 170, 535 + Math.cos(x * 0.011) * 16);
    }
    ridgeGfx.lineTo(2600, 960);
    ridgeGfx.lineTo(-120, 960);
    ridgeGfx.closePath();
    ridgeGfx.fill();
    ridgeGfx.strokePath();

    // 2. Ground collision layer + deep cobblestone skirt extending far below viewport
    const groundSkirt = this.add.graphics().setDepth(1);
    groundSkirt.fillStyle(0x162428, 1);
    groundSkirt.fillRect(-200, this.groundY + 95, level.worldWidth + 400, 620);

    this.groundGroup = this.physics.add.staticGroup();
    for (let x = 64; x < level.worldWidth + 192; x += 128) {
      const tile = this.groundGroup.create(x, this.groundY + 60, 'tile_ground') as Phaser.Physics.Arcade.Image;
      tile.setOrigin(0.5, 0.5).setDepth(2);
      tile.refreshBody();
    }

    // 3. Ambient flying sleigh gliding across the starlight sky on every level
    this.flyingSleigh = this.add
      .image(140 + (level.id * 90) % 400, 125, 'flying_sleigh')
      .setDepth(-2)
      .setScale(1.08)
      .setAlpha(0.95);

    // 4. Overhead warm carnival string lights
    this.buildGarlandLights(level.worldWidth);

    // 5. Scenery props (cottages, stalls, decorated trees, Ferris wheel, sleigh, snowman, lamps)
    for (const p of level.props) {
      const texKey = `prop_${p.kind}`;
      if (!this.textures.exists(texKey)) continue;
      const depth =
        p.kind === 'ferris_wheel'
          ? 0
          : p.kind === 'arch_carnival'
            ? 5
            : p.kind === 'lamp'
              ? 2
              : 1;
      const img = this.add.image(p.x, p.y, texKey).setOrigin(0.5, 1).setDepth(depth);
      if (p.scale) img.setScale(p.scale);

      // Animated rotating fairy lights on Ferris wheel
      if (p.kind === 'ferris_wheel') {
        const s = p.scale ?? 1;
        const cx = p.x;
        const cy = p.y - 130 * s;
        const r = 74 * s;
        for (let i = 0; i < 12; i++) {
          const angle = (Math.PI * 2 * i) / 12;
          const dot = this.add
            .circle(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, 4 * s, i % 2 === 0 ? 0xf6d483 : 0xfaf6ee, 0.92)
            .setDepth(1);
          this.ferrisLights.push({ dot, cx, cy, r, angle });
        }
      }

      // Track cottage chimney coordinates for gentle rising smoke puffs
      if (p.kind === 'cottage_warm' || p.kind === 'cottage_pine') {
        const s = p.scale ?? 1;
        this.chimneyCoords.push({ x: p.x + 47 * s, y: p.y - 150 * s });
      }
    }

    // 6. Elevated one-way platforms & moving snow lifts with grounded supports / rails
    this.platformGroup = this.physics.add.staticGroup();
    const supportGfx = this.add.graphics().setDepth(2);
    for (const pl of level.platforms) {
      const texKey = pl.kind === 'snow_ledge' ? 'plat_snow' : 'plat_wood';
      if (pl.kind === 'moving') {
        const range = pl.moveRange ?? 70;
        const leftEnd = pl.x - range - pl.w * 0.35;
        const rightEnd = pl.x + range + pl.w * 0.35;
        // Subtle dashed track rail behind moving snow lift so players immediately read its travel path
        supportGfx.lineStyle(2.5, 0xe6bf6a, 0.38);
        for (let tx = leftEnd; tx < rightEnd; tx += 18) {
          supportGfx.beginPath();
          supportGfx.moveTo(tx, pl.y + 4);
          supportGfx.lineTo(Math.min(tx + 9, rightEnd), pl.y + 4);
          supportGfx.strokePath();
        }
        // End-cap glowing amber nodes
        this.add.circle(leftEnd, pl.y + 4, 4.5, 0xe6bf6a, 0.72).setDepth(2);
        this.add.circle(rightEnd, pl.y + 4, 4.5, 0xe6bf6a, 0.72).setDepth(2);

        const mp = this.physics.add.image(pl.x, pl.y, texKey).setImmovable(true).setDepth(3);
        const body = mp.body as Phaser.Physics.Arcade.Body;
        body.setAllowGravity(false);
        body.checkCollision.down = false;
        body.checkCollision.left = false;
        body.checkCollision.right = false;
        mp.setDisplaySize(pl.w, 26);
        body.updateFromGameObject();

        this.movingPlatforms.push({
          sprite: mp,
          baseX: pl.x,
          moveRange: range,
          moveSpeed: pl.moveSpeed ?? 1.0,
          phase: Math.random() * Math.PI * 2,
          prevX: pl.x,
        });
      } else {
        // Wooden vertical support stilts for ground-anchored wood decks
        if (pl.kind === 'wood' && this.groundY - pl.y <= 175) {
          supportGfx.fillStyle(0x4a2f1d, 0.85);
          supportGfx.fillRect(pl.x - pl.w * 0.38, pl.y + 6, 8, this.groundY - pl.y - 6);
          supportGfx.fillRect(pl.x + pl.w * 0.38 - 8, pl.y + 6, 8, this.groundY - pl.y - 6);
          // Cross-beam shadow
          supportGfx.fillStyle(0x2b1b11, 0.45);
          supportGfx.fillRect(pl.x - pl.w * 0.38 + 8, pl.y + 10, pl.w * 0.76 - 16, 4);
        }

        const plat = this.platformGroup.create(pl.x, pl.y, texKey) as Phaser.Physics.Arcade.Image;
        plat.setDisplaySize(pl.w, 26).setDepth(3);
        plat.refreshBody();
        const body = plat.body as Phaser.Physics.Arcade.StaticBody;
        body.checkCollision.down = false;
        body.checkCollision.left = false;
        body.checkCollision.right = false;
      }
    }

    // 7. Living NPCs (Santa, children, families, elves, reindeer, baker)
    for (let i = 0; i < level.npcs.length; i++) {
      const def = level.npcs[i];
      const sprite = this.add.image(def.x, def.y, `npc_${def.kind}`).setOrigin(0.5, 1).setDepth(4);

      const labelText = def.isStation ? `DSA: ${level.dsa.stationName}` : def.name;
      const label = this.add
        .text(def.x, def.y - sprite.height - 8, labelText, {
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSize: def.isStation ? '12px' : '11px',
          fontStyle: 'bold',
          color: def.isStation ? '#F6D483' : '#FAF6EE',
          backgroundColor: def.isStation ? 'rgba(11, 34, 32, 0.90)' : 'rgba(9, 27, 24, 0.72)',
          padding: { x: 7, y: 2 },
        })
        .setOrigin(0.5, 1)
        .setDepth(8);

      let beacon: Phaser.GameObjects.Text | undefined;
      let stationGlow: Phaser.GameObjects.Ellipse | undefined;
      if (def.isStation) {
        stationGlow = this.add.ellipse(def.x, def.y - 2, 92, 16, 0xe6bf6a, 0.25).setDepth(3);
        this.tweens.add({
          targets: stationGlow,
          scaleX: 1.18,
          alpha: 0.45,
          duration: 1100,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });

        beacon = this.add
          .text(def.x, def.y - sprite.height - 32, '▼', {
            fontFamily: 'system-ui, sans-serif',
            fontSize: '16px',
            color: '#F6D483',
          })
          .setOrigin(0.5, 1)
          .setDepth(9);
        this.tweens.add({
          targets: beacon,
          y: beacon.y - 9,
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
        stationGlow,
        baseX: def.x,
        baseY: def.y,
        phase: i * 1.1,
        greeted: false,
      });
    }

    // 8. Collectibles with soft glowing halos so they pop immediately against dark twilight skies
    for (let i = 0; i < level.collectibles.length; i++) {
      const col = level.collectibles[i];
      const isStar = col.kind === 'star';
      const halo = this.add
        .circle(col.x, col.y, isStar ? 24 : 18, isStar ? 0xf6d483 : 0xfaf6ee, isStar ? 0.2 : 0.1)
        .setDepth(4);
      const sprite = this.physics.add
        .image(col.x, col.y, `col_${col.kind}`)
        .setDepth(5)
        .setBounce(0);
      (sprite.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
      this.collectibles.push({
        id: col.id,
        points: col.points,
        sprite,
        halo,
        baseY: col.y,
        phase: i * 0.7,
        collected: false,
        isStar,
      });
    }

    // 9. Player character + crisp warm spotlight ring under feet
    this.playerGlow = this.add.ellipse(195, this.groundY - 1, 44, 10, 0xf6d483, 0.28).setDepth(3);
    this.player = this.physics.add
      .sprite(195, this.groundY - 58, 'player', 0)
      .setDepth(6)
      .setCollideWorldBounds(true);
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    pBody.setGravityY(920);
    pBody.setSize(28, 52);
    pBody.setOffset(10, 10);
    pBody.setMaxVelocityY(820);
    this.player.play('player_idle');

    // Colliders (all tracked cleanly so rebuildLevel destroys them with zero leaks)
    this.platformColliders.push(this.physics.add.collider(this.player, this.groundGroup));
    this.platformColliders.push(
      this.physics.add.collider(
        this.player,
        this.platformGroup,
        undefined,
        () => this.dropThroughTimer <= 0,
        this
      )
    );
    for (const mp of this.movingPlatforms) {
      this.platformColliders.push(
        this.physics.add.collider(
          this.player,
          mp.sprite,
          undefined,
          () => this.dropThroughTimer <= 0,
          this
        )
      );
    }

    // Pre-warmed live snowfall across the full viewport (guaranteed visible from frame 0 on ALL 15 levels!)
    const sw = Math.max(1280, this.scale.width);
    const sh = Math.max(720, this.scale.height);
    const flakeCount = sw < 640 ? 68 : 105;
    for (let i = 0; i < flakeCount; i++) {
      const big = i % 6 === 0;
      const r = big ? 3.2 : i % 3 === 0 ? 2.2 : 1.5;
      const alpha = big ? 0.9 : i % 3 === 0 ? 0.68 : 0.46;
      const dot = this.add
        .circle(-260 + Math.random() * (sw + 520), -180 + Math.random() * (sh + 360), r, 0xfaf6ee, alpha)
        .setScrollFactor(0)
        .setDepth(11);
      this.snowflakes.push({
        dot,
        vx: (Math.random() - 0.35) * (big ? 24 : 14),
        vy: big ? 62 + Math.random() * 28 : 30 + Math.random() * 26,
        swayAmp: big ? 28 : 16,
        swayFreq: 0.001 + Math.random() * 0.0016,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Apply responsive zoom/bounds first, then start camera smoothly centered on player
    this.applyViewportLayout();
    this.cameras.main.startFollow(this.player, true, 0.1, 0.08);
    this.cameras.main.setDeadzone(80, 50);
    this.cameras.main.centerOn(this.player.x + 180, this.groundY - 170);

    this.emitHud(true);
  }

  private buildGarlandLights(worldWidth: number): void {
    const wireGfx = this.add.graphics().setDepth(3);
    wireGfx.lineStyle(1.8, 0x2a3b3a, 0.78);
    const span = 280;
    const baseY = 202;
    for (let x = 0; x < worldWidth; x += span) {
      const midX = x + span / 2;
      const curve = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(x, baseY),
        new Phaser.Math.Vector2(midX, baseY + 46),
        new Phaser.Math.Vector2(x + span, baseY)
      );
      curve.draw(wireGfx, 18);
      for (let t = 0.14; t <= 0.88; t += 0.18) {
        const pt = curve.getPoint(t);
        const col = Math.round(t * 10) % 2 === 0 ? 0xf6d483 : 0xe85d5d;
        const bulb = this.add.circle(pt.x, pt.y + 3, 3.8, col, 0.9).setDepth(3);
        this.garlandBulbs.push(bulb);
      }
    }
  }

  private launchSleighFlyby(): void {
    if (!this.flyingSleigh || !this.flyingSleigh.active) {
      this.flyingSleigh = this.add
        .image(this.player.x - 280, 170, 'flying_sleigh')
        .setDepth(7)
        .setScale(1.25);
    }
    this.sleighFlyActive = true;
    this.flyingSleigh
      .setPosition(Math.max(40, this.cameras.main.scrollX - 180), 190)
      .setDepth(7)
      .setScale(1.25);
    audioEngine.playSleighBells();
    this.tweens.add({
      targets: this.flyingSleigh,
      x: this.cameras.main.scrollX + 1500,
      y: 92,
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
        wordWrap: { width: 255 },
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

    const clampedX = Phaser.Math.Clamp(x, 160, this.level.worldWidth - 160);
    this.speechBubble = this.add.container(clampedX, y - 122, [bg, wrapText]).setDepth(15);
    this.speechHideTimer = 4.6;
  }

  private spawnFloatingText(x: number, y: number, text: string, color = '#F6D483'): void {
    const label = this.add
      .text(x, y, text, {
        fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color,
        stroke: '#071614',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(14);
    this.tweens.add({
      targets: label,
      y: y - 42,
      alpha: 0,
      scale: 1.15,
      duration: 780,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private spawnJumpRing(x: number, y: number, tint = 0xf6d483): void {
    const ring = this.add.ellipse(x, y, 22, 8, tint, 0.65).setDepth(5);
    this.tweens.add({
      targets: ring,
      scaleX: 2.8,
      scaleY: 1.9,
      alpha: 0,
      duration: 360,
      ease: 'Quad.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  private spawnSparkleBurst(x: number, y: number, tint: number, count = 12): void {
    for (let i = 0; i < count; i++) {
      const p = this.add.circle(x, y, 2.4 + Math.random() * 2.4, tint, 0.95).setDepth(12);
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const dist = 30 + Math.random() * 44;
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 14,
        alpha: 0,
        scale: 0.2,
        duration: 500 + Math.random() * 190,
        onComplete: () => p.destroy(),
      });
    }
  }

  private showToast(text: string, duration = 3.2): void {
    this.toastText = text;
    this.toastTimer = duration;
  }

  public update(time: number, deltaMs: number): void {
    if (!this.player || !this.player.body || !this.level) return;
    const dt = Math.min(0.05, deltaMs / 1000);

    if (gameBridge.paused) {
      this.nativeHeld.clear();
      this.nativeJustPressed.clear();
      if (this.input.keyboard && this.input.keyboard.enabled) {
        this.input.keyboard.enabled = false;
      }
      return;
    }
    if (this.input.keyboard && !this.input.keyboard.enabled) {
      const tag = document.activeElement?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        this.input.keyboard.enabled = true;
        this.input.keyboard.resetKeys();
      }
    }

    this.drawAurora(time);

    for (let i = 0; i < this.garlandBulbs.length; i++) {
      this.garlandBulbs[i].setAlpha(0.62 + 0.38 * Math.sin(time * 0.003 + i * 0.9));
    }

    // Orbit Ferris wheel glowing carnival rim lights
    for (let i = 0; i < this.ferrisLights.length; i++) {
      const fl = this.ferrisLights[i];
      const a = fl.angle + time * 0.00045;
      fl.dot.setPosition(fl.cx + Math.cos(a) * fl.r, fl.cy + Math.sin(a) * fl.r);
      fl.dot.setAlpha(0.6 + 0.4 * Math.sin(time * 0.004 + i));
    }

    // Cozy drifting smoke puffs from cottage chimneys
    this.smokeTimer += dt;
    if (this.smokeTimer >= 0.95 && this.chimneyCoords.length > 0) {
      this.smokeTimer = 0;
      for (const ch of this.chimneyCoords) {
        const puff = this.add.circle(ch.x, ch.y, 4.5, 0xf4f7fa, 0.35).setDepth(1);
        this.tweens.add({
          targets: puff,
          x: ch.x + 18 + Math.random() * 14,
          y: ch.y - 46 - Math.random() * 18,
          scale: 2.4,
          alpha: 0,
          duration: 2100,
          ease: 'Sine.easeOut',
          onComplete: () => puff.destroy(),
        });
      }
    }

    // Live pre-warmed snowfall wrapping cleanly across full viewport on every level (handles zoom < 1 cleanly)
    if (this.snowflakes.length > 0) {
      const sw = Math.max(320, this.scale.width);
      const sh = Math.max(320, this.scale.height);
      const minX = -260;
      const maxX = sw + 260;
      const minY = -180;
      const maxY = sh + 180;
      for (let i = 0; i < this.snowflakes.length; i++) {
        const fl = this.snowflakes[i];
        fl.dot.x += (fl.vx + Math.sin(time * fl.swayFreq + fl.phase) * fl.swayAmp) * dt;
        fl.dot.y += fl.vy * dt;
        if (fl.dot.y > maxY) {
          fl.dot.y = minY;
          fl.dot.x = minX + Math.random() * (maxX - minX);
        }
        if (fl.dot.x > maxX) fl.dot.x = minX;
        if (fl.dot.x < minX) fl.dot.x = maxX;
      }
    }

    this.elapsedSec += dt;

    // Move snow lifts and smoothly carry player standing on them
    for (const mp of this.movingPlatforms) {
      mp.prevX = mp.sprite.x;
      const nextX = mp.baseX + Math.sin(time * 0.001 * mp.moveSpeed + mp.phase) * mp.moveRange;
      mp.sprite.setX(nextX);
      const mBody = mp.sprite.body as Phaser.Physics.Arcade.Body;
      mBody.updateFromGameObject();
      const dx = nextX - mp.prevX;
      const pBody = this.player.body as Phaser.Physics.Arcade.Body;
      const standingOn =
        this.dropThroughTimer <= 0 &&
        pBody.blocked.down &&
        Math.abs(pBody.bottom - mBody.top) < 12 &&
        pBody.right > mBody.left &&
        pBody.left < mBody.right;
      if (standingOn) {
        this.player.x += dx;
      }
    }

    // Bobbing collectibles + generous pickup radius
    for (const col of this.collectibles) {
      if (col.collected) continue;
      const bobY = col.baseY + Math.sin(time * 0.004 + col.phase) * 6;
      col.sprite.y = bobY;
      col.halo.setPosition(col.sprite.x, bobY);
      col.halo.setScale(0.92 + Math.sin(time * 0.005 + col.phase) * 0.14);

      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y - 6,
        col.sprite.x,
        col.sprite.y
      );
      if (dist < 46) {
        col.collected = true;
        this.giftsCollected += 1;
        this.score += col.points;
        audioEngine.playCollect(col.isStar);
        this.spawnSparkleBurst(
          col.sprite.x,
          col.sprite.y,
          col.isStar ? 0xf6d483 : 0xdc2626,
          col.isStar ? 18 : 11
        );
        this.spawnFloatingText(
          col.sprite.x,
          col.sprite.y - 16,
          `+${col.points}`,
          col.isStar ? '#F6D483' : '#FAF6EE'
        );
        col.sprite.destroy();
        col.halo.destroy();
        if (this.giftsCollected === this.level.requiredGifts) {
          this.showToast('Quota reached! Head right to the Elf DSA Station →');
          audioEngine.playSuccess();
        }
        this.emitHud(true);
      }
    }

    // Gentle NPC idle/patrol animation + subtle proximity label emphasis
    for (const npc of this.npcEntities) {
      if (npc.def.patrolRange) {
        const nextX = npc.baseX + Math.sin(time * 0.0011 + npc.phase) * npc.def.patrolRange;
        npc.sprite.setFlipX(nextX < npc.sprite.x);
        npc.sprite.x = nextX;
        npc.label.x = nextX;
      }
      npc.sprite.y = npc.baseY + Math.abs(Math.sin(time * 0.0028 + npc.phase)) * -3;

      const near = Math.abs(this.player.x - npc.sprite.x) < 120;
      npc.label.setScale(near || npc.def.isStation ? 1.04 : 0.94);
      npc.label.setAlpha(near || npc.def.isStation ? 1 : 0.85);
    }

    // Ambient sleigh flyby across upper aurora sky
    if (this.flyingSleigh && this.flyingSleigh.active && !this.sleighFlyActive) {
      this.flyingSleigh.x += 52 * dt;
      this.flyingSleigh.y = 122 + Math.sin(time * 0.0014) * 18;
      if (this.flyingSleigh.x > this.level.worldWidth + 240) {
        this.flyingSleigh.x = -240;
      }
    }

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
    this.nativeJustPressed.clear();

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.09) {
      this.hudEmitTimer = 0;
      this.emitHud(false);
    }
  }

  private drawAurora(time: number): void {
    const g = this.auroraGraphics;
    if (!g) return;
    g.clear();
    const tint = this.level?.auroraTint ?? 0x52d6a6;
    g.lineStyle(42, tint, 0.13);
    g.beginPath();
    for (let x = -80; x <= 2200; x += 64) {
      const y = 104 + Math.sin(x * 0.004 + time * 0.00045) * 34 + Math.cos(x * 0.007) * 16;
      if (x === -80) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokePath();

    g.lineStyle(22, 0xe6bf6a, 0.08);
    g.beginPath();
    for (let x = -80; x <= 2200; x += 64) {
      const y = 148 + Math.cos(x * 0.005 + time * 0.00038) * 26;
      if (x === -80) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokePath();
  }

  private updatePlayerMovement(dt: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down;

    if (this.dropThroughTimer > 0) {
      this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);
    }

    if (onGround) {
      if (!this.wasOnGround) {
        audioEngine.playLand();
        this.spawnSparkleBurst(this.player.x, body.bottom, 0xf4f7fa, 6);
        this.tweens.killTweensOf(this.player);
        this.player.setScale(1.16, 0.85);
        this.tweens.add({
          targets: this.player,
          scaleX: 1,
          scaleY: 1,
          duration: 160,
          ease: 'Back.easeOut',
        });
      }
      this.coyoteTimer = 0.16;
      this.airJumpsRemaining = 1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    this.wasOnGround = onGround;

    // Keep subtle golden ring anchored beneath player's feet on the ground line
    this.playerGlow.setPosition(this.player.x, Math.min(this.groundY - 1, body.bottom + 2));
    const heightAboveGround = Math.max(0, this.groundY - body.bottom);
    this.playerGlow.setAlpha(Phaser.Math.Clamp(0.32 - heightAboveGround * 0.0009, 0.06, 0.32));
    this.playerGlow.setScale(Phaser.Math.Clamp(1 - heightAboveGround * 0.0018, 0.55, 1));

    const kbLeft = Boolean(
      this.cursors?.left.isDown ||
      this.keyA?.isDown ||
      this.nativeHeld.has('ArrowLeft') ||
      this.nativeHeld.has('KeyA')
    );
    const kbRight = Boolean(
      this.cursors?.right.isDown ||
      this.keyD?.isDown ||
      this.nativeHeld.has('ArrowRight') ||
      this.nativeHeld.has('KeyD')
    );
    const kbDownJust = Boolean(
      (this.cursors && Phaser.Input.Keyboard.JustDown(this.cursors.down)) ||
      (this.keyS && Phaser.Input.Keyboard.JustDown(this.keyS)) ||
      this.nativeJustPressed.has('ArrowDown') ||
      this.nativeJustPressed.has('KeyS')
    );
    const dropJust = Boolean(kbDownJust || gameBridge.input.dropPressed);
    gameBridge.input.dropPressed = false;
    const moveLeft = Boolean(kbLeft || gameBridge.input.left);
    const moveRight = Boolean(kbRight || gameBridge.input.right);

    // Smoothly drop down through elevated one-way platforms
    if (dropJust && onGround && body.bottom < this.groundY - 8) {
      this.dropThroughTimer = 0.22;
      body.setVelocityY(140);
    }

    const kbJumpJust = Boolean(
      (this.cursors && Phaser.Input.Keyboard.JustDown(this.cursors.up)) ||
      (this.keyW && Phaser.Input.Keyboard.JustDown(this.keyW)) ||
      (this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace)) ||
      this.nativeJustPressed.has('ArrowUp') ||
      this.nativeJustPressed.has('KeyW') ||
      this.nativeJustPressed.has('Space')
    );
    const kbJumpHeld = Boolean(
      this.cursors?.up.isDown ||
      this.keyW?.isDown ||
      this.keySpace?.isDown ||
      this.nativeHeld.has('ArrowUp') ||
      this.nativeHeld.has('KeyW') ||
      this.nativeHeld.has('Space')
    );

    if (kbJumpJust || gameBridge.input.jumpPressed) {
      this.jumpBufferTimer = 0.16;
      gameBridge.input.jumpPressed = false;
      audioEngine.unlock();
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Crisp horizontal movement with smooth acceleration & slightly gentler air drag
    const targetSpeed = 295;
    if (moveLeft && !moveRight) {
      const accel = onGround ? 0.36 : 0.24;
      body.setVelocityX(Phaser.Math.Linear(body.velocity.x, -targetSpeed, accel));
      this.player.setFlipX(true);
    } else if (moveRight && !moveLeft) {
      const accel = onGround ? 0.36 : 0.24;
      body.setVelocityX(Phaser.Math.Linear(body.velocity.x, targetSpeed, accel));
      this.player.setFlipX(false);
    } else {
      const drag = onGround ? 0.7 : 0.86;
      body.setVelocityX(body.velocity.x * drag);
      if (Math.abs(body.velocity.x) < 12) body.setVelocityX(0);
    }

    // Ground/coyote jump OR crisp mid-air double jump
    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        body.setVelocityY(-565);
        this.jumpBufferTimer = 0;
        this.coyoteTimer = 0;
        audioEngine.playJump(false);
        this.spawnSparkleBurst(this.player.x, body.bottom, 0xf4f7fa, 7);
        this.tweens.killTweensOf(this.player);
        this.player.setScale(0.86, 1.15);
        this.tweens.add({ targets: this.player, scaleX: 1, scaleY: 1, duration: 190, ease: 'Sine.easeOut' });
      } else if (this.airJumpsRemaining > 0) {
        body.setVelocityY(-515);
        this.jumpBufferTimer = 0;
        this.airJumpsRemaining -= 1;
        audioEngine.playJump(true);
        this.spawnSparkleBurst(this.player.x, body.bottom, 0xf6d483, 10);
        this.spawnJumpRing(this.player.x, body.bottom, 0xf6d483);
        this.tweens.killTweensOf(this.player);
        this.player.setScale(0.84, 1.18);
        this.tweens.add({ targets: this.player, scaleX: 1, scaleY: 1, duration: 190, ease: 'Sine.easeOut' });
      }
    }

    // Responsive variable jump height cut on tap-vs-hold
    if (!kbJumpHeld && !gameBridge.input.jumpHeld && body.velocity.y < -230) {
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
        this.stepTimer = 0.25;
        audioEngine.playStep();
      }
    } else {
      this.playerState = 'idle';
      this.player.play('player_idle', true);
    }
  }

  private getSleighX(): number {
    const sleighProp = this.level.props.find((p) => p.kind === 'sleigh_parked');
    return sleighProp?.x ?? this.level.worldWidth - 135;
  }

  private getNearbyPrompt(): HudSnapshot['nearbyPrompt'] {
    const sleighX = this.getSleighX();
    if (this.dsaSolved && Math.abs(this.player.x - sleighX) < 120) {
      return {
        id: 'sleigh',
        label: this.level.isFinale ? 'Launch Grand Sleigh' : 'Board Sleigh · Complete Level',
        kind: 'sleigh',
      };
    }

    let closest: NpcEntity | null = null;
    let closestDist = 115;
    for (const npc of this.npcEntities) {
      const dist = Math.abs(this.player.x - npc.sprite.x);
      const maxDist = npc.def.isStation ? 115 : 80;
      if (dist < maxDist && dist < closestDist) {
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
            : `Start ${this.level.dsa.stationName} (${this.giftsCollected}/${this.level.requiredGifts})`,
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

  private getGuideTarget(): HudSnapshot['guideTarget'] {
    const stationNpc = this.npcEntities.find((n) => n.def.isStation);
    const sleighX = this.getSleighX();
    const targetX = this.dsaSolved ? sleighX : (stationNpc?.sprite.x ?? sleighX);
    const cam = this.cameras.main;
    const viewLeft = cam.worldView.x + 24;
    const viewRight = cam.worldView.right - 24;
    if (targetX >= viewLeft && targetX <= viewRight) return null;
    return {
      label: this.dsaSolved ? 'Sleigh' : 'DSA Station',
      direction: targetX < viewLeft ? 'left' : 'right',
      ready: this.dsaSolved || this.giftsCollected >= this.level.requiredGifts,
    };
  }

  private handleNearbyInteraction(): void {
    const interactJust = Boolean(
      (this.keyE && Phaser.Input.Keyboard.JustDown(this.keyE)) ||
      (this.keyEnter && Phaser.Input.Keyboard.JustDown(this.keyEnter)) ||
      this.nativeJustPressed.has('KeyE') ||
      this.nativeJustPressed.has('Enter') ||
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
        this.spawnFloatingText(npc.sprite.x, npc.sprite.y - 68, '+50', '#68E3B0');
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
      guideTarget: this.getGuideTarget(),
    });
  }
}
