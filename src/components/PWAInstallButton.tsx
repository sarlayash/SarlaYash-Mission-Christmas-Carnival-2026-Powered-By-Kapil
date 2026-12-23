import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md border border-[#D4A853]/50 bg-[#0F3D2E] font-medium text-[#FAF6EE] transition-colors hover:bg-[#16513E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6BF6A] ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
        }`}
      >
        <Download className="h-4 w-4 text-[#E6BF6A]" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md border border-white/20 bg-[#0B2220]/90 font-medium text-[#FAF6EE] transition-colors hover:bg-[#123330] ${
            compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
          }`}
        >
          <Download className="h-4 w-4 text-[#E6BF6A]" />
          Install on iOS
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#0B2220] p-6 text-[#FAF6EE]">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-lg font-semibold">Install on iPhone / iPad</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close guide"
                  className="rounded-md p-1 text-[#F4F7FA]/70 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#F4F7FA]/80">
                1. Tap the <strong>Share</strong> button in Safari.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
                <br />
                3. Launch SarlaYash26 offline anytime.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-md bg-[#17493D] py-2.5 text-sm font-medium text-[#FAF6EE] hover:bg-[#1E5D4E]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-md border border-[#E6BF6A]/40 bg-[#0B2220]/95 px-3 py-2 text-xs font-medium text-[#FAF6EE]">
      <WifiOff className="h-3.5 w-3.5 text-[#E6BF6A]" />
      <span>Offline mode · Progress saved locally</span>
    </div>
  );
};
