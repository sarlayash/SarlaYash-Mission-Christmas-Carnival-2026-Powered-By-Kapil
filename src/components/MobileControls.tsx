import React from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, Hand } from 'lucide-react';
import { gameBridge } from '../game/PhaserGameBridge';
import { audioEngine } from '../game/audio';

interface MobileControlsProps {
  visible: boolean;
  canInteract: boolean;
}

export const MobileControls: React.FC<MobileControlsProps> = ({ visible, canInteract }) => {
  if (!visible) return null;

  const stop = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-[max(1rem,var(--sab))] sm:px-6"
      aria-label="Touch game controls"
    >
      {/* Left / Right Movement Pad */}
      <div className="pointer-events-auto flex items-center gap-3">
        <button
          type="button"
          aria-label="Move left"
          onPointerDown={(e) => {
            stop(e);
            audioEngine.unlock();
            gameBridge.setLeft(true);
          }}
          onPointerUp={(e) => {
            stop(e);
            gameBridge.setLeft(false);
          }}
          onPointerLeave={() => gameBridge.setLeft(false)}
          onPointerCancel={() => gameBridge.setLeft(false)}
          className="touch-control-btn flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-[#091B18]/75 text-[#FAF6EE] backdrop-blur-sm active:scale-95 active:bg-[#17493D]"
        >
          <ArrowLeft className="h-6 w-6" />
        </button>

        <button
          type="button"
          aria-label="Move right"
          onPointerDown={(e) => {
            stop(e);
            audioEngine.unlock();
            gameBridge.setRight(true);
          }}
          onPointerUp={(e) => {
            stop(e);
            gameBridge.setRight(false);
          }}
          onPointerLeave={() => gameBridge.setRight(false)}
          onPointerCancel={() => gameBridge.setRight(false)}
          className="touch-control-btn flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-[#091B18]/75 text-[#FAF6EE] backdrop-blur-sm active:scale-95 active:bg-[#17493D]"
        >
          <ArrowRight className="h-6 w-6" />
        </button>
      </div>

      {/* Interact & Jump Actions */}
      <div className="pointer-events-auto flex items-center gap-3">
        <button
          type="button"
          aria-label="Interact"
          onPointerDown={(e) => {
            stop(e);
            audioEngine.unlock();
            gameBridge.triggerInteract();
          }}
          className={`touch-control-btn flex h-14 w-14 items-center justify-center rounded-full border backdrop-blur-sm active:scale-95 ${
            canInteract
              ? 'border-[#E6BF6A] bg-[#D4A853] text-[#091B18]'
              : 'border-white/20 bg-[#091B18]/65 text-[#FAF6EE]/70'
          }`}
        >
          <Hand className="h-6 w-6" />
        </button>

        <button
          type="button"
          aria-label="Jump (tap twice for double jump)"
          onPointerDown={(e) => {
            stop(e);
            audioEngine.unlock();
            gameBridge.setJump(true);
          }}
          onPointerUp={(e) => {
            stop(e);
            gameBridge.setJump(false);
          }}
          onPointerLeave={() => gameBridge.setJump(false)}
          onPointerCancel={() => gameBridge.setJump(false)}
          className="touch-control-btn flex h-16 w-16 flex-col items-center justify-center rounded-full border border-[#F6D483]/60 bg-[#B91C1C]/90 text-[#FAF6EE] backdrop-blur-sm active:scale-95 active:bg-[#991B1B]"
        >
          <ArrowUp className="h-6 w-6" />
          <span className="font-mono-num text-[9px] font-bold leading-none text-[#F6D483]">×2</span>
        </button>
      </div>
    </div>
  );
};
