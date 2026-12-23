import React from 'react';
import { Lock, Star, X } from 'lucide-react';
import { LEVELS } from '../data/levels';
import { SaveState } from '../types/game';

interface LevelSelectModalProps {
  save: SaveState;
  currentLevelId: number;
  onSelect: (levelId: number) => void;
  onClose: () => void;
}

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  save,
  currentLevelId,
  onSelect,
  onClose,
}) => {
  const completedCount = Object.values(save.completedLevels).filter((l) => l.completed).length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040E0C]/80 p-4 backdrop-blur-sm">
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-white/15 bg-[#0B2220] text-[#FAF6EE]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#FAF6EE]">Village Levels</h2>
            <p className="mt-0.5 text-xs text-[#F4F7FA]/65">
              <span>{completedCount} of 15 cleared</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span className="font-mono-num">{save.totalScore.toLocaleString()} pts</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>Unlock sequentially through Sleigh Launch</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close level selector"
            className="rounded-md p-2 text-[#F4F7FA]/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 15 Levels Grid */}
        <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-6 sm:grid-cols-2 lg:grid-cols-3">
          {LEVELS.map((level) => {
            const progress = save.completedLevels[level.id];
            const isUnlocked = level.id <= save.unlockedLevel;
            const isCurrent = level.id === currentLevelId;

            return (
              <button
                key={level.id}
                type="button"
                disabled={!isUnlocked}
                onClick={() => onSelect(level.id)}
                className={`group flex flex-col justify-between rounded-lg border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6BF6A] ${
                  !isUnlocked
                    ? 'cursor-not-allowed border-white/5 bg-[#071614]/50 opacity-55'
                    : isCurrent
                      ? 'border-[#D4A853] bg-[#133A34]'
                      : 'border-white/10 bg-[#091B18] hover:border-[#D4A853]/60 hover:bg-[#10302B]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono-num text-xs font-semibold text-[#E6BF6A]">
                    Level {String(level.id).padStart(2, '0')}
                  </span>
                  {!isUnlocked ? (
                    <Lock className="h-4 w-4 text-[#F4F7FA]/45" />
                  ) : (
                    <div className="flex items-center gap-0.5" aria-label={`${progress?.stars ?? 0} stars`}>
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`h-3.5 w-3.5 ${
                            (progress?.stars ?? 0) >= s
                              ? 'fill-[#E6BF6A] text-[#E6BF6A]'
                              : 'text-white/20'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-2">
                  <h3 className="font-display text-base font-semibold text-[#FAF6EE]">{level.title}</h3>
                  <p className="mt-0.5 text-xs text-[#F4F7FA]/65">{level.dsa.topicLabel}</p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs text-[#F4F7FA]/60">
                  <span>{progress?.completed ? 'Completed' : isUnlocked ? 'Available' : 'Locked'}</span>
                  {progress?.bestScore ? (
                    <span className="font-mono-num text-[#E6BF6A]">{progress.bestScore} pts</span>
                  ) : (
                    <span>{level.district}</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
