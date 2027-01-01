import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, Square } from 'chess.js';
import {
  BookOpen,
  Bot,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crown,
  Dumbbell,
  FlipVertical2,
  Lightbulb,
  Menu,
  Palette,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  getPositionBook,
  normalizeFen,
  VARIATIONS,
  Variation,
} from './data/repertoire';
import {
  BOARD_THEMES,
  BoardArrow,
  BoardThemeId,
  ChessBoard,
} from './components/ChessBoard';
import { EvalBar } from './components/EvalBar';
import { MasteryMap, RepertoireSidebar } from './components/RepertoireSidebar';
import { AppMode, CoachPanel, DrillStats } from './components/CoachPanel';
import { EngineState, StockfishEngine } from './utils/stockfish';
import { sound } from './utils/sound';

const MASTERY_STORAGE_KEY = 'london-academy-mastery-v1';
const THEME_STORAGE_KEY = 'london-academy-board-theme-v1';

function loadMastery(): MasteryMap {
  try {
    const raw = localStorage.getItem(MASTERY_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as MasteryMap) : {};
  } catch {
    return {};
  }
}

function loadTheme(): BoardThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY) as BoardThemeId | null;
    if (raw && raw in BOARD_THEMES) return raw;
  } catch {
    // ignore
  }
  return 'walnut';
}

const INITIAL_DRILL_STATS: DrillStats = {
  correct: 0,
  mistakes: 0,
  streak: 0,
  completed: false,
  lastMessage: null,
  lastMessageType: 'neutral',
};

