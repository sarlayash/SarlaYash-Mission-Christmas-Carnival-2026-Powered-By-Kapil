import React from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Hand } from 'lucide-react';
import { gameBridge } from '../game/PhaserGameBridge';
import { audioEngine } from '../game/audio';

interface MobileControlsProps {
  visible: boolean;
  canInteract: boolean;
}

/**
 * On-screen Play Controls for BOTH desktop mouse users and mobile/tablet touch players.
 * Covers every action (Move Left, Move Right, Drop Down, Interact/Talk/Open, Double Jump)
 * so no laptop or mobile keyboard is ever required.
 */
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
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-3 pb-[max(0.85rem,var(--sab))] sm:px-6 sm:pb-5"
      aria-label="On-screen play controls"
    >
      {/* Left / Right / Drop Movement Pad */}
      <div className="pointer-events-auto flex items-center gap-2 sm:gap-2.5">
        <button
          type="button"
          aria-label="Move left"
          title="Move Left"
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
          className="touch-control-btn cursor-pointer flex h-13 w-13 sm:h-14 sm:w-14 flex-col items-center justify-center rounded-full border border-white/25 bg-[#091B18]/82 text-[#FAF6EE] shadow-lg backdrop-blur-sm transition-transform hover:border-[#E6BF6A] hover:bg-[#133A34] active:scale-95 active:bg-[#17493D]"
        >
          <ArrowLeft className="h-5 w-5 sm:h-6 sm:w-6" />
          <span className="hidden text-[8px] font-semibold uppercase tracking-wide text-[#F4F7FA]/75 sm:block">
            Left
          </span>
        </button>

        <button
          type="button"
          aria-label="Move right"
          title="Move Right"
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
          className="touch-control-btn cursor-pointer flex h-13 w-13 sm:h-14 sm:w-14 flex-col items-center justify-center rounded-full border border-white/25 bg-[#091B18]/82 text-[#FAF6EE] shadow-lg backdrop-blur-sm transition-transform hover:border-[#E6BF6A] hover:bg-[#133A34] active:scale-95 active:bg-[#17493D]"
        >
          <ArrowRight className="h-5 w-5 sm:h-6 sm:w-6" />
          <span className="hidden text-[8px] font-semibold uppercase tracking-wide text-[#F4F7FA]/75 sm:block">
            Right
          </span>
        </button>

        <button
          type="button"
          aria-label="Drop through platform"
          title="Drop Down"
          onPointerDown={(e) => {
            capture(e);
            audioEngine.unlock();
            gameBridge.triggerDrop();
          }}
          className="touch-control-btn cursor-pointer flex h-11 w-11 sm:h-12 sm:w-12 flex-col items-center justify-center rounded-full border border-white/20 bg-[#091B18]/78 text-[#FAF6EE]/85 shadow-md backdrop-blur-sm transition-transform hover:border-[#E6BF6A] hover:bg-[#133A34] active:scale-95"
        >
          <ArrowDown className="h-4 w-4 sm:h-5 sm:w-5" />
          <span className="hidden text-[7px] font-semibold uppercase tracking-wide text-[#F4F7FA]/70 sm:block">
            Drop
          </span>
        </button>
      </div>

      {/* Interact & Double-Jump Action Pad */}
      <div className="pointer-events-auto flex items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          aria-label="Talk or open station"
          title="Talk / Open Station"
          onPointerDown={(e) => {
            capture(e);
            audioEngine.unlock();
            gameBridge.triggerInteract();
          }}
          className={`touch-control-btn cursor-pointer flex h-13 w-13 sm:h-14 sm:w-14 flex-col items-center justify-center rounded-full border shadow-lg backdrop-blur-sm transition-transform active:scale-95 ${
            canInteract
              ? 'border-[#E6BF6A] bg-[#D4A853] text-[#091B18] hover:bg-[#E6BF6A]'
              : 'border-white/20 bg-[#091B18]/78 text-[#FAF6EE]/80 hover:border-[#E6BF6A] hover:bg-[#133A34]'
          }`}
        >
          <Hand className="h-5 w-5" />
          <span className="text-[8px] font-bold uppercase tracking-wide leading-none mt-0.5">
            {canInteract ? 'Act' : 'Talk'}
          </span>
        </button>

        <button
          type="button"
          aria-label="Jump (tap twice for double jump)"
          title="Jump (tap twice for Double Jump)"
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
          className="touch-control-btn cursor-pointer flex h-15 w-15 sm:h-16 sm:w-16 flex-col items-center justify-center rounded-full border border-[#F6D483]/70 bg-[#B91C1C]/92 text-[#FAF6EE] shadow-lg backdrop-blur-sm transition-transform hover:bg-[#DC2626] active:scale-95 active:bg-[#991B1B]"
        >
          <ArrowUp className="h-6 w-6" />
          <span className="font-mono-num text-[9px] font-bold leading-none text-[#F6D483]">
            JUMP ×2
          </span>
        </button>
      </div>
    </div>
  );
};
