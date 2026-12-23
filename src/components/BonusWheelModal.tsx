import React, { useEffect, useRef, useState } from 'react';
import { Gift, Sparkles, X } from 'lucide-react';
import { BONUS_WHEEL_PRIZES, WheelPrize } from '../data/levelTrivia';
import { audioEngine } from '../game/audio';

interface BonusWheelModalProps {
  spinsAvailable: number;
  pastPrizes: string[];
  totalBonusPoints: number;
  onSpinWon: (prize: WheelPrize) => void;
  onClose: () => void;
}

const SLICE_COUNT = BONUS_WHEEL_PRIZES.length;
const SLICE_ANGLE = 360 / SLICE_COUNT;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function slicePath(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export const BonusWheelModal: React.FC<BonusWheelModalProps> = ({
  spinsAvailable,
  pastPrizes,
  totalBonusPoints,
  onSpinWon,
  onClose,
}) => {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [wonPrize, setWonPrize] = useState<WheelPrize | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTickIndexRef = useRef<number>(-1);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleSpin = () => {
    if (spinning || spinsAvailable <= 0) return;
    audioEngine.unlock();
    setSpinning(true);
    setWonPrize(null);

    const winIndex = Math.floor(Math.random() * SLICE_COUNT);
    const sliceCenterAngle = winIndex * SLICE_ANGLE + SLICE_ANGLE / 2;
    // Rotate so the winning slice lands cleanly at the top pointer (0 deg)
    const fullSpins = 5 + Math.floor(Math.random() * 2);
    const currentMod = ((rotation % 360) + 360) % 360;
    const targetMod = (360 - sliceCenterAngle) % 360;
    const deltaAngle = fullSpins * 360 + ((targetMod - currentMod + 360) % 360);

    const startRot = rotation;
    const endRot = startRot + deltaAngle;
    const duration = 4200;
    const startTime = performance.now();

    const animate = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // Smooth cubic-quintic ease-out for satisfying wheel deceleration
      const ease = 1 - Math.pow(1 - t, 4);
      const nextRot = startRot + (endRot - startRot) * ease;
      setRotation(nextRot);

      const tickIndex = Math.floor((((nextRot % 360) + 360) % 360) / SLICE_ANGLE);
      if (tickIndex !== lastTickIndexRef.current) {
        lastTickIndexRef.current = tickIndex;
        audioEngine.playWheelTick();
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        rafRef.current = null;
        setSpinning(false);
        const prize = BONUS_WHEEL_PRIZES[winIndex];
        setWonPrize(prize);
        audioEngine.playSleighBells();
        audioEngine.playSuccess();
        onSpinWon(prize);
      }
    };

    rafRef.current = requestAnimationFrame(animate);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040E0C]/88 p-3 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[94vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-[#E6BF6A]/55 bg-[#0B2220] text-[#FAF6EE]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <p className="font-mono-num text-[11px] font-semibold text-[#E6BF6A]">
              BONUS REWARD · {spinsAvailable} SPIN{spinsAvailable === 1 ? '' : 'S'} LEFT
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#FAF6EE]">
              Holiday Prize Spinning Wheel
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bonus wheel"
            className="rounded-md p-1.5 text-[#F4F7FA]/70 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-5 overflow-y-auto p-5 sm:p-6">
          {/* Wheel + Pointer */}
          <div className="relative flex h-72 w-72 items-center justify-center sm:h-80 sm:w-80">
            {/* Golden Top Pointer */}
            <div
              aria-hidden="true"
              className="absolute -top-2 left-1/2 z-20 -translate-x-1/2 drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)]"
            >
              <svg width="34" height="34" viewBox="0 0 34 34">
                <polygon
                  points="17,32 3,4 31,4"
                  fill="#F6D483"
                  stroke="#091B18"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* Outer Rim + Twinkling Lights */}
            <div className="absolute inset-0 rounded-full border-4 border-[#D4A853] bg-[#071614] shadow-[0_0_40px_rgba(212,168,83,0.28)]" />

            <svg
              viewBox="0 0 300 300"
              className="relative z-10 h-[94%] w-[94%]"
              style={{ transform: `rotate(${rotation}deg)` }}
            >
              {BONUS_WHEEL_PRIZES.map((prize, i) => {
                const startA = i * SLICE_ANGLE;
                const endA = (i + 1) * SLICE_ANGLE;
                const midA = startA + SLICE_ANGLE / 2;
                const labelPos = polarToCartesian(150, 150, 96, midA);
                return (
                  <g key={prize.id}>
                    <path
                      d={slicePath(150, 150, 144, startA, endA)}
                      fill={prize.color}
                      stroke="#E6BF6A"
                      strokeWidth="1.5"
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      fill={prize.textColor}
                      fontSize="11"
                      fontWeight="700"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${midA}, ${labelPos.x}, ${labelPos.y})`}
                    >
                      {prize.shortLabel}
                    </text>
                  </g>
                );
              })}

              {/* Center Hub */}
              <circle cx="150" cy="150" r="28" fill="#091B18" stroke="#E6BF6A" strokeWidth="4" />
              <text
                x="150"
                y="151"
                fill="#F6D483"
                fontSize="11"
                fontWeight="700"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                2026
              </text>
            </svg>
          </div>

          {wonPrize && (
            <div className="w-full rounded-lg border border-[#E6BF6A] bg-[#144E3A] p-4 text-center animate-[fadeIn_0.3s_ease-out]">
              <p className="flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#F6D483]">
                <Sparkles className="h-4 w-4" />
                You Won {wonPrize.label}!
              </p>
              <p className="mt-1 text-sm text-[#FAF6EE]">{wonPrize.description}</p>
            </div>
          )}

          {!wonPrize && spinsAvailable === 0 && (
            <p className="text-center text-xs text-[#F4F7FA]/75">
              Clear 5, 10, and 15 levels to unlock up to 3 bonus prize spins!
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={spinning || spinsAvailable <= 0}
              onClick={handleSpin}
              className="inline-flex items-center gap-2 rounded-md bg-[#D4A853] px-7 py-3 text-sm font-semibold text-[#091B18] transition-all hover:bg-[#E6BF6A] active:scale-95 disabled:opacity-40"
            >
              <Gift className="h-4 w-4" />
              {spinning ? 'Spinning…' : spinsAvailable > 0 ? 'Spin the Wheel!' : 'No Spins Left'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-white/15 bg-[#091B18] px-4 py-3 text-sm font-medium text-[#FAF6EE] hover:bg-[#133A34]"
            >
              Done
            </button>
          </div>

          {(pastPrizes.length > 0 || totalBonusPoints > 0) && (
            <div className="w-full border-t border-white/10 pt-3 text-center text-xs text-[#F4F7FA]/70">
              <span className="font-mono-num text-[#E6BF6A]">
                Total Wheel Bonus: +{totalBonusPoints} pts
              </span>
              {pastPrizes.length > 0 && (
                <p className="mt-1 text-[11px] text-[#F4F7FA]/60">
                  Won: {pastPrizes.slice(0, 4).join(' · ')}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
