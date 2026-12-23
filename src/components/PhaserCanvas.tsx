import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { VillageScene } from '../game/VillageScene';
import { gameBridge } from '../game/PhaserGameBridge';

interface PhaserCanvasProps {
  levelId: number;
}

export const PhaserCanvas: React.FC<PhaserCanvasProps> = ({ levelId }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    gameBridge.currentLevelId = levelId;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: containerRef.current,
      backgroundColor: '#071614',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
        width: window.innerWidth,
        height: window.innerHeight,
      },
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: false,
        },
      },
      scene: [VillageScene],
      render: {
        antialias: true,
        pixelArt: false,
      },
    };

    const game = new Phaser.Game(config);
    gameRef.current = game;

    return () => {
      gameBridge.unregisterSceneHooks();
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (gameRef.current && gameBridge.currentLevelId !== levelId) {
      gameBridge.loadLevel(levelId);
    }
  }, [levelId]);

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className="fixed inset-0 z-0 h-full w-full overflow-hidden bg-[#071614] outline-none"
      aria-label="SarlaYash Christmas Village Carnival Game Canvas"
    />
  );
};
