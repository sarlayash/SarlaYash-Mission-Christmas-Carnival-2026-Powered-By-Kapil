import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Gamepad2,
  Gift,
  HelpCircle,
  Home,
  LogOut,
  Map,
  Music,
  Pause,
  Play,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AwardsModal } from './components/AwardsModal';
import { BonusWheelModal } from './components/BonusWheelModal';
import { DsaActivityModal } from './components/DsaActivityModal';
import { HomeSkyAnimation } from './components/HomeSkyAnimation';
import { IntroVideoModal } from './components/IntroVideoModal';
import { LevelQuizModal } from './components/LevelQuizModal';
import { LevelSelectModal } from './components/LevelSelectModal';
import { MobileControls } from './components/MobileControls';
import { PhaserCanvas } from './components/PhaserCanvas';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { HomeQrCard, QrScanModal } from './components/QrScanModal';
import { VictoryBanner } from './components/VictoryBanner';
import { generateCertificateCode, normalizePlayerName } from './data/badges';
import { WheelPrize } from './data/levelTrivia';
import { getLevelById } from './data/levels';
import { audioEngine } from './game/audio';
import { gameBridge } from './game/PhaserGameBridge';
import { useGoogleAuth } from './hooks/useGoogleAuth';
import { GameScreen, HudSnapshot, SaveState } from './types/game';
import {
  clearSaveState,
  createDefaultSaveState,
  getAvailableWheelSpins,
  loadCloudSave,
  loadSaveState,
  persistSaveState,
  recordBonusWheelSpin,
  recordLevelCompletion,
  recordTriviaCompletion,
} from './utils/storage';

const INITIAL_HUD: HudSnapshot = {
  levelId: 1,
  giftsCollected: 0,
  giftsTotal: 10,
  giftsRequired: 3,
  score: 0,
  greetingsCount: 0,
  elapsedSec: 0,
  dsaUnlocked: false,
  dsaSolved: false,
  nearbyPrompt: null,
  toastText: null,
  playerState: 'idle',
};

