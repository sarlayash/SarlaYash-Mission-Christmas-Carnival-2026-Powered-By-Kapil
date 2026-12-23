import React, { useState } from 'react';
import { ArrowRight, Check, HelpCircle, Sparkles, X } from 'lucide-react';
import { getTriviaByLevelId } from '../data/levelTrivia';
import { audioEngine } from '../game/audio';

interface LevelQuizModalProps {
  levelId: number;
  levelTitle: string;
  alreadyAnswered: boolean;
  onAnswered: (levelId: number) => void;
  onContinue: () => void;
  continueLabel?: string;
}

export const LevelQuizModal: React.FC<LevelQuizModalProps> = ({
  levelId,
  levelTitle,
  alreadyAnswered,
  onAnswered,
  onContinue,
  continueLabel = 'Continue',
}) => {
  const trivia = getTriviaByLevelId(levelId);
  const [selected, setSelected] = useState<number | null>(alreadyAnswered ? trivia.correctIndex : null);
  const [correct, setCorrect] = useState<boolean>(alreadyAnswered);
  const [wrongTry, setWrongTry] = useState<string | null>(null);

  const handleSelect = (idx: number) => {
    if (correct) return;
    audioEngine.unlock();
    setSelected(idx);
    if (idx === trivia.correctIndex) {
      setCorrect(true);
      setWrongTry(null);
      audioEngine.playSuccess();
      onAnswered(levelId);
    } else {
      setWrongTry('Not quite! Give another festive option a try.');
      audioEngine.playError();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040E0C]/85 p-3 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-[#D4A853]/45 bg-[#0B2220] text-[#FAF6EE]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <p className="font-mono-num text-[11px] font-semibold text-[#E6BF6A]">
              LEVEL {String(levelId).padStart(2, '0')} Q&A · {levelTitle}
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#FAF6EE]">
              Holiday Quiz & Fun Fact
            </h2>
          </div>
          <button
            type="button"
            onClick={onContinue}
            aria-label="Close quiz"
            className="rounded-md p-1.5 text-[#F4F7FA]/70 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 overflow-y-auto p-5 sm:p-6">
          <div className="rounded-lg border border-white/10 bg-[#071614]/70 p-4">
            <div className="flex items-start gap-2.5">
              <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E6BF6A]" />
              <p className="text-sm font-medium leading-relaxed text-[#FAF6EE]">{trivia.question}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {trivia.options.map((opt, idx) => {
              const isPicked = selected === idx;
              const isRight = correct && idx === trivia.correctIndex;
              const isWrong = isPicked && !correct;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={correct}
                  onClick={() => handleSelect(idx)}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-4 py-3 text-left text-sm font-medium transition-all ${
                    isRight
                      ? 'border-[#3B9E78] bg-[#144E3A] text-[#FAF6EE] scale-[1.01]'
                      : isWrong
                        ? 'border-[#DC2626] bg-[#5A1818]/70 text-[#FAF6EE]'
                        : 'border-white/15 bg-[#091B18] text-[#FAF6EE] hover:border-[#E6BF6A] hover:bg-[#133A34]'
                  }`}
                >
                  <span>{opt}</span>
                  {isRight && <Check className="h-4 w-4 shrink-0 text-[#E6BF6A]" />}
                </button>
              );
            })}
          </div>

          {wrongTry && (
            <p className="rounded-md border border-[#DC2626]/60 bg-[#5A1818]/50 px-3.5 py-2 text-xs text-[#FAF6EE]">
              {wrongTry}
            </p>
          )}

          {correct && (
            <div className="space-y-3 rounded-lg border border-[#E6BF6A]/45 bg-[#123330] p-4 animate-[fadeIn_0.3s_ease-out]">
              <p className="text-xs font-medium text-[#FAF6EE]/90">
                <strong className="text-[#E6BF6A]">Correct!</strong> {trivia.explanation}{' '}
                {!alreadyAnswered && (
                  <span className="font-mono-num text-[#68E3B0]">(+150 bonus pts!)</span>
                )}
              </p>
              <div className="border-t border-white/10 pt-3">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#E6BF6A]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Christmas Fun Fact #{levelId}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#FAF6EE]/90">{trivia.funFact}</p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onContinue}
              className="inline-flex items-center gap-2 rounded-md bg-[#D4A853] px-5 py-2.5 text-sm font-semibold text-[#091B18] transition-colors hover:bg-[#E6BF6A]"
            >
              <span>{correct ? continueLabel : 'Skip for now'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
