import { HudSnapshot } from '../types/game';

export interface TouchInputState {
  left: boolean;
  right: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  dropPressed: boolean;
  interactPressed: boolean;
}

type BridgeListener = {
  onHudUpdate?: (snapshot: HudSnapshot) => void;
  onOpenDsaStation?: (levelId: number) => void;
  onRequestSleighLaunch?: () => void;
};

/**
 * Lightweight bridge shared between React controls/HUD and the live Phaser 3 VillageScene.
 */
class GameBridge {
  public input: TouchInputState = {
    left: false,
    right: false,
    jumpPressed: false,
    jumpHeld: false,
    dropPressed: false,
    interactPressed: false,
  };

  public paused = false;
  public currentLevelId = 1;
  private listeners: BridgeListener = {};
  private launchLevelFn: ((levelId: number) => void) | null = null;
  private markDsaSolvedFn: (() => void) | null = null;
  private triggerSleighFlybyFn: (() => void) | null = null;

  public registerListeners(listeners: BridgeListener): void {
    this.listeners = listeners;
  }

  public registerSceneHooks(hooks: {
    loadLevel: (levelId: number) => void;
    markDsaSolved: () => void;
    triggerSleighFlyby: () => void;
  }): void {
    this.launchLevelFn = hooks.loadLevel;
    this.markDsaSolvedFn = hooks.markDsaSolved;
    this.triggerSleighFlybyFn = hooks.triggerSleighFlyby;
  }

  public unregisterSceneHooks(): void {
    this.launchLevelFn = null;
    this.markDsaSolvedFn = null;
    this.triggerSleighFlybyFn = null;
  }

  public loadLevel(levelId: number): void {
    this.currentLevelId = levelId;
    this.resetInput();
    this.launchLevelFn?.(levelId);
  }

  public markDsaSolved(): void {
    this.markDsaSolvedFn?.();
  }

  public triggerSleighFlyby(): void {
    this.triggerSleighFlybyFn?.();
  }

  public emitHud(snapshot: HudSnapshot): void {
    this.listeners.onHudUpdate?.(snapshot);
  }

  public emitOpenDsa(levelId: number): void {
    this.listeners.onOpenDsaStation?.(levelId);
  }

  public emitSleighLaunch(): void {
    this.listeners.onRequestSleighLaunch?.();
  }

  public triggerInteract(): void {
    this.input.interactPressed = true;
  }

  public triggerDrop(): void {
    this.input.dropPressed = true;
  }

  public setLeft(down: boolean): void {
    this.input.left = down;
  }

  public setRight(down: boolean): void {
    this.input.right = down;
  }

  public setJump(down: boolean): void {
    if (down && !this.input.jumpHeld) {
      this.input.jumpPressed = true;
    }
    this.input.jumpHeld = down;
  }

  public resetInput(): void {
    this.input.left = false;
    this.input.right = false;
    this.input.jumpPressed = false;
    this.input.jumpHeld = false;
    this.input.dropPressed = false;
    this.input.interactPressed = false;
  }
}

export const gameBridge = new GameBridge();
