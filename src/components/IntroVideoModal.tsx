import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Captions,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Gift,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatTimeMMSS, INTRO_CHAPTERS, INTRO_TOTAL_SECONDS, IntroChapter } from '../data/introChapters';
import { LEVELS } from '../data/levels';
import { audioEngine } from '../game/audio';

interface IntroVideoModalProps {
  initialTab?: 'video' | 'instructions';
  onStartGame?: () => void;
  onClose: () => void;
}

export const IntroVideoModal: React.FC<IntroVideoModalProps> = ({
  initialTab = 'video',
  onStartGame,
  onClose,
}) => {
  const [tab, setTab] = useState<'video' | 'instructions'>(initialTab);
  const [playing, setPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [showCaptions, setShowCaptions] = useState(true);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [ended, setEnded] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const sleighImgRef = useRef<HTMLImageElement | null>(null);
  const lastSpokenChapterRef = useRef<number>(-1);
  const lastFrameRef = useRef<number>(0);

  const currentChapter: IntroChapter = useMemo(() => {
    const found = INTRO_CHAPTERS.find(
      (ch) => elapsedSec >= ch.startSec && elapsedSec < ch.endSec
    );
    return found ?? INTRO_CHAPTERS[INTRO_CHAPTERS.length - 1];
  }, [elapsedSec]);

  // Preload our existing generated storybook images for the animated 120s video stage
  useEffect(() => {
    const bg = new Image();
    bg.src = `${import.meta.env.BASE_URL}src/assets/images/carnival_village_bg_1798042483524.jpg`;
    bg.onload = () => {
      bgImgRef.current = bg;
    };

    const sl = new Image();
    sl.src = `${import.meta.env.BASE_URL}src/assets/images/carnival_sleigh_banner_1798042483762.jpg`;
    sl.onload = () => {
      sleighImgRef.current = sl;
    };
  }, []);

  // Load English speechSynthesis voices safely across desktop & mobile browsers
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const voices = window.speechSynthesis
        .getVoices()
        .filter((v) => v.lang.toLowerCase().startsWith('en'));
      setAvailableVoices(voices);
      if (voices.length > 0) {
        setSelectedVoiceURI((prev) => {
          if (prev && voices.some((v) => v.voiceURI === prev)) return prev;
          const preferred =
            voices.find((v) => /natural|google us english|samantha|daniel|aria/i.test(v.name)) ??
            voices.find((v) => v.lang === 'en-US') ??
            voices[0];
          return preferred.voiceURI;
        });
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.cancel();
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speakChapter = useCallback(
    (chapter: IntroChapter) => {
      if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      stopSpeech();
      const utter = new SpeechSynthesisUtterance(chapter.narration);
      utter.lang = 'en-US';
      utter.rate = 0.96;
      utter.pitch = 1.02;
      const chosen = availableVoices.find((v) => v.voiceURI === selectedVoiceURI);
      if (chosen) utter.voice = chosen;
      window.speechSynthesis.speak(utter);
    },
    [voiceEnabled, availableVoices, selectedVoiceURI, stopSpeech]
  );

  // Trigger voiceover when active chapter changes while playing
  useEffect(() => {
    if (tab !== 'video' || !playing || !voiceEnabled) {
      return;
    }
    if (lastSpokenChapterRef.current !== currentChapter.id) {
      lastSpokenChapterRef.current = currentChapter.id;
      speakChapter(currentChapter);
    }
  }, [tab, playing, voiceEnabled, currentChapter, speakChapter]);

  // Cancel speech on unmount or switching to Instructions tab
  useEffect(() => {
    if (tab !== 'video') {
      setPlaying(false);
      stopSpeech();
    }
  }, [tab, stopSpeech]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [stopSpeech]);

  // Playback timer (ticks smoothly to exact 120.0s)
  useEffect(() => {
    if (!playing) return;
    lastFrameRef.current = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - lastFrameRef.current) / 1000;
      lastFrameRef.current = now;
      setElapsedSec((prev) => {
        const next = prev + dt;
        if (next >= INTRO_TOTAL_SECONDS) {
          setPlaying(false);
          setEnded(true);
          stopSpeech();
          audioEngine.playSleighBells();
          return INTRO_TOTAL_SECONDS;
        }
        return next;
      });
    }, 60);
    return () => window.clearInterval(id);
  }, [playing, stopSpeech]);

  // Animated 16:9 storybook canvas renderer synced to playback time & chapter
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || tab !== 'video') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const render = (now: number) => {
      const w = canvas.width;
      const h = canvas.height;
      const localProgress = Math.max(
        0,
        Math.min(1, (elapsedSec - currentChapter.startSec) / (currentChapter.endSec - currentChapter.startSec))
      );

      // Clear & draw twilight alpine gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#071614');
      sky.addColorStop(1, '#133A34');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Ken-Burns storybook backdrop
      const activeImg =
        currentChapter.visualKind === 'sleigh_awards' && sleighImgRef.current
          ? sleighImgRef.current
          : bgImgRef.current;
      if (activeImg) {
        const zoom = 1.04 + localProgress * 0.08;
        const panX = Math.sin(localProgress * Math.PI) * 18;
        const scale = Math.max(w / activeImg.width, h / activeImg.height) * zoom;
        const dw = activeImg.width * scale;
        const dh = activeImg.height * scale;
        ctx.save();
        ctx.globalAlpha = 0.62;
        ctx.drawImage(activeImg, (w - dw) / 2 - panX, (h - dh) / 2, dw, dh);
        ctx.restore();
      }

      // Scrim for crystal-clear foreground legibility
      const scrim = ctx.createLinearGradient(0, 0, 0, h);
      scrim.addColorStop(0, 'rgba(7, 22, 20, 0.55)');
      scrim.addColorStop(0.55, 'rgba(7, 22, 20, 0.45)');
      scrim.addColorStop(1, 'rgba(7, 22, 20, 0.88)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);

      // Gentle falling snow particles
      ctx.fillStyle = 'rgba(250, 246, 238, 0.72)';
      for (let i = 0; i < 36; i++) {
        const sx = ((i * 97 + now * 0.015 * (0.6 + (i % 3) * 0.25)) % (w + 40)) - 20;
        const sy = ((i * 67 + now * 0.04 * (0.5 + (i % 4) * 0.2)) % (h + 20)) - 10;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.4 + (i % 3) * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle animated chapter visual diagram in top-right / center band
      drawChapterGraphic(ctx, currentChapter.visualKind, w, h, localProgress, now);

      // Chapter Kicker & Title (animated gentle slide-in)
      const fade = Math.min(1, localProgress * 4.5);
      ctx.save();
      ctx.globalAlpha = fade;
      const offsetY = (1 - fade) * 14;

      ctx.fillStyle = '#E6BF6A';
      ctx.font = '600 18px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        `CHAPTER ${String(currentChapter.id).padStart(2, '0')} OF 08  ·  ${formatTimeMMSS(
          currentChapter.startSec
        )}–${formatTimeMMSS(currentChapter.endSec)}`,
        56,
        92 + offsetY
      );

      ctx.fillStyle = '#FAF6EE';
      ctx.font = '700 48px "Fraunces", Georgia, serif';
      ctx.fillText(currentChapter.title, 56, 152 + offsetY);

      ctx.fillStyle = 'rgba(244, 247, 250, 0.85)';
      ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(currentChapter.subtitle, 56, 190 + offsetY);

      // Bullet takeaways
      ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
      currentChapter.keyPoints.forEach((pt, idx) => {
        const y = 248 + idx * 36 + offsetY;
        const pointAlpha = Math.max(0, Math.min(1, (localProgress - idx * 0.08) * 5));
        ctx.globalAlpha = fade * pointAlpha;
        ctx.fillStyle = '#D4A853';
        ctx.fillRect(56, y - 9, 8, 8);
        ctx.fillStyle = '#FAF6EE';
        ctx.fillText(pt, 78, y);
      });

      // Closed caption subtitle bar inside canvas frame
      if (showCaptions) {
        ctx.globalAlpha = 1;
        const captionH = 88;
        ctx.fillStyle = 'rgba(7, 22, 20, 0.86)';
        ctx.fillRect(40, h - captionH - 22, w - 80, captionH);
        ctx.strokeStyle = 'rgba(212, 168, 83, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(40, h - captionH - 22, w - 80, captionH);

        ctx.fillStyle = '#FAF6EE';
        ctx.font = '500 19px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        wrapCanvasText(ctx, currentChapter.narration, w / 2, h - captionH + 14, w - 130, 27);
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [tab, elapsedSec, currentChapter, showCaptions]);

  const togglePlay = () => {
    audioEngine.unlock();
    if (ended) {
      setElapsedSec(0);
      setEnded(false);
      lastSpokenChapterRef.current = -1;
      setPlaying(true);
      return;
    }
    const next = !playing;
    setPlaying(next);
    if (!next) {
      stopSpeech();
    } else {
      lastSpokenChapterRef.current = currentChapter.id;
      speakChapter(currentChapter);
    }
  };

  const seekTo = (sec: number) => {
    const clamped = Math.max(0, Math.min(INTRO_TOTAL_SECONDS, sec));
    setElapsedSec(clamped);
    setEnded(clamped >= INTRO_TOTAL_SECONDS);
    const ch =
      INTRO_CHAPTERS.find((c) => clamped >= c.startSec && clamped < c.endSec) ??
      INTRO_CHAPTERS[INTRO_CHAPTERS.length - 1];
    lastSpokenChapterRef.current = playing ? ch.id : -1;
    if (playing) speakChapter(ch);
  };

  const jumpChapter = (delta: number) => {
    const nextIdx = Math.max(0, Math.min(INTRO_CHAPTERS.length - 1, currentChapter.id - 1 + delta));
    seekTo(INTRO_CHAPTERS[nextIdx].startSec);
  };

  const restartVideo = () => {
    audioEngine.unlock();
    setElapsedSec(0);
    setEnded(false);
    lastSpokenChapterRef.current = -1;
    setPlaying(true);
  };

  const toggleVoice = () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    if (!next) {
      stopSpeech();
    } else if (playing) {
      speakChapter(currentChapter);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040E0C]/88 p-3 backdrop-blur-sm sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[#D4A853]/35 bg-[#0B2220] text-[#FAF6EE]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5 sm:px-6">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#FAF6EE] sm:text-2xl">
              Intro Video & Instructions
            </h2>
            <p className="mt-0.5 text-xs text-[#F4F7FA]/65">
              <span>2-minute English voiceover</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>SarlaYash Mission Christmas Carnival 2026</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-[#071614] p-1">
              <button
                type="button"
                onClick={() => setTab('video')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  tab === 'video' ? 'bg-[#17493D] text-[#FAF6EE]' : 'text-[#F4F7FA]/70 hover:text-white'
                }`}
              >
                <Play className="h-3.5 w-3.5" />
                120s Voice Intro
              </button>
              <button
                type="button"
                onClick={() => setTab('instructions')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  tab === 'instructions'
                    ? 'bg-[#17493D] text-[#FAF6EE]'
                    : 'text-[#F4F7FA]/70 hover:text-white'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Instructions
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClose();
              }}
              aria-label="Close intro and instructions"
              className="rounded-md p-2 text-[#F4F7FA]/75 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {tab === 'video' ? (
          <div className="flex flex-1 flex-col overflow-y-auto p-4 sm:p-6">
            {/* 16:9 Video Stage */}
            <div className="relative overflow-hidden rounded-lg border border-white/15 bg-[#071614]">
              <canvas
                ref={canvasRef}
                width={1280}
                height={720}
                className="aspect-video w-full object-contain"
              />
              {!playing && (
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={ended ? 'Replay 120-second voice intro' : 'Play 120-second voice intro'}
                  className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#040E0C]/35 transition-colors hover:bg-[#040E0C]/20"
                >
                  <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#E6BF6A] bg-[#0B2220]/90 text-[#E6BF6A]">
                    {ended ? <RotateCcw className="h-7 w-7" /> : <Play className="ml-1 h-7 w-7 fill-current" />}
                  </span>
                  <span className="rounded-md bg-[#0B2220]/90 px-3.5 py-1.5 text-xs font-medium text-[#FAF6EE]">
                    {ended
                      ? 'Replay 2-Minute English Intro'
                      : elapsedSec > 0
                        ? 'Resume Voice Intro'
                        : 'Play 120-Second English Voice Intro'}
                  </span>
                </button>
              )}
            </div>

            {/* Scrubber & Controls */}
            <div className="mt-4 space-y-3">
              {/* Progress Bar */}
              <div className="flex items-center gap-3">
                <span className="w-12 font-mono-num text-xs text-[#E6BF6A]">
                  {formatTimeMMSS(elapsedSec)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={INTRO_TOTAL_SECONDS}
                  step={0.5}
                  value={elapsedSec}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  aria-label="Intro video timeline"
                  className="h-2 flex-1 cursor-pointer accent-[#D4A853]"
                />
                <span className="w-12 text-right font-mono-num text-xs text-[#F4F7FA]/65">02:00</span>
              </div>

              {/* Control Row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-[#D4A853] px-4 py-2 text-xs font-semibold text-[#091B18] hover:bg-[#E6BF6A]"
                  >
                    {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                    {playing ? 'Pause' : ended ? 'Replay' : 'Play'}
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpChapter(-1)}
                    aria-label="Previous chapter"
                    className="rounded-md border border-white/15 bg-[#091B18] p-2 text-[#FAF6EE] hover:bg-[#133A34]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpChapter(1)}
                    aria-label="Next chapter"
                    className="rounded-md border border-white/15 bg-[#091B18] p-2 text-[#FAF6EE] hover:bg-[#133A34]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={restartVideo}
                    aria-label="Restart from beginning"
                    className="rounded-md border border-white/15 bg-[#091B18] p-2 text-[#FAF6EE] hover:bg-[#133A34]"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleVoice}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border px-3 py-2 text-xs font-medium ${
                      voiceEnabled
                        ? 'border-[#D4A853]/50 bg-[#0F3D2E] text-[#FAF6EE]'
                        : 'border-white/15 bg-[#091B18] text-[#F4F7FA]/60'
                    }`}
                  >
                    {voiceEnabled ? <Volume2 className="h-3.5 w-3.5 text-[#E6BF6A]" /> : <VolumeX className="h-3.5 w-3.5" />}
                    Voice {voiceEnabled ? 'On' : 'Off'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCaptions((c) => !c)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border px-3 py-2 text-xs font-medium ${
                      showCaptions
                        ? 'border-[#D4A853]/50 bg-[#0F3D2E] text-[#FAF6EE]'
                        : 'border-white/15 bg-[#091B18] text-[#F4F7FA]/60'
                    }`}
                  >
                    <Captions className="h-3.5 w-3.5 text-[#E6BF6A]" />
                    Captions
                  </button>
                  {availableVoices.length > 1 && (
                    <select
                      aria-label="Select English voice"
                      value={selectedVoiceURI}
                      onChange={(e) => setSelectedVoiceURI(e.target.value)}
                      className="max-w-[165px] rounded-md border border-white/15 bg-[#091B18] px-2.5 py-2 text-xs text-[#FAF6EE] focus:border-[#E6BF6A] focus:outline-none"
                    >
                      {availableVoices.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Chapter Quick Jump Strip */}
              <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-4">
                {INTRO_CHAPTERS.map((ch) => {
                  const active = ch.id === currentChapter.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => seekTo(ch.startSec)}
                      className={`rounded-md border px-3 py-2 text-left transition-colors ${
                        active
                          ? 'border-[#E6BF6A] bg-[#164A3D] text-[#FAF6EE]'
                          : 'border-white/10 bg-[#091B18] text-[#F4F7FA]/70 hover:border-white/25 hover:text-[#FAF6EE]'
                      }`}
                    >
                      <div className="font-mono-num text-[10px] text-[#E6BF6A]">
                        {formatTimeMMSS(ch.startSec)}
                      </div>
                      <div className="mt-0.5 truncate text-xs font-medium">{ch.title}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* INSTRUCTIONS PAGE */
          <div className="flex-1 space-y-6 overflow-y-auto p-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Controls Card */}
              <section className="rounded-lg border border-white/10 bg-[#091B18] p-5">
                <div className="flex items-center gap-2 text-[#E6BF6A]">
                  <Keyboard className="h-4 w-4" />
                  <h3 className="font-display text-lg font-semibold text-[#FAF6EE]">Desktop Controls</h3>
                </div>
                <ul className="mt-3 space-y-2 text-sm text-[#F4F7FA]/85">
                  <li className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span>Move left / right</span>
                    <span className="font-mono-num text-xs text-[#E6BF6A]">← / → or A / D</span>
                  </li>
                  <li className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span>Jump (hold for higher)</span>
                    <span className="font-mono-num text-xs text-[#E6BF6A]">Space / W / ↑</span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>Greet NPC / Open Station</span>
                    <span className="font-mono-num text-xs text-[#E6BF6A]">E / Enter</span>
                  </li>
                </ul>
              </section>

              {/* Mobile Controls Card */}
              <section className="rounded-lg border border-white/10 bg-[#091B18] p-5">
                <div className="flex items-center gap-2 text-[#E6BF6A]">
                  <Smartphone className="h-4 w-4" />
                  <h3 className="font-display text-lg font-semibold text-[#FAF6EE]">Mobile & Touch Play</h3>
                </div>
                <ul className="mt-3 space-y-2 text-sm text-[#F4F7FA]/85">
                  <li className="flex items-start gap-2">
                    <Gamepad2 className="mt-0.5 h-4 w-4 shrink-0 text-[#E6BF6A]" />
                    <span>Multi-touch Left, Right, Jump, and Interact buttons appear automatically on phones & tablets.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#E6BF6A]" />
                    <span>Tap the gamepad icon in the top bar anytime to toggle touch controls on desktop.</span>
                  </li>
                </ul>
              </section>

              {/* Gameplay Loop */}
              <section className="rounded-lg border border-white/10 bg-[#091B18] p-5">
                <div className="flex items-center gap-2 text-[#E6BF6A]">
                  <Gift className="h-4 w-4" />
                  <h3 className="font-display text-lg font-semibold text-[#FAF6EE]">How Each Level Works</h3>
                </div>
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-[#F4F7FA]/85">
                  <li>Greet Santa, children, families, bakers, and reindeer across the village.</li>
                  <li>Jump onto wooden platforms and moving snow lifts to collect gifts, cocoa, cookies, and stars.</li>
                  <li>Reach the glowing Elf Station on the right and solve the interactive DSA activity.</li>
                  <li>Board the parked sleigh after solving to unlock the next level and save progress.</li>
                </ol>
              </section>

              {/* Badges & Certificate */}
              <section className="rounded-lg border border-white/10 bg-[#091B18] p-5">
                <div className="flex items-center gap-2 text-[#E6BF6A]">
                  <Award className="h-4 w-4" />
                  <h3 className="font-display text-lg font-semibold text-[#FAF6EE]">Verified PNG Awards</h3>
                </div>
                <ul className="mt-3 space-y-2 text-sm text-[#F4F7FA]/85">
                  <li className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#E6BF6A]" />
                    <span>Unlock 5 downloadable 512×512 PNG badges at Levels 1, 5, 9, 14, and 15.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#E6BF6A]" />
                    <span>Customize your recipient name and download your 1600×1130 verified certificate PNG anytime.</span>
                  </li>
                </ul>
              </section>
            </div>

            {/* 15-Level DSA Roadmap */}
            <section className="rounded-lg border border-white/10 bg-[#091B18] p-5">
              <h3 className="font-display text-lg font-semibold text-[#FAF6EE]">
                All 15 Unlockable DSA Levels
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {LEVELS.map((lvl) => (
                  <div
                    key={lvl.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-white/10 bg-[#071614] px-3 py-2 text-xs"
                  >
                    <span className="truncate text-[#FAF6EE]">
                      <span className="font-mono-num mr-1.5 text-[#E6BF6A]">
                        {String(lvl.id).padStart(2, '0')}
                      </span>
                      {lvl.title}
                    </span>
                    <span className="shrink-0 text-[#F4F7FA]/60">{lvl.dsa.complexity}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Footer CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#081A18] px-5 py-3 sm:px-6">
          <span className="text-xs text-[#F4F7FA]/60">
            SarlaYash Mission Christmas Carnival 2026 · Powered by Kapil
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClose();
              }}
              className="rounded-md px-3 py-2 text-xs font-medium text-[#F4F7FA]/75 hover:bg-white/10 hover:text-white"
            >
              Close
            </button>
            {onStartGame && (
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  onStartGame();
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-[#D4A853] px-4 py-2 text-xs font-semibold text-[#091B18] hover:bg-[#E6BF6A]"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Start Playing
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): void {
  const words = text.split(' ');
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && i > 0) {
      ctx.fillText(line, cx, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, cx, currY);
}

function drawChapterGraphic(
  ctx: CanvasRenderingContext2D,
  kind: IntroChapter['visualKind'],
  w: number,
  _h: number,
  progress: number,
  now: number
): void {
  const gx = w - 280;
  const gy = 390;
  ctx.save();
  ctx.textAlign = 'center';

  if (kind === 'welcome' || kind === 'sleigh_awards') {
    const pulse = 1 + Math.sin(now * 0.004) * 0.06;
    ctx.translate(gx, gy - 40);
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = '#E6BF6A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(15, 61, 46, 0.85)';
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F6D483';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText('★', 0, 14);
    ctx.fillStyle = '#FAF6EE';
    ctx.font = '600 13px "IBM Plex Mono", monospace';
    ctx.fillText(kind === 'welcome' ? '2026 CARNIVAL' : 'VERIFIED PNG', 0, 42);
  } else if (kind === 'dsa_part1' || kind === 'dsa_part2') {
    const bars = kind === 'dsa_part1' ? [34, 62, 48, 84, 56] : [92, 44, 78, 52, 98];
    bars.forEach((bh, i) => {
      const bx = gx - 120 + i * 52;
      const animatedH = bh * Math.min(1, progress * 2.5 + i * 0.15);
      ctx.fillStyle = i === 3 ? '#D4A853' : '#17493D';
      ctx.strokeStyle = '#E6BF6A';
      ctx.lineWidth = 1.5;
      ctx.fillRect(bx, gy + 30 - animatedH, 38, animatedH);
      ctx.strokeRect(bx, gy + 30 - animatedH, 38, animatedH);
      ctx.fillStyle = '#FAF6EE';
      ctx.font = '600 13px "IBM Plex Mono", monospace';
      ctx.fillText(`[${i}]`, bx + 19, gy + 50);
    });
  } else if (kind === 'controls') {
    const keys = [
      { label: 'W', x: gx, y: gy - 46 },
      { label: 'A', x: gx - 58, y: gy + 12 },
      { label: 'S', x: gx, y: gy + 12 },
      { label: 'D', x: gx + 58, y: gy + 12 },
      { label: 'E', x: gx + 126, y: gy - 16 },
    ];
    keys.forEach((k) => {
      ctx.fillStyle = 'rgba(11, 34, 32, 0.9)';
      ctx.strokeStyle = '#E6BF6A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(k.x - 24, k.y - 24, 48, 48, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FAF6EE';
      ctx.font = '700 20px "IBM Plex Mono", monospace';
      ctx.fillText(k.label, k.x, k.y + 7);
    });
  } else if (kind === 'characters') {
    const cast = ['Santa', 'Elves', 'Family', 'Rudolph'];
    cast.forEach((name, i) => {
      const angle = (i / cast.length) * Math.PI * 2 + now * 0.0007;
      const cx = gx + Math.cos(angle) * 76;
      const cy = gy - 20 + Math.sin(angle) * 44;
      ctx.fillStyle = i % 2 === 0 ? '#B91C1C' : '#17493D';
      ctx.strokeStyle = '#E6BF6A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FAF6EE';
      ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(name, cx, cy + 4);
    });
  } else if (kind === 'collectibles') {
    const items = [
      { label: 'GIFT', col: '#B91C1C', x: gx - 70, y: gy - 45 },
      { label: 'COCOA', col: '#92400E', x: gx + 30, y: gy - 55 },
      { label: 'COOKIE', col: '#B4692D', x: gx - 45, y: gy + 28 },
      { label: 'STAR', col: '#D4A853', x: gx + 55, y: gy + 20 },
    ];
    items.forEach((it, i) => {
      const bob = Math.sin(now * 0.004 + i) * 7;
      ctx.fillStyle = it.col;
      ctx.strokeStyle = '#FAF6EE';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(it.x - 36, it.y - 24 + bob, 72, 48, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FAF6EE';
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.fillText(it.label, it.x, it.y + 4 + bob);
    });
  } else if (kind === 'pwa_save') {
    ctx.fillStyle = 'rgba(11, 34, 32, 0.92)';
    ctx.strokeStyle = '#E6BF6A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(gx - 54, gy - 108, 108, 178, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#17493D';
    ctx.fillRect(gx - 42, gy - 84, 84, 126);
    ctx.fillStyle = '#F6D483';
    ctx.font = '700 13px "IBM Plex Mono", monospace';
    ctx.fillText('PWA', gx, gy - 32);
    ctx.fillText('OFFLINE', gx, gy - 12);
    ctx.fillStyle = '#FAF6EE';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Auto-Saved', gx, gy + 16);
  }

  ctx.restore();
}