export default function App() {
  const [mode, setMode] = useState<AppMode>('learn');
  const [selectedVariation, setSelectedVariation] = useState<Variation>(VARIATIONS[0]);
  const [currentPly, setCurrentPly] = useState<number>(0);

  // Free move history used in Explorer & Play vs Stockfish
  const [customHistory, setCustomHistory] = useState<string[]>([]);
  const [customPly, setCustomPly] = useState<number>(0);

  // UI & Preferences
  const [flipped, setFlipped] = useState<boolean>(false);
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [themeId, setThemeId] = useState<BoardThemeId>(loadTheme);
  const [showThemeMenu, setShowThemeMenu] = useState<boolean>(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);

  // Drill state
  const [drillStats, setDrillStats] = useState<DrillStats>(INITIAL_DRILL_STATS);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [feedback, setFeedback] = useState<{ type: 'correct' | 'wrong'; square: string } | null>(
    null
  );
  const [mastery, setMastery] = useState<MasteryMap>(loadMastery);

  // Stockfish engine state
  const engineRef = useRef<StockfishEngine | null>(null);
  const [engineEnabled, setEngineEnabled] = useState<boolean>(true);
  const [engineState, setEngineState] = useState<EngineState>({
    status: 'loading',
    depth: 0,
    lines: [],
  });
  const [botElo, setBotElo] = useState<number>(1500);
  const [botThinking, setBotThinking] = useState<boolean>(false);

  const book = useMemo(() => getPositionBook(), []);

  // Initialize Stockfish 17.1 Web Worker once
  useEffect(() => {
    const sf = new StockfishEngine();
    engineRef.current = sf;
    const unsub = sf.subscribe((next) => setEngineState(next));
    return () => {
      unsub();
      sf.destroy();
      engineRef.current = null;
    };
  }, []);

  // Sync sound engine preference
  useEffect(() => {
    sound.enabled = soundOn;
  }, [soundOn]);

  // Persist mastery & board theme
  useEffect(() => {
    try {
      localStorage.setItem(MASTERY_STORAGE_KEY, JSON.stringify(mastery));
    } catch {
      // ignore
    }
  }, [mastery]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeId);
    } catch {
      // ignore
    }
  }, [themeId]);

  // Compute current Chess state, FEN, and lastMove from active mode & ply
  const { chess, fen, lastMove, activeHistorySan } = useMemo(() => {
    const c = new Chess();
    const movesList =
      mode === 'learn' || mode === 'drill'
        ? selectedVariation.moves.map((m) => m.san)
        : customHistory;
    const targetPly = mode === 'learn' || mode === 'drill' ? currentPly : customPly;

    let last: { from: string; to: string } | null = null;
    for (let i = 0; i < Math.min(targetPly, movesList.length); i++) {
      const m = c.move(movesList[i]);
      if (!m) break;
      last = { from: m.from, to: m.to };
    }
    return {
      chess: c,
      fen: c.fen(),
      lastMove: last,
      activeHistorySan: movesList.slice(0, targetPly),
    };
  }, [mode, selectedVariation, currentPly, customHistory, customPly]);

  // Game status in Play mode
  const gameStatusText = useMemo(() => {
    if (mode !== 'play') return null;
    if (chess.isCheckmate()) {
      return chess.turn() === 'b'
        ? 'Checkmate! You defeated Stockfish with the London System!'
        : 'Checkmate — Stockfish won this round. Try again!';
    }
    if (chess.isStalemate()) return 'Draw by stalemate.';
    if (chess.isThreefoldRepetition()) return 'Draw by threefold repetition.';
    if (chess.isInsufficientMaterial()) return 'Draw by insufficient material.';
    if (chess.isDraw()) return 'Game drawn.';
    return null;
  }, [mode, chess]);

  // Trigger Stockfish analysis on FEN change (in Learn, Explorer, or when enabled in Drill)
  useEffect(() => {
    const sf = engineRef.current;
    if (!sf) return;

    if (!engineEnabled || mode === 'play') {
      if (mode !== 'play') sf.stop();
      return;
    }

    const timer = window.setTimeout(() => {
      sf.analyzePosition(fen, 15, 3);
    }, 120);

    return () => window.clearTimeout(timer);
  }, [fen, engineEnabled, mode]);

  // Book moves for Explorer mode
  const bookMoves = useMemo(() => {
    return book.get(normalizeFen(fen)) ?? [];
  }, [book, fen]);

  // Helper to play move sound
  const playMoveSound = (captured: boolean, isCheck: boolean) => {
    if (isCheck) sound.check();
    else if (captured) sound.capture();
    else sound.move();
  };

  // Flash visual feedback on a square briefly
  const flashSquare = useCallback((type: 'correct' | 'wrong', square: string) => {
    setFeedback({ type, square });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.square === square && prev?.type === type ? null : prev));
    }, 550);
  }, []);

  // Auto-play Black's response in Drill mode
  useEffect(() => {
    if (mode !== 'drill' || drillStats.completed) return;
    if (currentPly >= selectedVariation.moves.length) return;

    // Odd ply means it's Black's turn (0 = White move 1, 1 = Black move 1, etc.)
    const isBlackTurn = currentPly % 2 === 1;
    if (!isBlackTurn) return;

    const timer = window.setTimeout(() => {
      const nextSan = selectedVariation.moves[currentPly]?.san;
      if (!nextSan) return;
      const c = new Chess(fen);
      const m = c.move(nextSan);
      if (m) {
        playMoveSound(Boolean(m.captured), c.inCheck());
        const nextPly = currentPly + 1;
        setCurrentPly(nextPly);
        setHintLevel(0);

        if (nextPly >= selectedVariation.moves.length) {
          completeDrill();
        }
      }
    }, 420);

    return () => window.clearTimeout(timer);
  }, [mode, currentPly, selectedVariation, fen, drillStats.completed]);

  const completeDrill = useCallback(() => {
    sound.complete();
    setDrillStats((prev) => {
      const total = prev.correct + prev.mistakes;
      const acc = total > 0 ? Math.round((prev.correct / total) * 100) : 100;
      setMastery((mPrev) => {
        const existing = mPrev[selectedVariation.id];
        return {
          ...mPrev,
          [selectedVariation.id]: {
            completedCount: (existing?.completedCount ?? 0) + 1,
            bestAccuracy: Math.max(existing?.bestAccuracy ?? 0, acc),
            lastPracticed: Date.now(),
          },
        };
      });
      return {
        ...prev,
        completed: true,
        lastMessage: 'Variation mastered!',
        lastMessageType: 'correct',
      };
    });
  }, [selectedVariation.id]);

  // Auto-play Stockfish's move as Black in Play mode
  useEffect(() => {
    if (mode !== 'play') return;
    if (chess.isGameOver()) return;
    if (chess.turn() !== 'b') return;

    let cancelled = false;
    setBotThinking(true);

    const runBot = async () => {
      const sf = engineRef.current;
      if (!sf) return;
      const bestUci = await sf.getBestMove(fen, botElo);
      if (cancelled || !bestUci) {
        setBotThinking(false);
        return;
      }

      const c = new Chess(fen);
      const from = bestUci.slice(0, 2);
      const to = bestUci.slice(2, 4);
      const promotion = bestUci.length > 4 ? bestUci[4] : undefined;
      const m = c.move({ from, to, promotion });
      setBotThinking(false);
      if (m) {
        playMoveSound(Boolean(m.captured), c.inCheck());
        setCustomHistory((prev) => [...prev.slice(0, customPly), m.san]);
        setCustomPly((prev) => prev + 1);
      }
    };

    const timer = window.setTimeout(runBot, 260);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [mode, fen, chess, botElo, customPly]);

  // Handle user board move
  const handleBoardMove = useCallback(
    (from: string, to: string, promotion?: string): boolean => {
      const c = new Chess(fen);
      const move = c.move({ from, to, promotion: promotion ?? 'q' });
      if (!move) return false;

      if (mode === 'drill') {
        if (drillStats.completed) return false;
        const expected = selectedVariation.moves[currentPly];
        if (!expected) return false;

        if (move.san === expected.san) {
          sound.correct();
          flashSquare('correct', to);
          const nextPly = currentPly + 1;
          setCurrentPly(nextPly);
          setHintLevel(0);
          setDrillStats((prev) => ({
            ...prev,
            correct: prev.correct + 1,
            streak: prev.streak + 1,
            lastMessage: `Spot on! ${move.san} is the exact London move.`,
            lastMessageType: 'correct',
          }));
          if (nextPly >= selectedVariation.moves.length) {
            completeDrill();
          }
          return true;
        } else {
          sound.wrong();
          flashSquare('wrong', to);
          setDrillStats((prev) => ({
            ...prev,
            mistakes: prev.mistakes + 1,
            streak: 0,
            lastMessage: `${move.san} isn't the London repertoire move here. Try again or tap Show Hint!`,
            lastMessageType: 'wrong',
          }));
          return false;
        }
      }

      if (mode === 'learn') {
        const expected = selectedVariation.moves[currentPly];
        if (expected && move.san === expected.san) {
          playMoveSound(Boolean(move.captured), c.inCheck());
          flashSquare('correct', to);
          setCurrentPly(currentPly + 1);
          return true;
        }
        // If user plays a different move in Learn mode, smoothly transition into Explorer mode!
        playMoveSound(Boolean(move.captured), c.inCheck());
        const base = selectedVariation.moves.slice(0, currentPly).map((m) => m.san);
        setCustomHistory([...base, move.san]);
        setCustomPly(base.length + 1);
        setMode('explorer');
        return true;
      }

      if (mode === 'explorer' || mode === 'play') {
        if (mode === 'play' && (botThinking || chess.turn() !== 'w' || chess.isGameOver())) {
          return false;
        }
        playMoveSound(Boolean(move.captured), c.inCheck());
        setCustomHistory((prev) => [...prev.slice(0, customPly), move.san]);
        setCustomPly((prev) => prev + 1);
        return true;
      }

      return false;
    },
    [
      fen,
      mode,
      drillStats.completed,
      selectedVariation,
      currentPly,
      flashSquare,
      completeDrill,
      botThinking,
      chess,
      customPly,
    ]
  );

  const handlePlaySan = useCallback(
    (san: string) => {
      const c = new Chess(fen);
      const m = c.move(san);
      if (!m) return;
      handleBoardMove(m.from, m.to, m.promotion);
    },
    [fen, handleBoardMove]
  );

  const handlePlayUci = useCallback(
    (uci: string) => {
      if (uci.length < 4) return;
      handleBoardMove(uci.slice(0, 2), uci.slice(2, 4), uci.length > 4 ? uci[4] : undefined);
    },
    [handleBoardMove]
  );

  const handleSelectVariation = useCallback((v: Variation) => {
    setSelectedVariation(v);
    setCurrentPly(0);
    setDrillStats(INITIAL_DRILL_STATS);
    setHintLevel(0);
    setMobileDrawerOpen(false);
    if (mode === 'explorer' || mode === 'play') {
      setMode('learn');
    }
  }, [mode]);

  const handleSwitchMode = useCallback(
    (nextMode: AppMode) => {
      setHintLevel(0);
      setBotThinking(false);
      if (nextMode === 'drill') {
        setCurrentPly(0);
        setDrillStats(INITIAL_DRILL_STATS);
      } else if (nextMode === 'explorer' || nextMode === 'play') {
        // Carry over current position smoothly!
        const currentMoves =
          mode === 'learn' || mode === 'drill'
            ? selectedVariation.moves.slice(0, currentPly).map((m) => m.san)
            : customHistory.slice(0, customPly);
        setCustomHistory(currentMoves);
        setCustomPly(currentMoves.length);
      }
      setMode(nextMode);
    },
    [mode, selectedVariation, currentPly, customHistory, customPly]
  );

  const handleStartRandomDrill = useCallback(() => {
    const unmastered = VARIATIONS.filter((v) => (mastery[v.id]?.bestAccuracy ?? 0) < 85);
    const pool = unmastered.length > 0 ? unmastered : VARIATIONS;
    const next = pool.find((v) => v.id !== selectedVariation.id) ?? pool[0];
    setSelectedVariation(next);
    setCurrentPly(0);
    setDrillStats(INITIAL_DRILL_STATS);
    setHintLevel(0);
    setMode('drill');
    setMobileDrawerOpen(false);
  }, [mastery, selectedVariation.id]);

  const handleNextVariation = useCallback(() => {
    const idx = VARIATIONS.findIndex((v) => v.id === selectedVariation.id);
    const next = VARIATIONS[(idx + 1) % VARIATIONS.length];
    setSelectedVariation(next);
    setCurrentPly(0);
    setDrillStats(INITIAL_DRILL_STATS);
    setHintLevel(0);
  }, [selectedVariation.id]);

  const handleRequestHint = useCallback(() => {
    if (mode !== 'drill' || drillStats.completed) return;
    const expected = selectedVariation.moves[currentPly];
    if (!expected) return;
    const nextLevel = hintLevel === 0 ? 1 : 2;
    setHintLevel(nextLevel);
    setDrillStats((prev) => ({
      ...prev,
      lastMessage:
        nextLevel === 1
          ? `Hint: Look at the highlighted piece on the board!`
          : `Solution: Play ${expected.san} (${expected.keyIdea ?? 'repertoire move'}).`,
      lastMessageType: 'hint',
    }));
  }, [mode, drillStats.completed, selectedVariation, currentPly, hintLevel]);

  const maxPly =
    mode === 'learn' || mode === 'drill' ? selectedVariation.moves.length : customHistory.length;
  const activePly = mode === 'learn' || mode === 'drill' ? currentPly : customPly;

  const jumpToPly = useCallback(
    (ply: number) => {
      const clamped = Math.max(0, Math.min(maxPly, ply));
      if (mode === 'learn' || mode === 'drill') {
        setCurrentPly(clamped);
        setHintLevel(0);
      } else {
        setCustomPly(clamped);
      }
    },
    [maxPly, mode]
  );

  // Keyboard shortcuts for desktop/laptop users
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' && mode !== 'drill' && mode !== 'play') {
        jumpToPly(activePly + 1);
      } else if (e.key === 'ArrowLeft' && mode !== 'play') {
        jumpToPly(activePly - 1);
      } else if (e.key === 'Home' && mode !== 'play') {
        jumpToPly(0);
      } else if (e.key === 'End' && mode !== 'drill' && mode !== 'play') {
        jumpToPly(maxPly);
      } else if (e.key === 'f' || e.key === 'F') {
        setFlipped((f) => !f);
      } else if ((e.key === 'h' || e.key === 'H') && mode === 'drill') {
        handleRequestHint();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePly, maxPly, mode, jumpToPly, handleRequestHint]);

  // Compute board arrows & hint square
  const { boardArrows, hintSquare } = useMemo(() => {
    const arrows: BoardArrow[] = [];
    let hSq: string | null = null;

    // 1. Learn mode: show variation commentary arrows + subtle green arrow for next move
    if (mode === 'learn') {
      const prevMove = currentPly > 0 ? selectedVariation.moves[currentPly - 1] : null;
      if (prevMove?.arrows) {
        for (const [from, to, color] of prevMove.arrows) {
          arrows.push({ from, to, color });
        }
      }
      const nextMove = selectedVariation.moves[currentPly];
      if (nextMove) {
        const temp = new Chess(fen);
        const m = temp.move(nextMove.san);
        if (m) {
          arrows.push({ from: m.from, to: m.to, color: 'green' });
        }
      }
    }

    // 2. Drill mode hints
    if (mode === 'drill' && hintLevel > 0 && !drillStats.completed) {
      const expected = selectedVariation.moves[currentPly];
      if (expected) {
        const temp = new Chess(fen);
        const m = temp.move(expected.san);
        if (m) {
          hSq = m.from;
          if (hintLevel === 2) {
            arrows.push({ from: m.from, to: m.to, color: 'green' });
          }
        }
      }
    }

    // 3. Stockfish top move arrow (Explorer & Learn when enabled)
    if (
      engineEnabled &&
      (mode === 'explorer' || mode === 'learn') &&
      engineState.lines[0]?.bestMoveFrom &&
      engineState.lines[0]?.bestMoveTo
    ) {
      const sfFrom = engineState.lines[0].bestMoveFrom;
      const sfTo = engineState.lines[0].bestMoveTo;
      const duplicate = arrows.some((a) => a.from === sfFrom && a.to === sfTo);
      if (!duplicate) {
        arrows.push({ from: sfFrom, to: sfTo, color: 'sky', dashed: true });
      }
    }

    return { boardArrows: arrows, hintSquare: hSq };
  }, [mode, currentPly, selectedVariation, fen, hintLevel, drillStats.completed, engineEnabled, engineState.lines]);

  const topEngineLine = engineState.lines[0];

  const MODE_TABS: { id: AppMode; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    { id: 'learn', label: 'Learn Lines', shortLabel: 'Learn', icon: <BookOpen className="h-3.5 w-3.5" /> },
    { id: 'drill', label: 'Drill Moves', shortLabel: 'Drill', icon: <Dumbbell className="h-3.5 w-3.5" /> },
    { id: 'explorer', label: 'Explorer', shortLabel: 'Explore', icon: <Compass className="h-3.5 w-3.5" /> },
    { id: 'play', label: 'Play Stockfish', shortLabel: 'Play SF', icon: <Bot className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#0c0f14] text-slate-100">
      {/* Top Studio Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0e1219]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-5">
          {/* Left: Mobile drawer trigger + Brand */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-4 w-4 text-amber-400" />
              <span>Lines</span>
            </button>

            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 shadow-md shadow-amber-500/20">
                <Crown className="h-4.5 w-4.5" />
              </div>
              <div className="leading-tight">
                <h1 className="font-serif-display text-base font-bold tracking-tight text-white sm:text-lg">
                  London System
                </h1>
                <p className="hidden text-[10px] font-medium uppercase tracking-widest text-amber-400/90 sm:block">
                  Academy · Stockfish 17.1
                </p>
              </div>
            </div>
          </div>

          {/* Center: Mode Switcher (Desktop) */}
          <nav className="hidden items-center gap-1 rounded-xl border border-slate-800/90 bg-slate-900/90 p-1 md:flex">
            {MODE_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleSwitchMode(tab.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  mode === tab.id
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>

          {/* Right: Utility Controls */}
          <div className="flex items-center gap-1.5">
            {/* Board Theme Selector */}
            <div className="relative">
              <button
                onClick={() => setShowThemeMenu((s) => !s)}
                title="Board theme"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 transition hover:border-slate-700 hover:text-white"
              >
                <Palette className="h-4 w-4" />
              </button>
              {showThemeMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowThemeMenu(false)}
                  />
                  <div className="absolute right-0 top-10 z-50 w-44 rounded-xl border border-slate-700 bg-[#151b26] p-1.5 shadow-2xl">
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Board Theme
                    </div>
                    {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((id) => {
                      const t = BOARD_THEMES[id];
                      return (
                        <button
                          key={id}
                          onClick={() => {
                            setThemeId(id);
                            setShowThemeMenu(false);
                          }}
                          className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition ${
                            themeId === id
                              ? 'bg-amber-500/20 font-semibold text-amber-200'
                              : 'text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <span className="flex h-4 w-4 overflow-hidden rounded-sm border border-slate-600">
                            <span className="h-full w-1/2" style={{ background: t.light }} />
                            <span className="h-full w-1/2" style={{ background: t.dark }} />
                          </span>
                          <span>{t.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <button
              onClick={() => setSoundOn((s) => !s)}
              title={soundOn ? 'Mute sounds' : 'Enable sounds'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 transition hover:border-slate-700 hover:text-white"
            >
              {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-slate-500" />}
            </button>

            <button
              onClick={() => setFlipped((f) => !f)}
              title="Flip board (F)"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 transition hover:border-slate-700 hover:text-white"
            >
              <FlipVertical2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile Mode Switcher */}
        <div className="border-t border-slate-800/70 px-3 py-1.5 md:hidden">
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-900/90 p-1">
            {MODE_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleSwitchMode(tab.id)}
                className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                  mode === tab.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.icon}
                <span>{tab.shortLabel}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Responsive Workspace */}
      <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col lg:grid lg:grid-cols-[290px_minmax(0,1fr)_370px] xl:grid-cols-[310px_minmax(0,1fr)_400px]">
        {/* Left Sidebar (Desktop) */}
        <aside className="hidden border-r border-slate-800/80 lg:block lg:h-[calc(100vh-3.5rem)] lg:sticky lg:top-14">
          <RepertoireSidebar
            selectedVariationId={selectedVariation.id}
            mastery={mastery}
            onSelectVariation={handleSelectVariation}
            onStartRandomDrill={handleStartRandomDrill}
          />
        </aside>

        {/* Center Board Stage */}
        <section className="flex flex-col items-center justify-start px-3 py-3 sm:px-5 sm:py-4 lg:justify-center lg:px-6">
          <div className="w-full max-w-[540px] lg:max-w-[580px] xl:max-w-[620px]">
            {/* Mobile Horizontal Eval Bar */}
            <div className="mb-2.5 lg:hidden">
              <EvalBar
                topLine={topEngineLine}
                flipped={flipped}
                orientation="horizontal"
                enabled={engineEnabled && mode !== 'play'}
              />
            </div>

            {/* Board + Desktop Vertical Eval Bar */}
            <div className="flex items-stretch gap-2.5">
              <div className="hidden lg:block">
                <EvalBar
                  topLine={topEngineLine}
                  flipped={flipped}
                  orientation="vertical"
                  enabled={engineEnabled && mode !== 'play'}
                />
              </div>

              <div className="flex-1">
                <ChessBoard
                  fen={fen}
                  flipped={flipped}
                  themeId={themeId}
                  interactive={mode !== 'play' || (!botThinking && !chess.isGameOver())}
                  allowedColor={mode === 'drill' || mode === 'play' ? 'w' : 'both'}
                  lastMove={lastMove}
                  arrows={boardArrows}
                  hintSquare={hintSquare}
                  feedback={feedback}
                  onMove={handleBoardMove}
                />
              </div>
            </div>

            {/* Compact Playback & Board Control Bar */}
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-slate-800/90 bg-[#131822] px-2.5 py-2 shadow-md">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => jumpToPly(0)}
                  disabled={activePly === 0 || mode === 'play'}
                  title="Start position (Home)"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition hover:bg-slate-800 disabled:opacity-30"
                >
                  <ChevronFirst className="h-4 w-4" />
                </button>
                <button
                  onClick={() => jumpToPly(activePly - 1)}
                  disabled={activePly === 0 || mode === 'play'}
                  title="Previous move (Left Arrow)"
                  className="flex h-8 w-9 items-center justify-center rounded-lg bg-slate-800/70 text-slate-200 transition hover:bg-slate-700 disabled:opacity-30"
                >
                  <ChevronLeft className="h-4.5 w-4.5" />
                </button>
                <button
                  onClick={() => jumpToPly(activePly + 1)}
                  disabled={activePly >= maxPly || mode === 'drill' || mode === 'play'}
                  title="Next move (Right Arrow)"
                  className="flex h-8 w-9 items-center justify-center rounded-lg bg-slate-800/70 text-slate-200 transition hover:bg-slate-700 disabled:opacity-30"
                >
                  <ChevronRight className="h-4.5 w-4.5" />
                </button>
                <button
                  onClick={() => jumpToPly(maxPly)}
                  disabled={activePly >= maxPly || mode === 'drill' || mode === 'play'}
                  title="End of line (End)"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition hover:bg-slate-800 disabled:opacity-30"
                >
                  <ChevronLast className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {mode === 'drill' && !drillStats.completed && (
                  <button
                    onClick={handleRequestHint}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/12 px-2.5 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/22"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>Hint</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    if (mode === 'drill') {
                      setCurrentPly(0);
                      setDrillStats(INITIAL_DRILL_STATS);
                      setHintLevel(0);
                    } else if (mode === 'play' || mode === 'explorer') {
                      setCustomHistory([]);
                      setCustomPly(0);
                    } else {
                      setCurrentPly(0);
                    }
                  }}
                  title="Reset board"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-800/70 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Right Coach & Stockfish Panel */}
        <aside className="border-t border-slate-800/80 px-3 pb-6 pt-2 sm:px-5 lg:h-[calc(100vh-3.5rem)] lg:sticky lg:top-14 lg:border-l lg:border-t-0 lg:p-4">
          <CoachPanel
            mode={mode}
            variation={selectedVariation}
            currentPly={activePly}
            historySan={activeHistorySan}
            bookMoves={bookMoves}
            engineEnabled={engineEnabled}
            engineState={engineState}
            drillStats={drillStats}
            botElo={botElo}
            botThinking={botThinking}
            gameStatusText={gameStatusText}
            onToggleEngine={() => setEngineEnabled((e) => !e)}
            onJumpToPly={jumpToPly}
            onPlaySan={handlePlaySan}
            onPlayUci={handlePlayUci}
            onSetBotElo={setBotElo}
            onStartPlayFromHere={() => handleSwitchMode('play')}
            onRestartDrill={() => {
              setCurrentPly(0);
              setDrillStats(INITIAL_DRILL_STATS);
              setHintLevel(0);
            }}
            onNextVariation={handleNextVariation}
            onRequestHint={handleRequestHint}
          />
        </aside>
      </main>

      {/* Mobile Repertoire Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative z-10 flex h-full w-[86vw] max-w-sm flex-col border-r border-slate-800 bg-[#11151d] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-amber-400" />
                <span className="font-serif-display text-base font-bold text-white">
                  London Variations ({VARIATIONS.length})
                </span>
              </div>
              <button
                onClick={() => setMobileDrawerOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <RepertoireSidebar
                selectedVariationId={selectedVariation.id}
                mastery={mastery}
                onSelectVariation={handleSelectVariation}
                onStartRandomDrill={handleStartRandomDrill}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
