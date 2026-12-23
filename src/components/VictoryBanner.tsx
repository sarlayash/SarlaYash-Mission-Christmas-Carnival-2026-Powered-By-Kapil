import React from 'react';
import { Award, ArrowRight, Gift, HelpCircle, RotateCcw, Star } from 'lucide-react';
import { LevelConfig } from '../types/game';

interface VictoryBannerProps {
  level: LevelConfig;
  score: number;
  gifts: number;
  stars: number;
  isFinale: boolean;
  spinsAvailable: number;
  onNextLevel: () => void;
  onOpenAwards: () => void;
  onOpenTrivia: () => void;
  onOpenWheel: () => void;
  onReplay: () => void;
}

export const VictoryBanner: React.FC<VictoryBannerProps> = ({
  level,
  score,
  gifts,
  stars,
  isFinale,
  spinsAvailable,
  onNextLevel,
  onOpenAwards,
  onOpenTrivia,
  onOpenWheel,
  onReplay,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040E0C]/82 p-3 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#D4A853]/45 bg-[#0B2220] text-[#FAF6EE]">
        <div className="relative h-44 w-full shrink-0 overflow-hidden bg-[#0F2F2B] sm:h-52">
          <img
            src={`${import.meta.env.BASE_URL}src/assets/images/carnival_sleigh_banner_1798042483762.jpg`}
            alt="Santa flying sleigh over the snowy Christmas carnival village"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B2220] via-[#0B2220]/35 to-transparent" />
          <div className="absolute bottom-4 left-6 right-6">
            <p className="font-mono-num text-xs font-semibold text-[#E6BF6A]">
              {isFinale ? 'Grand Finale Complete · 15/15 Levels' : `Level ${String(level.id).padStart(2, '0')} Cleared`}
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-[#FAF6EE]">
              {isFinale ? 'The Sleigh Takes Flight!' : level.title}
            </h2>
          </div>
        </div>

        <div className="space-y-5 overflow-y-auto p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-1.5" aria-label={`Earned ${stars} out of 3 stars`}>
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`h-7 w-7 transition-transform ${
                    stars >= s ? 'fill-[#E6BF6A] text-[#E6BF6A] scale-105' : 'text-white/20'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-5 text-sm">
              <div>
                <span className="text-xs text-[#F4F7FA]/60">Score</span>
                <p className="font-mono-num text-lg font-semibold text-[#FAF6EE]">{score}</p>
              </div>
              <div>
                <span className="text-xs text-[#F4F7FA]/60">Gifts</span>
                <p className="font-mono-num text-lg font-semibold text-[#E6BF6A]">{gifts}</p>
              </div>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-[#F4F7FA]/80">
            {isFinale
              ? 'Congratulations! You mastered all 15 Data Structures & Algorithms stations across SarlaYash Mission Christmas Carnival 2026. Spin the Bonus Prize Wheel and download your verified PNG badges and official certificate!'
              : `${level.dsa.stationName} solved (${level.dsa.complexity}). Level ${Math.min(15, level.id + 1)} is now unlocked and saved to your Google account.`}
            {stars < 3 && (
              <span className="mt-1.5 block text-xs text-[#E6BF6A]">
                Tip: Collect {level.requiredGifts + 2} gifts in this level to earn all 3 stars!
              </span>
            )}
          </p>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-white/15 bg-[#091B18] px-3.5 py-2.5 text-xs font-medium text-[#FAF6EE] hover:bg-[#123330]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay
            </button>
            <button
              type="button"
              onClick={onOpenTrivia}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-white/20 bg-[#091B18] px-3.5 py-2.5 text-xs font-medium text-[#FAF6EE] hover:bg-[#123330]"
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#E6BF6A]" />
              Q&A & Fun Fact
            </button>
            {(spinsAvailable > 0 || isFinale) && (
              <button
                type="button"
                onClick={onOpenWheel}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-[#E6BF6A] bg-[#B91C1C] px-4 py-2.5 text-xs font-semibold text-[#FAF6EE] hover:bg-[#991B1B]"
              >
                <Gift className="h-3.5 w-3.5 text-[#F6D483]" />
                {spinsAvailable > 0 ? `Spin Bonus Wheel (${spinsAvailable})` : 'Bonus Wheel'}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAwards}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-[#D4A853]/50 bg-[#0F3D2E] px-3.5 py-2.5 text-xs font-medium text-[#FAF6EE] hover:bg-[#16513E]"
            >
              <Award className="h-3.5 w-3.5 text-[#E6BF6A]" />
              Badges & Cert
            </button>
            {!isFinale && (
              <button
                type="button"
                onClick={onNextLevel}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-[#D4A853] px-5 py-2.5 text-xs font-semibold text-[#091B18] hover:bg-[#E6BF6A]"
              >
                Next Level
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
