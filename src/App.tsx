import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Gamepad2,
  Gift,
  Home,
  Map,
  Music,
  Pause,
  Play,
  QrCode,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AwardsModal } from './components/AwardsModal';
import { DsaActivityModal } from './components/DsaActivityModal';
import { IntroVideoModal } from './components/IntroVideoModal';
import { LevelSelectModal } from './components/LevelSelectModal';
import { MobileControls } from './components/MobileControls';
import { PhaserCanvas } from './components/PhaserCanvas';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { HomeQrCard, QrScanModal } from './components/QrScanModal';
import { VictoryBanner } from './components/VictoryBanner';
import { generateCertificateCode, normalizePlayerName } from './data/badges';
import { getLevelById } from './data/levels';
import { audioEngine } from './game/audio';
import { gameBridge } from './game/PhaserGameBridge';
import { GameScreen, HudSnapshot, SaveState } from './types/game';
import {
  clearSaveState,
  loadSaveState,
  persistSaveState,
  recordLevelCompletion,
} from './utils/storage';

const INITIAL_HUD: HudSnapshot = {
  levelId: 1,
  giftsCollected: 0,
  giftsTotal: 10,
  giftsRequired: 4,
  score: 0,
  greetingsCount: 0,
  elapsedSec: 0,
  dsaUnlocked: false,
  dsaSolved: false,
  nearbyPrompt: null,
  toastText: null,
  playerState: 'idle',
};

