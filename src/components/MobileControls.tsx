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

  const capture = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if synthetic pointer cannot be captured
    }
    e.currentTarget.blur();
  };

  const release = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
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
            capture(e);
            audioEngine.unlock();
            gameBridge.setLeft(true);
          }}
          onPointerUp={(e) => {
            release(e);
            gameBridge.setLeft(false);
          }}
          onPointerCancel={(e) => {
            release(e);
            gameBridge.setLeft(false);
          }}
          onLostPointerCapture={() => gameBridge.setLeft(false)}
          className="touch-control-btn cursor-pointer flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-[#091B18]/78 text-[#FAF6EE] backdrop-blur-sm active:scale-95 active:bg-[#17493D]"
        >
          <ArrowLeft className="h-6 w-6" />
        </button>

        <button
          type="button"
          aria-label="Move right"
          onPointerDown={(e) => {
            capture(e);
            audioEngine.unlock();
            gameBridge.setRight(true);
          }}
          onPointerUp={(e) => {
            release(e);
            gameBridge.setRight(false);
          }}
          onPointerCancel={(e) => {
            release(e);
            gameBridge.setRight(false);
          }}
          onLostPointerCapture={() => gameBridge.setRight(false)}
          className="touch-control-btn cursor-pointer flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-[#091B18]/78 text-[#FAF6EE] backdrop-blur-sm active:scale-95 active:bg-[#17493D]"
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
            capture(e);
            audioEngine.unlock();
            gameBridge.triggerInteract();
          }}
          onClick={(e) => {
            e.currentTarget.blur();
            audioEngine.unlock();
            gameBridge.triggerInteract();
          }}
          className={`touch-control-btn cursor-pointer flex h-14 w-14 items-center justify-center rounded-full border backdrop-blur-sm active:scale-95 ${
            canInteract
              ? 'border-[#E6BF6A] bg-[#D4A853] text-[#091B18]'
              : 'border-white/20 bg-[#091B18]/68 text-[#FAF6EE]/75'
          }`}
        >
          <Hand className="h-6 w-6" />
        </button>

        <button
          type="button"
          aria-label="Jump (tap twice for double jump)"
          onPointerDown={(e) => {
            capture(e);
            audioEngine.unlock();
            gameBridge.setJump(true);
          }}
          onPointerUp={(e) => {
            release(e);
            gameBridge.setJump(false);
          }}
          onPointerCancel={(e) => {
            release(e);
            gameBridge.setJump(false);
          }}
          onLostPointerCapture={() => gameBridge.setJump(false)}
          className="touch-control-btn cursor-pointer flex h-16 w-16 flex-col items-center justify-center rounded-full border border-[#F6D483]/60 bg-[#B91C1C]/90 text-[#FAF6EE] backdrop-blur-sm active:scale-95 active:bg-[#991B1B]"
        >
          <ArrowUp className="h-6 w-6" />
          <span className="font-mono-num text-[9px] font-bold leading-none text-[#F6D483]">×2</span>
        </button>
      </div>
    </div>
  );
};
