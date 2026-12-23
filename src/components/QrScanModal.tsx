import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import {
  Camera,
  CameraOff,
  Check,
  Copy,
  Download,
  ExternalLink,
  ImagePlus,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';
import { generateCertificateCode, verifyCertificateCodeFormat } from '../data/badges';
import { SaveState } from '../types/game';
import { triggerPngDownload } from '../utils/certificateCanvas';

interface QrScanModalProps {
  save: SaveState;
  activeLevelId: number;
  initialTab?: 'scan' | 'share';
  onOpenLevel: (levelId: number) => void;
  onClose: () => void;
}

type ShareTarget = 'app' | 'level' | 'certificate';

function getSafeBaseUrl(): string {
  if (typeof window === 'undefined') return 'https://sarlayash.github.io/';
  return `${window.location.origin}${window.location.pathname}`;
}

/**
 * Compact scannable QR card rendered directly on the Home Screen for instant mobile launch.
 */
export const HomeQrCard: React.FC<{ onOpenModal: () => void }> = ({ onOpenModal }) => {
  const [qrUrl, setQrUrl] = useState<string>('');
  const appUrl = useMemo(() => getSafeBaseUrl(), []);

  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(appUrl, {
      width: 220,
      margin: 1,
      color: { dark: '#0B2220', light: '#FAF6EE' },
    })
      .then((url) => {
        if (alive) setQrUrl(url);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [appUrl]);

  return (
    <button
      type="button"
      onClick={onOpenModal}
      aria-label="Open QR scanner and mobile launch code"
      className="group hidden items-center gap-3 rounded-xl border border-[#D4A853]/40 bg-[#091B18]/85 p-3 text-left backdrop-blur-sm transition-colors hover:border-[#E6BF6A] hover:bg-[#10302B] md:flex"
    >
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#FAF6EE] p-1">
        {qrUrl ? (
          <img
            src={qrUrl}
            alt="Scan to open SarlaYash Christmas Carnival 2026 on phone"
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[#0B2220]">
            <QrCode className="h-8 w-8" />
          </div>
        )}
      </div>
      <div className="pr-1">
        <p className="font-mono-num text-[10px] font-semibold text-[#E6BF6A]">SCAN QR</p>
        <p className="mt-0.5 font-display text-sm font-semibold text-[#FAF6EE]">Play on Phone</p>
        <p className="mt-0.5 max-w-[130px] text-[11px] leading-snug text-[#F4F7FA]/70">
          Scan or click to verify badges & links
        </p>
      </div>
    </button>
  );
};

export const QrScanModal: React.FC<QrScanModalProps> = ({
  save,
  activeLevelId,
  initialTab = 'scan',
  onOpenLevel,
  onClose,
}) => {
  const [tab, setTab] = useState<'scan' | 'share'>(initialTab);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string>('');
  const [scannedText, setScannedText] = useState<string>('');
  const [scanError, setScanError] = useState<string>('');
  const [shareTarget, setShareTarget] = useState<ShareTarget>('app');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);

  const completedCount = useMemo(
    () => Object.values(save.completedLevels).filter((l) => l.completed).length,
    [save.completedLevels]
  );

  const certCode = useMemo(
    () => generateCertificateCode(save.playerName, completedCount, save.totalScore),
    [save.playerName, completedCount, save.totalScore]
  );

  const sharePayload = useMemo(() => {
    const base = getSafeBaseUrl();
    if (shareTarget === 'level') return `${base}?level=${activeLevelId}`;
    if (shareTarget === 'certificate') return certCode;
    return base;
  }, [shareTarget, activeLevelId, certCode]);

  // Generate QR PNG for Share tab
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(sharePayload, {
      width: 420,
      margin: 2,
      color: { dark: '#0B2220', light: '#FAF6EE' },
    })
      .then((url) => {
        if (alive) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [sharePayload]);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (tab !== 'scan') stopCamera();
  }, [tab, stopCamera]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const startCamera = async () => {
    setCameraError('');
    setScanError('');
    setScannedText('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera access is not available in this browser. Upload a QR image instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
      });
      streamRef.current = stream;
      setCameraActive(true);
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }
      const tick = () => {
        const vid = videoRef.current;
        const cvs = canvasRef.current;
        if (!vid || !cvs || !streamRef.current) return;
        if (vid.readyState === vid.HAVE_ENOUGH_DATA) {
          cvs.width = vid.videoWidth;
          cvs.height = vid.videoHeight;
          const ctx = cvs.getContext('2d');
          if (ctx) {
            ctx.drawImage(vid, 0, 0, cvs.width, cvs.height);
            const imgData = ctx.getImageData(0, 0, cvs.width, cvs.height);
            const code = jsQR(imgData.data, imgData.width, imgData.height);
            if (code?.data) {
              setScannedText(code.data);
              stopCamera();
              return;
            }
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      stopCamera();
      setCameraError('Camera permission denied or unavailable. Upload a QR image file below.');
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setScanError('');
    setScannedText('');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const cvs = document.createElement('canvas');
        cvs.width = img.width;
        cvs.height = img.height;
        const ctx = cvs.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, cvs.width, cvs.height);
        const decoded = jsQR(data.data, data.width, data.height);
        if (decoded?.data) {
          setScannedText(decoded.data);
        } else {
          setScanError('No readable QR code found in that image. Try a clearer crop or higher contrast.');
        }
      };
      img.onerror = () => {
        setScanError('Could not load that image file. Please select a PNG or JPG image.');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for non-HTTPS or sandboxed iframes
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      } catch {
        // Ignore if blocked
      }
    }
  };

  // Interpret scanned payload safely
  const parsedResult = useMemo(() => {
    const raw = scannedText.trim();
    if (!raw) return null;

    if (/^SY26-/i.test(raw)) {
      const check = verifyCertificateCodeFormat(raw, save);
      return {
        kind: 'certificate' as const,
        title: check.matchesCurrentRecord
          ? 'Verified Certificate Match'
          : check.valid
            ? 'Valid Certificate Signature'
            : 'Invalid Certificate Code',
        detail: check.message,
      };
    }

    if (/^SYB-[0-9A-F]{4}-[0-9A-F]{4}$/i.test(raw)) {
      return {
        kind: 'badge' as const,
        title: 'SarlaYash 2026 Badge Code Detected',
        detail: `Verified badge ID format: ${raw.toUpperCase()}`,
      };
    }

    try {
      const url = new URL(raw);
      if (url.protocol === 'http:' || url.protocol === 'https:') {
        const lvlParam = url.searchParams.get('level');
        const levelNum = lvlParam ? parseInt(lvlParam, 10) : NaN;
        if (!Number.isNaN(levelNum) && levelNum >= 1 && levelNum <= 15) {
          return {
            kind: 'level' as const,
            levelId: levelNum,
            url: url.toString(),
            title: `Level ${levelNum} Deep Link`,
            detail: 'Tap below to launch directly into this village level.',
          };
        }
        return {
          kind: 'url' as const,
          url: url.toString(),
          title: 'Web Link Detected',
          detail: url.toString(),
        };
      }
    } catch {
      // Plain text payload
    }

    return {
      kind: 'text' as const,
      title: 'QR Text Detected',
      detail: raw,
    };
  }, [scannedText, save]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040E0C]/85 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#D4A853]/40 bg-[#0B2220] text-[#FAF6EE]">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#FAF6EE]">QR Scan & Share</h2>
            <p className="mt-0.5 text-xs text-[#F4F7FA]/65">
              Scan camera/image QR codes or share this carnival to any phone
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close QR scanner"
            className="rounded-md p-2 text-[#F4F7FA]/75 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Segmented Control Tabs */}
        <div className="flex items-center gap-1 border-b border-white/10 bg-[#081A18] px-6 py-2.5">
          <button
            type="button"
            onClick={() => setTab('scan')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
              tab === 'scan' ? 'bg-[#17493D] text-[#FAF6EE]' : 'text-[#F4F7FA]/70 hover:text-white'
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            Scan QR
          </button>
          <button
            type="button"
            onClick={() => setTab('share')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
              tab === 'share' ? 'bg-[#17493D] text-[#FAF6EE]' : 'text-[#F4F7FA]/70 hover:text-white'
            }`}
          >
            <QrCode className="h-3.5 w-3.5" />
            Share QR Code
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'scan' ? (
            <div className="space-y-4">
              {/* Camera Viewport */}
              <div className="relative overflow-hidden rounded-lg border border-white/15 bg-[#071614]">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`aspect-video w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
                />
                <canvas ref={canvasRef} className="hidden" />
                {!cameraActive && (
                  <div className="flex aspect-video flex-col items-center justify-center gap-3 p-6 text-center">
                    <QrCode className="h-12 w-12 text-[#E6BF6A]/80" />
                    <p className="max-w-xs text-sm text-[#F4F7FA]/80">
                      Start your camera to scan a badge, certificate, or level QR code — or upload an image file.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {cameraActive ? (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md bg-[#B91C1C] px-4 py-2.5 text-xs font-semibold text-[#FAF6EE] hover:bg-[#991B1B]"
                  >
                    <CameraOff className="h-4 w-4" />
                    Stop Camera
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md bg-[#D4A853] px-4 py-2.5 text-xs font-semibold text-[#091B18] hover:bg-[#E6BF6A]"
                  >
                    <Camera className="h-4 w-4" />
                    Start Camera Scan
                  </button>
                )}

                <label className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-md border border-white/20 bg-[#091B18] px-4 py-2.5 text-xs font-medium text-[#FAF6EE] hover:bg-[#133A34]">
                  <ImagePlus className="h-4 w-4 text-[#E6BF6A]" />
                  Upload QR Image
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>

              {(cameraError || scanError) && (
                <div className="rounded-md border border-[#DC2626]/60 bg-[#5A1818]/60 px-4 py-2.5 text-xs text-[#FAF6EE]">
                  {cameraError || scanError}
                </div>
              )}

              {parsedResult && (
                <div className="rounded-lg border border-[#3B9E78] bg-[#134436]/75 p-4">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#E6BF6A]" />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-base font-semibold text-[#FAF6EE]">
                        {parsedResult.title}
                      </h3>
                      <p className="mt-1 break-all text-xs text-[#F4F7FA]/85">{parsedResult.detail}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {parsedResult.kind === 'level' && (
                          <button
                            type="button"
                            onClick={() => {
                              stopCamera();
                              onOpenLevel(parsedResult.levelId);
                            }}
                            className="rounded-md bg-[#D4A853] px-3.5 py-1.5 text-xs font-semibold text-[#091B18] hover:bg-[#E6BF6A]"
                          >
                            Launch Level {parsedResult.levelId}
                          </button>
                        )}
                        {parsedResult.kind === 'url' && (
                          <a
                            href={parsedResult.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#D4A853] px-3.5 py-1.5 text-xs font-semibold text-[#091B18] hover:bg-[#E6BF6A]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Open Link
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => copyText(scannedText)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-[#091B18] px-3 py-1.5 text-xs font-medium text-[#FAF6EE] hover:bg-[#133A34]"
                        >
                          {copied ? <Check className="h-3.5 w-3.5 text-[#E6BF6A]" /> : <Copy className="h-3.5 w-3.5" />}
                          {copied ? 'Copied' : 'Copy Text'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-5">
              <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-lg bg-[#071614] p-1">
                {(
                  [
                    ['app', 'App Home'],
                    ['level', `Level ${activeLevelId}`],
                    ['certificate', 'Certificate ID'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setShareTarget(key)}
                    className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      shareTarget === key
                        ? 'bg-[#17493D] text-[#FAF6EE]'
                        : 'text-[#F4F7FA]/70 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-[#D4A853]/40 bg-[#FAF6EE] p-4">
                {qrDataUrl && (
                  <img
                    src={qrDataUrl}
                    alt={`QR code for ${shareTarget}`}
                    className="h-56 w-56 object-contain"
                  />
                )}
              </div>

              <p className="max-w-full break-all text-center font-mono-num text-xs text-[#E6BF6A]">
                {sharePayload}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => copyText(sharePayload)}
                  className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-[#091B18] px-4 py-2 text-xs font-medium text-[#FAF6EE] hover:bg-[#133A34]"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#E6BF6A]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  disabled={!qrDataUrl}
                  onClick={() =>
                    triggerPngDownload(qrDataUrl, `SarlaYash-2026-QR-${shareTarget}.png`)
                  }
                  className="inline-flex items-center gap-2 rounded-md bg-[#D4A853] px-4 py-2 text-xs font-semibold text-[#091B18] hover:bg-[#E6BF6A] disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download QR PNG
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