const GoogleIcon = () => (
  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

export default function App() {
  const { user, loading: authLoading, signingIn, error: authError, signInWithGoogle, logOff, clearError } =
    useGoogleAuth();

  const [save, setSave] = useState<SaveState>(() => createDefaultSaveState());
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [activeLevelId, setActiveLevelId] = useState<number>(1);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [showLevelSelect, setShowLevelSelect] = useState(false);
  const [showAwards, setShowAwards] = useState(false);
  const [showQuiz, setShowQuiz] = useState<'in_game' | 'post_clear' | null>(null);
  const [showWheel, setShowWheel] = useState(false);
  const [introModal, setIntroModal] = useState<'video' | 'instructions' | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [pendingDeepLinkLevel, setPendingDeepLinkLevel] = useState<number | null>(null);
  const [lastClearSummary, setLastClearSummary] = useState<{
    score: number;
    gifts: number;
    stars: number;
  }>({ score: 0, gifts: 0, stars: 3 });

  const hudRef = useRef<HudSnapshot>(INITIAL_HUD);
  const activeLevelIdRef = useRef<number>(1);
  const userRef = useRef(user);
  hudRef.current = hud;
  activeLevelIdRef.current = activeLevelId;
  userRef.current = user;

  // Load verified Google player's local + Firestore cloud save whenever auth user changes
  useEffect(() => {
    let active = true;
    if (!user) {
      setSave(createDefaultSaveState());
      setScreen('TITLE_MENU');
      setShowLevelSelect(false);
      setShowAwards(false);
      setShowQuiz(null);
      setShowWheel(false);
      return;
    }

    const immediate = loadSaveState(user.uid, user.email ?? undefined, user.displayName ?? undefined);
    setSave(immediate);
    setActiveLevelId(immediate.lastPlayedLevel || 1);

    void loadCloudSave(user.uid, user.email ?? undefined, user.displayName ?? undefined).then((merged) => {
      if (!active) return;
      setSave(merged);
      setActiveLevelId(merged.lastPlayedLevel || 1);
    });

    return () => {
      active = false;
    };
  }, [user]);

  // Read optional QR ?level= deep link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawLevel = params.get('level');
    if (rawLevel) {
      const parsed = parseInt(rawLevel, 10);
      if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 15) {
        setPendingDeepLinkLevel(parsed);
      }
    }
  }, []);

  // Apply deep link once verified Google user is signed in
  useEffect(() => {
    if (!user || pendingDeepLinkLevel === null) return;
    const lvl = pendingDeepLinkLevel;
    setPendingDeepLinkLevel(null);
    if (lvl <= save.unlockedLevel) {
      setActiveLevelId(lvl);
      setScreen('PLAYING');
      gameBridge.loadLevel(lvl);
    } else {
      setShowLevelSelect(true);
    }
  }, [user, pendingDeepLinkLevel, save.unlockedLevel]);

  const activeLevel = useMemo(() => getLevelById(activeLevelId), [activeLevelId]);
  const completedCount = useMemo(
    () => Object.values(save.completedLevels).filter((l) => l.completed).length,
    [save.completedLevels]
  );
  const spinsAvailable = useMemo(() => getAvailableWheelSpins(save), [save]);
  const triviaAnswered = useMemo(
    () => (save.completedTriviaLevels ?? []).includes(activeLevelId),
    [save.completedTriviaLevels, activeLevelId]
  );

  // Sync audio preferences
  useEffect(() => {
    audioEngine.setSoundEnabled(save.soundEnabled);
    audioEngine.setMusicEnabled(save.musicEnabled);
  }, [save.soundEnabled, save.musicEnabled]);

  // Pause Phaser scene while overlays, quiz, wheel, or title menu are open
  useEffect(() => {
    const isPlaying =
      Boolean(user) &&
      screen === 'PLAYING' &&
      !showLevelSelect &&
      !showAwards &&
      !showQuiz &&
      !showWheel &&
      !introModal &&
      !showQrModal;
    gameBridge.paused = !isPlaying;
    if (!isPlaying) {
      gameBridge.resetInput();
    } else if (document.activeElement instanceof HTMLButtonElement) {
      document.activeElement.blur();
    }
  }, [user, screen, showLevelSelect, showAwards, showQuiz, showWheel, introModal, showQrModal]);

  const requireGoogleSignIn = useCallback(async (): Promise<boolean> => {
    if (user) return true;
    const signedUser = await signInWithGoogle();
    return Boolean(signedUser);
  }, [user, signInWithGoogle]);

  const finalizeLevel = useCallback(
    (levelId: number, dsaBonus = 0, openQuizAfter = true) => {
      const level = getLevelById(levelId);
      const currentHud = hudRef.current;
      const totalLevelScore = currentHud.score + dsaBonus;
      const stars =
        currentHud.giftsCollected >= level.requiredGifts + 2
          ? 3
          : currentHud.giftsCollected >= level.requiredGifts
            ? 2
            : 1;
      setLastClearSummary({
        score: totalLevelScore,
        gifts: currentHud.giftsCollected,
        stars,
      });
      setSave((prev) =>
        recordLevelCompletion(
          prev,
          levelId,
          totalLevelScore,
          currentHud.giftsCollected,
          currentHud.greetingsCount,
          currentHud.elapsedSec,
          stars
        )
      );
      audioEngine.playSuccess();
      if (openQuizAfter) {
        setScreen('PLAYING');
        setShowQuiz('post_clear');
      } else {
        setScreen(level.isFinale ? 'VICTORY_FINALE' : 'LEVEL_COMPLETE');
      }
    },
    []
  );

  // Register bridge listeners once — skip redundant React re-renders when HUD is unchanged
  useEffect(() => {
    gameBridge.registerListeners({
      onHudUpdate: (snapshot) => {
        setHud((prev) => {
          if (
            prev.levelId === snapshot.levelId &&
            prev.giftsCollected === snapshot.giftsCollected &&
            prev.giftsTotal === snapshot.giftsTotal &&
            prev.giftsRequired === snapshot.giftsRequired &&
            prev.score === snapshot.score &&
            prev.greetingsCount === snapshot.greetingsCount &&
            prev.dsaUnlocked === snapshot.dsaUnlocked &&
            prev.dsaSolved === snapshot.dsaSolved &&
            prev.toastText === snapshot.toastText &&
            prev.playerState === snapshot.playerState &&
            prev.nearbyPrompt?.id === snapshot.nearbyPrompt?.id &&
            prev.nearbyPrompt?.label === snapshot.nearbyPrompt?.label &&
            prev.guideTarget?.direction === snapshot.guideTarget?.direction &&
            prev.guideTarget?.label === snapshot.guideTarget?.label &&
            prev.guideTarget?.ready === snapshot.guideTarget?.ready
          ) {
            return prev;
          }
          return snapshot;
        });
      },
      onOpenDsaStation: () => {
        if (userRef.current) setScreen('DSA_ACTIVITY');
      },
      onRequestSleighLaunch: () => {
        if (userRef.current) finalizeLevel(activeLevelIdRef.current, 200, true);
      },
    });
  }, [finalizeLevel]);

  const startLevel = async (levelId: number) => {
    audioEngine.unlock();
    if (document.activeElement instanceof HTMLButtonElement) {
      document.activeElement.blur();
    }
    const ok = await requireGoogleSignIn();
    if (!ok) return;
    const clamped = Math.max(1, Math.min(save.unlockedLevel, levelId));
    setActiveLevelId(clamped);
    setShowLevelSelect(false);
    setShowAwards(false);
    setShowQuiz(null);
    setShowWheel(false);
    setScreen('PLAYING');
    gameBridge.paused = false;
    gameBridge.loadLevel(clamped);
    setSave((prev) => {
      const next = { ...prev, lastPlayedLevel: clamped };
      persistSaveState(next);
      return next;
    });
  };

  const handleDsaSolved = (bonusScore: number) => {
    gameBridge.markDsaSolved();
    finalizeLevel(activeLevelId, bonusScore, true);
  };

  const handleTriviaAnswered = (levelId: number) => {
    setSave((prev) => recordTriviaCompletion(prev, levelId));
  };

  const handleWheelSpinWon = (prize: WheelPrize) => {
    setSave((prev) => recordBonusWheelSpin(prev, `${prize.label} (${prize.shortLabel})`, prize.points));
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

  const handleLogOff = async () => {
    gameBridge.paused = true;
    gameBridge.resetInput();
    await logOff();
    setActiveLevelId(1);
    setScreen('TITLE_MENU');
    gameBridge.loadLevel(1);
  };

  const handleResetProgress = () => {
    const fresh = clearSaveState(user?.uid, user?.email ?? undefined, user?.displayName ?? undefined);
    setSave(fresh);
    setActiveLevelId(1);
    setScreen('TITLE_MENU');
    gameBridge.loadLevel(1);
  };

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#071614] text-[#FAF6EE]"
      onClick={(e) => {
        // Keep keyboard controls active after clicking HUD buttons
        const target = e.target as HTMLElement | null;
        if (target?.closest('button') && screen === 'PLAYING') {
          (target.closest('button') as HTMLButtonElement).blur();
        }
      }}
    >
      {/* Live Phaser Village World */}
      <PhaserCanvas levelId={activeLevelId} />

      {/* TITLE MENU (strictly Google Sign-In gated for gameplay!) */}
      {screen === 'TITLE_MENU' && (
        <div className="fixed inset-0 z-30 flex flex-col justify-between overflow-y-auto">
          <img
            src={`${import.meta.env.BASE_URL}src/assets/images/carnival_village_bg_1798042483524.jpg`}
            alt="SarlaYash Mission Christmas Carnival 2026 snowy village"
            referrerPolicy="no-referrer"
            className="animate-home-zoom pointer-events-none fixed inset-0 h-full w-full object-cover"
          />
          <div className="pointer-events-none fixed inset-0 bg-gradient-to-t from-[#071614]/92 via-[#071614]/45 to-[#071614]/38" />
          {/* Live snowfall, aurora shimmer, twinkling stars & flying Santa reindeer sleigh */}
          <HomeSkyAnimation />

          {/* Top Bar */}
          <header className="relative z-10 flex items-center justify-between gap-4 px-5 py-4 sm:px-10 sm:py-5">
            <span className="font-display text-lg font-semibold tracking-tight text-[#FAF6EE] whitespace-nowrap shrink-0">
              SarlaYash 2026
            </span>
            <nav className="hidden items-center gap-5 text-sm font-medium text-[#FAF6EE]/85 lg:flex">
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
              {user && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowLevelSelect(true)}
                    className="whitespace-nowrap shrink-0 transition-colors hover:text-[#E6BF6A]"
                  >
                    Levels
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowWheel(true)}
                    className="whitespace-nowrap shrink-0 transition-colors hover:text-[#E6BF6A]"
                  >
                    Bonus Wheel{spinsAvailable > 0 ? ` (${spinsAvailable})` : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAwards(true)}
                    className="whitespace-nowrap shrink-0 transition-colors hover:text-[#E6BF6A]"
                  >
                    Awards
                  </button>
                </>
              )}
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
              {user && (
                <div className="flex items-center gap-2 rounded-full border border-white/20 bg-[#091B18]/80 py-1 pl-1 pr-2.5 backdrop-blur-sm">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName ?? 'Player'}
                      referrerPolicy="no-referrer"
                      className="h-6 w-6 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#D4A853] text-xs font-bold text-[#091B18]">
                      {(user.displayName ?? user.email ?? 'P')[0].toUpperCase()}
                    </span>
                  )}
                  <span className="hidden max-w-[110px] truncate text-xs font-medium text-[#FAF6EE] sm:inline">
                    {user.displayName ?? user.email}
                  </span>
                  <button
                    type="button"
                    onClick={handleLogOff}
                    title="Log Off"
                    className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-medium text-[#E6BF6A] hover:bg-white/20"
                  >
                    <LogOut className="h-3 w-3" />
                    <span className="hidden sm:inline">Log Off</span>
                  </button>
                </div>
              )}
              <PWAInstallButton compact />
            </div>
          </header>

          {/* Hero + Google Sign-In Gate + Home QR Card */}
          <main className="relative z-10 mx-auto flex w-full max-w-6xl items-end justify-between gap-8 px-6 pb-12 sm:px-10 sm:pb-16">
            <div className="flex max-w-2xl flex-col items-start">
              <p className="inline-flex flex-wrap items-center gap-2 text-xs font-medium text-[#E6BF6A]">
                <span>Powered by Kapil</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Google Verified Players Only
                </span>
                {user && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{completedCount}/15 Levels Cleared</span>
                  </>
                )}
              </p>
              <h1 className="mt-3 max-w-2xl font-display text-[clamp(2.3rem,5vw,4.05rem)] font-bold leading-[1.06] text-[#FAF6EE] [text-wrap:balance]">
                SarlaYash Mission Christmas Carnival 2026
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#F4F7FA]/85">
                Explore a living snowy village with Santa, families, elves, and reindeer. Solve 15
                DSA stations, answer level-by-level Christmas Q&As with fun facts, spin the Bonus
                Prize Wheel, and earn verified PNG badges and certificates.
              </p>

              {/* Auth Error Notice */}
              {authError && (
                <div className="mt-4 flex items-start justify-between gap-3 rounded-lg border border-[#DC2626]/70 bg-[#5A1818]/85 px-4 py-2.5 text-xs text-[#FAF6EE]">
                  <span>{authError}</span>
                  <button
                    type="button"
                    onClick={clearError}
                    className="shrink-0 font-semibold text-[#F6D483] underline"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Primary CTAs */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {authLoading ? (
                  <div className="rounded-md border border-white/20 bg-[#091B18]/80 px-5 py-3 text-sm text-[#FAF6EE]/80">
                    Checking Google session…
                  </div>
                ) : !user ? (
                  <>
                    <button
                      type="button"
                      disabled={signingIn}
                      onClick={() => void signInWithGoogle()}
                      className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-md bg-[#FAF6EE] px-6 py-3 text-sm font-semibold text-[#091B18] shadow-lg transition-all hover:bg-[#E6BF6A] disabled:opacity-60"
                    >
                      <GoogleIcon />
                      {signingIn ? 'Opening Google Sign-In…' : 'Sign in with Google to Play'}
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
                      onClick={() => setShowQrModal(true)}
                      className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md border border-white/25 bg-[#091B18]/75 px-5 py-3 text-sm font-medium text-[#FAF6EE] backdrop-blur-sm transition-colors hover:bg-[#133A34]"
                    >
                      <QrCode className="h-4 w-4 text-[#E6BF6A]" />
                      QR Scan
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => void startLevel(save.lastPlayedLevel || 1)}
                      className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md bg-[#D4A853] px-6 py-3 text-sm font-semibold text-[#091B18] transition-colors hover:bg-[#E6BF6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF6EE]"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      {completedCount > 0 ? `Continue Level ${save.lastPlayedLevel}` : 'Start Adventure'}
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
                      onClick={() => setShowWheel(true)}
                      className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md border border-[#E6BF6A]/55 bg-[#7F1D1D]/85 px-4 py-3 text-sm font-medium text-[#FAF6EE] backdrop-blur-sm transition-colors hover:bg-[#991B1B]"
                    >
                      <Gift className="h-4 w-4 text-[#F6D483]" />
                      Bonus Wheel{spinsAvailable > 0 ? ` (${spinsAvailable})` : ''}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAwards(true)}
                      className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md border border-white/25 bg-[#091B18]/75 px-4 py-3 text-sm font-medium text-[#FAF6EE] backdrop-blur-sm transition-colors hover:bg-[#133A34]"
                    >
                      <Award className="h-4 w-4 text-[#E6BF6A]" />
                      Badges
                    </button>
                    <button
                      type="button"
                      onClick={() => setIntroModal('video')}
                      className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md border border-white/25 bg-[#091B18]/75 px-4 py-3 text-sm font-medium text-[#FAF6EE] backdrop-blur-sm transition-colors hover:bg-[#133A34]"
                    >
                      <BookOpen className="h-4 w-4 text-[#E6BF6A]" />
                      Intro
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowQrModal(true)}
                      className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md border border-white/25 bg-[#091B18]/75 px-4 py-3 text-sm font-medium text-[#FAF6EE] backdrop-blur-sm transition-colors hover:bg-[#133A34]"
                    >
                      <QrCode className="h-4 w-4 text-[#E6BF6A]" />
                      QR
                    </button>
                  </>
                )}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/15 pt-4 text-xs text-[#F4F7FA]/75">
                {user ? (
                  <>
                    <span>Signed in: {user.email}</span>
                    <span className="font-mono-num text-[#E6BF6A]">
                      Total Score: {save.totalScore.toLocaleString()}
                    </span>
                    <span className="font-mono-num text-[#68E3B0]">
                      Q&As: {save.completedTriviaLevels?.length ?? 0}/15
                    </span>
                  </>
                ) : (
                  <span>Only genuine Google sign-ins allowed · Progress & certificates sync per account</span>
                )}
              </div>
            </div>

            <HomeQrCard onOpenModal={() => setShowQrModal(true)} />
          </main>
        </div>
      )}

      {/* ACTIVE PLAY HUD */}
      {user && screen !== 'TITLE_MENU' && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 pt-[max(0.75rem,var(--sat))] sm:px-5">
          {/* Left: Level & Live Progress */}
          <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-white/15 bg-[#091B18]/88 px-3 py-2 backdrop-blur-md">
            <div>
              <p className="font-mono-num text-[10px] font-semibold text-[#E6BF6A]">
                L{String(activeLevel.id).padStart(2, '0')} · {activeLevel.district}
              </p>
              <p className="max-w-[120px] truncate font-display text-sm font-semibold text-[#FAF6EE] sm:max-w-[200px]">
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
              <div className="h-1 w-20 overflow-hidden rounded-full bg-white/15 sm:w-28">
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
          <div className="pointer-events-auto flex items-center gap-1 rounded-lg border border-white/15 bg-[#091B18]/88 p-1.5 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setShowQuiz('in_game')}
              aria-label="Open level Q&A and fun fact"
              title="Level Q&A & Fun Fact"
              className="rounded-md p-2 text-[#E6BF6A] hover:bg-white/10"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowWheel(true)}
              aria-label="Open bonus prize wheel"
              title="Bonus Spinning Wheel"
              className="relative hidden rounded-md p-2 text-[#FAF6EE]/85 hover:bg-white/10 hover:text-[#E6BF6A] sm:inline-flex"
            >
              <Gift className="h-4 w-4" />
              {spinsAvailable > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#DC2626] font-mono-num text-[9px] font-bold text-white">
                  {spinsAvailable}
                </span>
              )}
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
              className="hidden rounded-md p-2 text-[#FAF6EE]/85 hover:bg-white/10 hover:text-[#E6BF6A] sm:inline-flex"
            >
              <Award className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleTouchControls}
              aria-label="Toggle on-screen play buttons"
              title="Toggle On-Screen Play Buttons"
              className={`inline-flex cursor-pointer rounded-md p-2 hover:bg-white/10 ${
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
              className={`hidden rounded-md p-2 hover:bg-white/10 md:inline-flex ${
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
            <button
              type="button"
              onClick={() => void handleLogOff()}
              aria-label="Log off"
              title="Log Off"
              className="hidden rounded-md p-2 text-[#F4F7FA]/75 hover:bg-[#5A1818]/70 hover:text-[#F6D483] sm:inline-flex"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>
      )}

      {/* Subtle Toast Notification */}
      {user && screen === 'PLAYING' && hud.toastText && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-20 -translate-x-1/2 rounded-md border border-[#D4A853]/40 bg-[#0B2220]/92 px-4 py-1.5 text-center text-xs font-medium text-[#FAF6EE] whitespace-nowrap max-w-[92vw] truncate">
          {hud.toastText}
        </div>
      )}

      {/* Proximity Interaction Prompt */}
      {user && screen === 'PLAYING' && hud.nearbyPrompt && (
        <div className="fixed bottom-24 left-1/2 z-20 -translate-x-1/2 sm:bottom-8">
          <button
            type="button"
            onClick={() => {
              audioEngine.unlock();
              if (hud.nearbyPrompt?.kind === 'station') {
                setScreen('DSA_ACTIVITY');
              } else if (hud.nearbyPrompt?.kind === 'sleigh') {
                finalizeLevel(activeLevelId, 200, true);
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
      {user && screen === 'PLAYING' && hud.guideTarget && (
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

      {/* Quick Station + Q&A Bar on desktop */}
      {user && screen === 'PLAYING' && !hud.nearbyPrompt && (
        <div className="pointer-events-auto fixed bottom-4 left-1/2 z-20 hidden -translate-x-1/2 flex-col items-center gap-1.5 sm:flex">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setScreen('DSA_ACTIVITY')}
              className="cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md border border-[#E6BF6A]/55 bg-[#0B2220]/92 px-4 py-2 text-xs font-semibold text-[#FAF6EE] backdrop-blur-md transition-colors hover:border-[#E6BF6A] hover:bg-[#133A34]"
            >
              <span className="text-[#E6BF6A]">DSA</span>
              <span>Open {activeLevel.dsa.stationName}</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#E6BF6A]" />
            </button>
            <button
              type="button"
              onClick={() => setShowQuiz('in_game')}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-white/20 bg-[#0B2220]/92 px-3.5 py-2 text-xs font-medium text-[#FAF6EE] backdrop-blur-md transition-colors hover:border-[#E6BF6A]"
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#E6BF6A]" />
              <span>{triviaAnswered ? 'Fun Fact' : 'Level Q&A'}</span>
            </button>
          </div>
          <p className="text-[10px] font-medium text-[#FAF6EE]/72 drop-shadow">
            Use on-screen buttons or ← → Move · Space ×2 Jump · ↓ Drop · E Talk
          </p>
        </div>
      )}

      {/* Mobile Touch Controls */}
      <MobileControls
        visible={
          Boolean(user) &&
          screen === 'PLAYING' &&
          !showLevelSelect &&
          !showAwards &&
          !showQuiz &&
          !showWheel &&
          !introModal &&
          !showQrModal &&
          save.showTouchControls
        }
        canInteract={Boolean(hud.nearbyPrompt)}
      />

      {/* PAUSE MODAL */}
      {user && screen === 'PAUSED' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040E0C]/78 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#0B2220] p-6 text-[#FAF6EE]">
            <h2 className="font-display text-2xl font-semibold">Paused</h2>
            <p className="mt-1 text-xs text-[#F4F7FA]/65">
              Level {activeLevel.id}: {activeLevel.title} · {user.email}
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
                onClick={() => setShowQuiz('in_game')}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-white/15 bg-[#091B18] py-2.5 text-sm font-medium text-[#FAF6EE] hover:bg-[#133A34]"
              >
                <HelpCircle className="h-4 w-4 text-[#E6BF6A]" />
                Level Q&A & Christmas Fun Fact
              </button>
              <button
                type="button"
                onClick={() => setShowWheel(true)}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-white/15 bg-[#091B18] py-2.5 text-sm font-medium text-[#FAF6EE] hover:bg-[#133A34]"
              >
                <Gift className="h-4 w-4 text-[#E6BF6A]" />
                Bonus Prize Wheel ({spinsAvailable} spins)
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
                onClick={() => void startLevel(activeLevelId)}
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
              <button
                type="button"
                onClick={() => void handleLogOff()}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-[#DC2626]/50 bg-[#5A1818]/45 py-2.5 text-sm font-medium text-[#FAF6EE] hover:bg-[#5A1818]/80"
              >
                <LogOut className="h-4 w-4 text-[#F6D483]" />
                Log Off Google Account
              </button>
            </div>
            <div className="mt-4 border-t border-white/10 pt-3 text-center">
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
      {user && screen === 'DSA_ACTIVITY' && (
        <DsaActivityModal
          key={activeLevel.id}
          levelId={activeLevel.id}
          dsa={activeLevel.dsa}
          onSolved={handleDsaSolved}
          onClose={() => setScreen('PLAYING')}
        />
      )}

      {/* LEVEL Q&A & CHRISTMAS FUN FACT MODAL */}
      {user && showQuiz && (
        <LevelQuizModal
          key={`${activeLevel.id}_${showQuiz}`}
          levelId={activeLevel.id}
          levelTitle={activeLevel.title}
          alreadyAnswered={triviaAnswered}
          onAnswered={handleTriviaAnswered}
          continueLabel={showQuiz === 'post_clear' ? 'View Level Results' : 'Back to Village'}
          onContinue={() => {
            const mode = showQuiz;
            setShowQuiz(null);
            if (mode === 'post_clear') {
              setScreen(activeLevel.isFinale ? 'VICTORY_FINALE' : 'LEVEL_COMPLETE');
            }
          }}
        />
      )}

      {/* BONUS PRIZE SPINNING WHEEL MODAL */}
      {user && showWheel && (
        <BonusWheelModal
          spinsAvailable={spinsAvailable}
          pastPrizes={save.bonusPrizes ?? []}
          totalBonusPoints={save.bonusWheelPoints ?? 0}
          onSpinWon={handleWheelSpinWon}
          onClose={() => setShowWheel(false)}
        />
      )}

      {/* LEVEL COMPLETE / GRAND SLEIGH VICTORY */}
      {user && (screen === 'LEVEL_COMPLETE' || screen === 'VICTORY_FINALE') && (
        <VictoryBanner
          level={activeLevel}
          score={lastClearSummary.score}
          gifts={lastClearSummary.gifts}
          stars={lastClearSummary.stars}
          isFinale={screen === 'VICTORY_FINALE'}
          spinsAvailable={spinsAvailable}
          onNextLevel={() => void startLevel(Math.min(15, activeLevelId + 1))}
          onOpenAwards={() => setShowAwards(true)}
          onOpenTrivia={() => setShowQuiz('in_game')}
          onOpenWheel={() => setShowWheel(true)}
          onReplay={() => void startLevel(activeLevelId)}
        />
      )}

      {/* 15 LEVELS SELECTOR */}
      {user && showLevelSelect && (
        <LevelSelectModal
          save={save}
          currentLevelId={activeLevelId}
          onSelect={(lvl) => void startLevel(lvl)}
          onClose={() => setShowLevelSelect(false)}
        />
      )}

      {/* BADGES & CERTIFICATE */}
      {user && showAwards && (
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
            void startLevel(save.lastPlayedLevel || 1);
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
            if (!user) {
              setPendingDeepLinkLevel(lvl);
              void signInWithGoogle();
              return;
            }
            if (lvl <= save.unlockedLevel) {
              void startLevel(lvl);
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
