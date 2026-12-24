import React, { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Download, Printer, ShieldCheck, X } from 'lucide-react';
import {
  BADGE_DEFINITIONS,
  generateBadgeVerificationCode,
  generateCertificateCode,
  normalizePlayerName,
  verifyCertificateCodeFormat,
} from '../data/badges';
import { SaveState } from '../types/game';
import { renderBadgePng, renderCertificatePng, triggerPngDownload } from '../utils/certificateCanvas';

interface AwardsModalProps {
  save: SaveState;
  onUpdateName: (name: string) => void;
  onClose: () => void;
}

export const AwardsModal: React.FC<AwardsModalProps> = ({ save, onUpdateName, onClose }) => {
  const [activeTab, setActiveTab] = useState<'certificate' | 'badges' | 'verify'>('certificate');
  const [draftName, setDraftName] = useState(save.playerName);
  const [debouncedName, setDebouncedName] = useState(save.playerName);
  const [verifyInput, setVerifyInput] = useState(save.certificateCode ?? '');

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedName(draftName), 120);
    return () => window.clearTimeout(t);
  }, [draftName]);

  const completedCount = Object.values(save.completedLevels).filter((l) => l.completed).length;
  const totalStars = Object.values(save.completedLevels).reduce((s, l) => s + l.stars, 0);

  const previewSave = useMemo(
    () => ({
      ...save,
      playerName: normalizePlayerName(debouncedName),
    }),
    [save, debouncedName]
  );

  const certPreviewUrl = useMemo(() => renderCertificatePng(previewSave), [previewSave]);
  const certCode = generateCertificateCode(previewSave.playerName, completedCount, save.totalScore);
  const verifyResult = verifyInput.trim() ? verifyCertificateCodeFormat(verifyInput, previewSave) : null;

  const handleSaveName = () => {
    setDebouncedName(draftName);
    onUpdateName(normalizePlayerName(draftName));
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040E0C]/85 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#D4A853]/35 bg-[#0B2220] text-[#FAF6EE]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#FAF6EE]">Badges & Certificate</h2>
            <p className="mt-0.5 text-xs text-[#F4F7FA]/65">
              <span>{completedCount}/15 levels cleared</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>{save.earnedBadgeIds.length}/5 badges unlocked</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span className="font-mono-num">{totalStars}/45 stars</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close awards"
            className="rounded-md p-2 text-[#F4F7FA]/75 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Segmented Control Tabs */}
        <div className="flex items-center gap-1 border-b border-white/10 bg-[#081A18] px-6 py-2.5">
          {(
            [
              ['certificate', 'Verified Certificate'],
              ['badges', 'PNG Badges'],
              ['verify', 'Verify Code'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                activeTab === id
                  ? 'bg-[#17493D] text-[#FAF6EE]'
                  : 'text-[#F4F7FA]/70 hover:bg-white/5 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'certificate' && (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <label className="flex-1 text-xs font-medium text-[#F4F7FA]/75">
                  Recipient name on certificate & badges
                  <input
                    type="text"
                    value={draftName}
                    maxLength={32}
                    onChange={(e) => setDraftName(e.target.value)}
                    onBlur={handleSaveName}
                    placeholder="Enter your full name"
                    className="mt-1.5 w-full rounded-md border border-white/15 bg-[#071614] px-3.5 py-2 text-sm text-[#FAF6EE] focus:border-[#E6BF6A] focus:outline-none"
                  />
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const cleanName = normalizePlayerName(draftName);
                      handleSaveName();
                      const freshUrl = renderCertificatePng({ ...save, playerName: cleanName });
                      triggerPngDownload(
                        freshUrl,
                        `SarlaYash-Certificate-2026-${cleanName.replace(/\s+/g, '_')}.png`
                      );
                    }}
                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-md bg-[#D4A853] px-4 py-2.5 text-sm font-semibold text-[#091B18] transition-colors hover:bg-[#E6BF6A]"
                  >
                    <Download className="h-4 w-4" />
                    Download PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleSaveName();
                      window.setTimeout(() => window.print(), 80);
                    }}
                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-md border border-[#E6BF6A]/55 bg-[#7F1D1D] px-4 py-2.5 text-sm font-semibold text-[#FAF6EE] transition-colors hover:bg-[#991B1B]"
                  >
                    <Printer className="h-4 w-4 text-[#F6D483]" />
                    Print
                  </button>
                </div>
              </div>

              <div className="printable-certificate overflow-hidden rounded-lg border border-[#E6BF6A]/45 bg-[#FAF6EE] shadow-xl">
                <img
                  src={certPreviewUrl}
                  alt="Verified SarlaYash Mission Christmas Carnival 2026 Certificate with Red Ribbons and Printed QR Code"
                  className="h-auto w-full object-contain"
                />
              </div>

              <p className="font-mono-num text-xs text-[#F4F7FA]/75">
                Verification ID: <span className="text-[#E6BF6A]">{certCode}</span> · Christmas Gift Edition with Red Silk Ribbons & Printed Scannable QR · 1600×1130 PNG
              </p>
            </div>
          )}

          {activeTab === 'badges' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {BADGE_DEFINITIONS.map((badge) => {
                const earned = completedCount >= badge.requiredLevels;
                const badgeUrl = renderBadgePng(badge, previewSave.playerName);
                const code = generateBadgeVerificationCode(badge.id, previewSave.playerName);
                return (
                  <div
                    key={badge.id}
                    className={`flex flex-col justify-between rounded-lg border p-4 ${
                      earned ? 'border-[#D4A853]/50 bg-[#091B18]' : 'border-white/10 bg-[#071614]/60 opacity-65'
                    }`}
                  >
                    <div>
                      <img
                        src={badgeUrl}
                        alt={`${badge.title} PNG gift badge with printed QR`}
                        className={`mx-auto h-48 w-48 rounded-lg border border-[#E6BF6A]/35 object-contain ${
                          earned ? '' : 'grayscale'
                        }`}
                      />
                      <h3 className="mt-3 font-display text-base font-semibold text-[#FAF6EE]">{badge.title}</h3>
                      <p className="mt-0.5 text-xs text-[#F4F7FA]/65">{badge.subtitle}</p>
                      <p className="mt-1.5 font-mono-num text-[11px] text-[#E6BF6A]/90">
                        {earned ? `QR ID: ${code}` : `Requires ${badge.requiredLevels} level(s)`}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!earned}
                      onClick={() =>
                        triggerPngDownload(badgeUrl, `SarlaYash-Badge-${badge.id}-2026.png`)
                      }
                      className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md py-2 text-xs font-medium transition-colors ${
                        earned
                          ? 'bg-[#17493D] text-[#FAF6EE] hover:bg-[#1E5D4E]'
                          : 'cursor-not-allowed bg-white/5 text-white/35'
                      }`}
                    >
                      {earned ? <Download className="h-3.5 w-3.5" /> : <Award className="h-3.5 w-3.5" />}
                      {earned ? 'Download PNG Badge' : 'Locked'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'verify' && (
            <div className="max-w-xl space-y-4">
              <p className="text-sm leading-relaxed text-[#F4F7FA]/80">
                Paste any SarlaYash Mission Christmas Carnival 2026 certificate code below to verify its
                authenticity signature offline.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={verifyInput}
                  onChange={(e) => setVerifyInput(e.target.value)}
                  placeholder="SY26-15-XXXX-XXXX-XXXX"
                  className="flex-1 rounded-md border border-white/15 bg-[#071614] px-3.5 py-2.5 font-mono-num text-sm text-[#FAF6EE] focus:border-[#E6BF6A] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setVerifyInput(certCode)}
                  className="whitespace-nowrap shrink-0 rounded-md border border-[#D4A853]/50 bg-[#0F3D2E] px-4 py-2.5 text-xs font-medium text-[#FAF6EE] hover:bg-[#16513E]"
                >
                  Use my code
                </button>
              </div>
              {verifyResult && (
                <div
                  className={`flex items-start gap-2.5 rounded-lg border p-4 text-sm ${
                    verifyResult.valid
                      ? 'border-[#3B9E78] bg-[#134436]/80 text-[#FAF6EE]'
                      : 'border-[#DC2626]/70 bg-[#5A1818]/60 text-[#FAF6EE]'
                  }`}
                >
                  {verifyResult.valid ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#E6BF6A]" />
                  ) : (
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-red-300" />
                  )}
                  <div>
                    <p className="font-medium">
                      {verifyResult.matchesCurrentRecord
                        ? 'Authentic Certificate Match'
                        : verifyResult.valid
                          ? 'Valid Signature Structure'
                          : 'Invalid Code Format'}
                    </p>
                    <p className="mt-1 text-xs text-[#F4F7FA]/80">{verifyResult.message}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