export default function App() {
  const [save, setSave] = useState<SaveState>(() => loadSaveState());
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [activeLevelId, setActiveLevelId] = useState<number>(() => save.lastPlayedLevel || 1);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [showLevelSelect, setShowLevelSelect] = useState(false);
  const [showAwards, setShowAwards] = useState(false);
  const [introModal, setIntroModal] = useState<'video' | 'instructions' | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);

  // Support deep-link QR codes like ?level=3
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawLevel = params.get('level');
    if (rawLevel) {
      const parsed = parseInt(rawLevel, 10);
      if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 15) {
        if (parsed <= save.unlockedLevel) {
          setActiveLevelId(parsed);
          setScreen('PLAYING');
          gameBridge.loadLevel(parsed);
        } else {
          setShowLevelSelect(true);
        }
      }
    }
  }, []);
  const [lastClearSummary, setLastClearSummary] = useState<{
    score: number;
    gifts: number;
    stars: number;
  }>({ score: 0, gifts: 0, stars: 3 });

  const activeLevel = useMemo(() => getLevelById(activeLevelId), [activeLevelId]);
  const completedCount = useMemo(
    () => Object.values(save.completedLevels).filter((l) => l.completed).length,
    [save.completedLevels]
  );

  // Sync audio preferences
  useEffect(() => {
    audioEngine.setSoundEnabled(save.soundEnabled);
    audioEngine.setMusicEnabled(save.musicEnabled);
  }, [save.soundEnabled, save.musicEnabled]);

  // Pause Phaser scene while overlays or title menu are open
  useEffect(() => {
    const isPlaying =
      screen === 'PLAYING' && !showLevelSelect && !showAwards && !introModal && !showQrModal;
    gameBridge.paused = !isPlaying;
    if (!isPlaying) {
      gameBridge.resetInput();
    }
  }, [screen, showLevelSelect, showAwards, introModal, showQrModal]);

  const finalizeLevel = useCallback(
    (levelId: number, dsaBonus = 0) => {
      const level = getLevelById(levelId);
      const totalLevelScore = hud.score + dsaBonus;
      const stars =
        hud.giftsCollected >= level.requiredGifts + 2
          ? 3
          : hud.giftsCollected >= level.requiredGifts
            ? 2
            : 1;
      setLastClearSummary({
        score: totalLevelScore,
        gifts: hud.giftsCollected,
        stars,
      });
      setSave((prev) =>
        recordLevelCompletion(
          prev,
          levelId,
          totalLevelScore,
          hud.giftsCollected,
          hud.greetingsCount,
          hud.elapsedSec,
          stars
        )
      );
      audioEngine.playSuccess();
      setScreen(level.isFinale ? 'VICTORY_FINALE' : 'LEVEL_COMPLETE');
    },
    [hud]
  );

  // Register bridge listeners
  useEffect(() => {
    gameBridge.registerListeners({
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onOpenDsaStation: () => {
        setScreen('DSA_ACTIVITY');
      },
      onRequestSleighLaunch: () => {
        finalizeLevel(activeLevelId, 200);
      },
    });
  }, [activeLevelId, finalizeLevel]);

  const startLevel = (levelId: number) => {
    audioEngine.unlock();
    const clamped = Math.max(1, Math.min(save.unlockedLevel, levelId));
    setActiveLevelId(clamped);
    setShowLevelSelect(false);
    setShowAwards(false);
    setScreen('PLAYING');
    gameBridge.loadLevel(clamped);
    setSave((prev) => {
      const next = { ...prev, lastPlayedLevel: clamped };
      persistSaveState(next);
      return next;
    });
  };

  const handleDsaSolved = (bonusScore: number) => {
    gameBridge.markDsaSolved();
    const level = getLevelById(activeLevelId);
    const totalScore = hud.score + bonusScore;
    const stars =
      hud.giftsCollected >= level.requiredGifts + 2
        ? 3
        : hud.giftsCollected >= level.requiredGifts
          ? 2
          : 1;
    setLastClearSummary({
      score: totalScore,
      gifts: hud.giftsCollected,
      stars,
    });
    setSave((prev) =>
      recordLevelCompletion(
        prev,
        activeLevelId,
        totalScore,
        hud.giftsCollected,
        hud.greetingsCount,
        hud.elapsedSec,
        stars
      )
    );
    setScreen(level.isFinale ? 'VICTORY_FINALE' : 'LEVEL_COMPLETE');
  };

  const updatePlayerName = (name: string) => {
    setSave((prev) => {
      const clean = normalizePlayerName(name);
      const count = Object.values(prev.completedLevels).filter((l) => l.completed).length;
      const next: SaveState = {
        ...prev,
        playerName: clean,
        certificateCode:
          count > 0 ? generateCertificateCode(clean, count, prev.totalScore) : prev.certificateCode,
      };
      persistSaveState(next);
      return next;
    });
  };

  const toggleSound = () => {
    setSave((prev) => {
      const next = { ...prev, soundEnabled: !prev.soundEnabled };
      persistSaveState(next);
      return next;
    });
  };

  const toggleMusic = () => {
    setSave((prev) => {
      const next = { ...prev, musicEnabled: !prev.musicEnabled };
      persistSaveState(next);
      return next;
    });
  };

  const toggleTouchControls = () => {
    setSave((prev) => {
      const next = { ...prev, showTouchControls: !prev.showTouchControls };
      persistSaveState(next);
      return next;
    });
  };

  const handleResetProgress = () => {
    const fresh = clearSaveState();
    setSave(fresh);
    setActiveLevelId(1);
    setScreen('TITLE_MENU');
    gameBridge.loadLevel(1);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#071614] text-[#FAF6EE]">
      {/* Live Phaser 3 Village World (always mounted for instant play!) */}
      <PhaserCanvas levelId={activeLevelId} />

      {/* TITLE MENU */}
      {screen === 'TITLE_MENU' && (
        <div className="fixed inset-0 z-30 flex flex-col justify-between overflow-y-auto">
          {/* Generated Storybook Village Backdrop */}
          <img
            src={`${import.meta.env.BASE_URL}src/assets/images/carnival_village_bg_1798042483524.jpg`}
            alt="SarlaYash Mission Christmas Carnival 2026 snowy village"
            referrerPolicy="no-referrer"
            className="pointer-events-none fixed inset-0 h-full w-full object-cover"
          />
          <div className="pointer-events-none fixed inset-0 bg-gradient-to-t from-[#071614]/95 via-[#071614]/55 to-[#071614]/45" />

          {/* Clean 3-zone Top Bar */}
          <header className="relative z-10 flex items-center justify-between gap-6 px-6 py-5 sm:px-10">
            <span className="font-display text-lg font-semibold tracking-tight text-[#FAF6EE] whitespace-nowrap shrink-0">
              SarlaYash 2026
            </span>
            <nav className="hidden items-center gap-6 text-sm font-medium text-[#FAF6EE]/85 sm:flex">
              <button
                type="button"
                onClick={() => setIntroModal('video')}
                className="whitespace-nowrap shrink-0 transition-colors hover:text-[#E6BF6A]"
              >
                Intro Video
              </button>
              <button
                type="button"
                onClick={() => setIntroModal('instructions')}
                className="whitespace-nowrap shrink-0 transition-colors hover:text-[#E6BF6A]"
              >
                Instructions
              </button>
              <button
                type="button"
                onClick={() => setShowLevelSelect(true)}
                className="whitespace-nowrap shrink-0 transition-colors hover:text-[#E6BF6A]"
              >
                Levels
              </button>
              <button
                type="button"
                onClick={() => setShowAwards(true)}
                className="whitespace-nowrap shrink-0 transition-colors hover:text-[#E6BF6A]"
              >
                Awards
              </button>
              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                className="whitespace-nowrap shrink-0 transition-colors hover:text-[#E6BF6A]"
              >
                QR Scan
              </button>
              <button
                type="button"
                onClick={toggleSound}
                className="whitespace-nowrap shrink-0 transition-colors hover:text-[#E6BF6A]"
              >
                {save.soundEnabled ? 'Sound On' : 'Muted'}
              </button>
            </nav>
            <div className="flex items-center gap-2 shrink-0">
              <PWAInstallButton compact />
            </div>
          </header>

          {/* Hero Focal Anchor + Scannable Home QR Card */}
          <main className="relative z-10 mx-auto flex w-full max-w-6xl items-end justify-between gap-8 px-6 pb-14 sm:px-10 sm:pb-20">
            <div className="flex max-w-2xl flex-col items-start">
            <p className="text-xs font-medium text-[#E6BF6A]">
              <span>Powered by Kapil</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>Phaser 3 Adventure</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>{completedCount}/15 Levels Cleared</span>
            </p>
            <h1 className="mt-3 max-w-2xl font-display text-[clamp(2.4rem,5.2vw,4.15rem)] font-bold leading-[1.06] text-[#FAF6EE] [text-wrap:balance]">
              SarlaYash Mission Christmas Carnival 2026
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#F4F7FA]/85">
              Explore a living snowy village with Santa, families, elves, and reindeer. Collect
              festive treats, solve 15 interactive Data Structures & Algorithms stations, and earn
              verified PNG badges and certificates.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => startLevel(save.lastPlayedLevel || 1)}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md bg-[#D4A853] px-6 py-3 text-sm font-semibold text-[#091B18] transition-colors hover:bg-[#E6BF6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF6EE]"
              >
                <Play className="h-4 w-4 fill-current" />
                {completedCount > 0 ? `Continue Level ${save.lastPlayedLevel}` : 'Start Adventure'}
              </button>
              <button
                type="button"
                onClick={() => setIntroModal('video')}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md border border-white/25 bg-[#091B18]/75 px-5 py-3 text-sm font-medium text-[#FAF6EE] backdrop-blur-sm transition-colors hover:bg-[#133A34]"
              >
                <BookOpen className="h-4 w-4 text-[#E6BF6A]" />
                2-Min Intro & Guide
              </button>
              <button
                type="button"
                onClick={() => setShowLevelSelect(true)}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md border border-white/25 bg-[#091B18]/75 px-5 py-3 text-sm font-medium text-[#FAF6EE] backdrop-blur-sm transition-colors hover:bg-[#133A34]"
              >
                <Map className="h-4 w-4 text-[#E6BF6A]" />
                15 Levels
              </button>
              <button
                type="button"
                onClick={() => setShowAwards(true)}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md border border-white/25 bg-[#091B18]/75 px-5 py-3 text-sm font-medium text-[#FAF6EE] backdrop-blur-sm transition-colors hover:bg-[#133A34]"
              >
                <Award className="h-4 w-4 text-[#E6BF6A]" />
                Badges & Certificate
              </button>
              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md border border-white/25 bg-[#091B18]/75 px-5 py-3 text-sm font-medium text-[#FAF6EE] backdrop-blur-sm transition-colors hover:bg-[#133A34]"
              >
                <QrCode className="h-4 w-4 text-[#E6BF6A]" />
                QR Scan
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/15 pt-4 text-xs text-[#F4F7FA]/75">
              <span>Move: Arrows / A-D</span>
              <span>Jump: Space / W / Up</span>
              <span>Interact: E / Enter</span>
              <span className="font-mono-num text-[#E6BF6A]">Total Score: {save.totalScore.toLocaleString()}</span>
            </div>
            </div>

            <HomeQrCard onOpenModal={() => setShowQrModal(true)} />
          </main>
        </div>
      )}

      {/* ACTIVE PLAY HUD (compact, <15% viewport height on mobile) */}
      {screen !== 'TITLE_MENU' && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 pt-[max(0.75rem,var(--sat))] sm:px-5">
          {/* Left: Level & Live Progress */}
          <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-white/15 bg-[#091B18]/88 px-3 py-2 backdrop-blur-md">
            <div>
              <p className="font-mono-num text-[10px] font-semibold text-[#E6BF6A]">
                L{String(activeLevel.id).padStart(2, '0')} · {activeLevel.district}
              </p>
              <p className="max-w-[130px] truncate font-display text-sm font-semibold text-[#FAF6EE] sm:max-w-[210px]">
                {activeLevel.title}
              </p>
            </div>
            <div className="hidden h-7 w-px bg-white/15 sm:block" />
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1 font-mono-num text-[#FAF6EE]">
                  <Gift className="h-3.5 w-3.5 text-[#E6BF6A]" />
                  {hud.giftsCollected}/{activeLevel.requiredGifts}
                </span>
                <span className="font-mono-num text-[#E6BF6A]">{hud.score}</span>
              </div>
              <div className="h-1 w-24 overflow-hidden rounded-full bg-white/15 sm:w-28">
                <div
                  className="h-full rounded-full bg-[#E6BF6A] transition-all duration-300"
                  style={{
                    width: `${Math.min(100, (hud.giftsCollected / Math.max(1, activeLevel.requiredGifts)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Right: Compact Functional Toolbar */}
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#091B18]/85 p-1.5 backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setIntroModal('instructions')}
              aria-label="Open intro video and instructions"
              title="Intro Video & Guide"
              className="rounded-md p-2 text-[#FAF6EE]/85 hover:bg-white/10 hover:text-[#E6BF6A]"
            >
              <BookOpen className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowLevelSelect(true)}
              aria-label="Open level selector"
              title="15 Levels"
              className="rounded-md p-2 text-[#FAF6EE]/85 hover:bg-white/10 hover:text-[#E6BF6A]"
            >
              <Map className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowAwards(true)}
              aria-label="Open badges and certificate"
              title="Badges & Certificate"
              className="rounded-md p-2 text-[#FAF6EE]/85 hover:bg-white/10 hover:text-[#E6BF6A]"
            >
              <Award className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleTouchControls}
              aria-label="Toggle touch controls"
              title="Toggle Mobile Controls"
              className={`rounded-md p-2 hover:bg-white/10 ${
                save.showTouchControls ? 'text-[#E6BF6A]' : 'text-[#FAF6EE]/70'
              }`}
            >
              <Gamepad2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleMusic}
              aria-label="Toggle music"
              title="Music"
              className={`hidden rounded-md p-2 hover:bg-white/10 sm:inline-flex ${
                save.musicEnabled ? 'text-[#E6BF6A]' : 'text-[#FAF6EE]/50'
              }`}
            >
              <Music className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleSound}
              aria-label="Toggle sound"
              title="Sound"
              className="rounded-md p-2 text-[#FAF6EE]/85 hover:bg-white/10 hover:text-[#E6BF6A]"
            >
              {save.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-white/45" />}
            </button>
            <button
              type="button"
              onClick={() => setScreen(screen === 'PAUSED' ? 'PLAYING' : 'PAUSED')}
              aria-label="Pause game"
              title="Pause"
              className="rounded-md p-2 text-[#FAF6EE]/85 hover:bg-white/10 hover:text-[#E6BF6A]"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        </header>
      )}

      {/* Subtle Toast Notification */}
      {screen === 'PLAYING' && hud.toastText && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-20 -translate-x-1/2 rounded-md border border-[#D4A853]/40 bg-[#0B2220]/92 px-4 py-1.5 text-center text-xs font-medium text-[#FAF6EE] whitespace-nowrap max-w-[92vw] truncate">
          {hud.toastText}
        </div>
      )}

      {/* Proximity Interaction Prompt (Clickable + E/Enter) */}
      {screen === 'PLAYING' && hud.nearbyPrompt && (
        <div className="fixed bottom-24 left-1/2 z-20 -translate-x-1/2 sm:bottom-8">
          <button
            type="button"
            onClick={() => {
              audioEngine.unlock();
              if (hud.nearbyPrompt?.kind === 'station') {
                setScreen('DSA_ACTIVITY');
              } else if (hud.nearbyPrompt?.kind === 'sleigh') {
                finalizeLevel(activeLevelId, 200);
              } else {
                gameBridge.triggerInteract();
              }
            }}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#E6BF6A] bg-[#0B2220]/95 px-4 py-2.5 text-xs font-semibold text-[#FAF6EE] transition-transform hover:scale-[1.02] hover:bg-[#133A34]"
          >
            <span className="rounded bg-[#D4A853] px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[#091B18]">
              E
            </span>
            <span>{hud.nearbyPrompt.label}</span>
          </button>
        </div>
      )}

      {/* Off-screen Objective Direction Indicator */}
      {screen === 'PLAYING' && hud.guideTarget && (
        <div
          className={`pointer-events-none fixed top-1/2 z-20 -translate-y-1/2 ${
            hud.guideTarget.direction === 'left' ? 'left-3 sm:left-5' : 'right-3 sm:right-5'
          }`}
        >
          <div
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur-sm ${
              hud.guideTarget.ready
                ? 'border-[#E6BF6A] bg-[#0B2220]/92 text-[#F6D483]'
                : 'border-white/20 bg-[#091B18]/78 text-[#FAF6EE]/80'
            }`}
          >
            {hud.guideTarget.direction === 'left' && <ArrowLeft className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{hud.guideTarget.label}</span>
            {hud.guideTarget.direction === 'right' && <ArrowRight className="h-3.5 w-3.5" />}
          </div>
        </div>
      )}

      {/* Quick Station Button + Compact Controls Bar on desktop when playing */}
      {screen === 'PLAYING' && !hud.nearbyPrompt && (
        <div className="fixed bottom-4 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-1.5 sm:flex">
          <button
            type="button"
            onClick={() => setScreen('DSA_ACTIVITY')}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md border border-[#E6BF6A]/55 bg-[#0B2220]/92 px-4 py-2 text-xs font-semibold text-[#FAF6EE] backdrop-blur-md transition-colors hover:border-[#E6BF6A] hover:bg-[#133A34]"
          >
            <span className="text-[#E6BF6A]">DSA</span>
            <span>Open {activeLevel.dsa.stationName}</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#E6BF6A]" />
          </button>
          <p className="text-[10px] font-medium text-[#FAF6EE]/68 drop-shadow">
            ← → Move · Space ×2 Double Jump · ↓ Drop · E Talk
          </p>
        </div>
      )}

      {/* Mobile Touch Controls */}
      <MobileControls
        visible={
          screen === 'PLAYING' &&
          !showLevelSelect &&
          !showAwards &&
          !introModal &&
          !showQrModal &&
          save.showTouchControls
        }
        canInteract={Boolean(hud.nearbyPrompt)}
      />

      {/* PAUSE MODAL */}
      {screen === 'PAUSED' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040E0C]/78 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#0B2220] p-6 text-[#FAF6EE]">
            <h2 className="font-display text-2xl font-semibold">Paused</h2>
            <p className="mt-1 text-xs text-[#F4F7FA]/65">
              Level {activeLevel.id}: {activeLevel.title} · Progress auto-saved
            </p>
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => setScreen('PLAYING')}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-[#D4A853] py-2.5 text-sm font-semibold text-[#091B18] hover:bg-[#E6BF6A]"
              >
                <Play className="h-4 w-4 fill-current" />
                Resume
              </button>
              <button
                type="button"
                onClick={() => setIntroModal('video')}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-white/15 bg-[#091B18] py-2.5 text-sm font-medium text-[#FAF6EE] hover:bg-[#133A34]"
              >
                <BookOpen className="h-4 w-4 text-[#E6BF6A]" />
                Intro Video & Instructions
              </button>
              <button
                type="button"
                onClick={() => startLevel(activeLevelId)}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-white/15 bg-[#091B18] py-2.5 text-sm font-medium text-[#FAF6EE] hover:bg-[#133A34]"
              >
                <RotateCcw className="h-4 w-4" />
                Restart Level
              </button>
              <button
                type="button"
                onClick={() => setScreen('TITLE_MENU')}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-white/15 bg-[#091B18] py-2.5 text-sm font-medium text-[#FAF6EE] hover:bg-[#133A34]"
              >
                <Home className="h-4 w-4" />
                Title Screen
              </button>
            </div>
            <div className="mt-5 border-t border-white/10 pt-4 text-center">
              <button
                type="button"
                onClick={handleResetProgress}
                className="text-xs text-[#F4F7FA]/55 underline hover:text-red-300"
              >
                Reset saved progress
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DSA ACTIVITY MODAL */}
      {screen === 'DSA_ACTIVITY' && (
        <DsaActivityModal
          levelId={activeLevel.id}
          dsa={activeLevel.dsa}
          onSolved={handleDsaSolved}
          onClose={() => setScreen('PLAYING')}
        />
      )}

      {/* LEVEL COMPLETE / GRAND SLEIGH VICTORY */}
      {(screen === 'LEVEL_COMPLETE' || screen === 'VICTORY_FINALE') && (
        <VictoryBanner
          level={activeLevel}
          score={lastClearSummary.score}
          gifts={lastClearSummary.gifts}
          stars={lastClearSummary.stars}
          isFinale={screen === 'VICTORY_FINALE'}
          onNextLevel={() => startLevel(Math.min(15, activeLevelId + 1))}
          onOpenAwards={() => setShowAwards(true)}
          onReplay={() => startLevel(activeLevelId)}
        />
      )}

      {/* 15 LEVELS SELECTOR */}
      {showLevelSelect && (
        <LevelSelectModal
          save={save}
          currentLevelId={activeLevelId}
          onSelect={startLevel}
          onClose={() => setShowLevelSelect(false)}
        />
      )}

      {/* BADGES & CERTIFICATE */}
      {showAwards && (
        <AwardsModal
          save={save}
          onUpdateName={updatePlayerName}
          onClose={() => setShowAwards(false)}
        />
      )}

      {/* 120-SECOND ENGLISH VOICE INTRO VIDEO & INSTRUCTIONS PAGE */}
      {introModal && (
        <IntroVideoModal
          initialTab={introModal}
          onStartGame={() => {
            setIntroModal(null);
            startLevel(save.lastPlayedLevel || 1);
          }}
          onClose={() => setIntroModal(null)}
        />
      )}

      {/* QR SCAN & SHARE MODAL */}
      {showQrModal && (
        <QrScanModal
          save={save}
          activeLevelId={activeLevelId}
          initialTab="scan"
          onOpenLevel={(lvl) => {
            setShowQrModal(false);
            if (lvl <= save.unlockedLevel) {
              startLevel(lvl);
            } else {
              setShowLevelSelect(true);
            }
          }}
          onClose={() => setShowQrModal(false)}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
