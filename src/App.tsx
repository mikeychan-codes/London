import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  FlipVertical2,
  Lightbulb,
  Menu,
  Moon,
  Palette,
  RotateCcw,
  Sun,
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
const BOARD_THEME_STORAGE_KEY = 'london-academy-board-theme-v2';
const CARBON_THEME_STORAGE_KEY = 'london-academy-carbon-theme-v1';

type CarbonTheme = 'white' | 'g100';

function loadMastery(): MasteryMap {
  try {
    const raw = localStorage.getItem(MASTERY_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as MasteryMap) : {};
  } catch {
    return {};
  }
}

function loadBoardTheme(): BoardThemeId {
  try {
    const raw = localStorage.getItem(BOARD_THEME_STORAGE_KEY) as BoardThemeId | null;
    if (raw && raw in BOARD_THEMES) return raw;
  } catch {
    // ignore
  }
  return 'carbon';
}

function loadCarbonTheme(): CarbonTheme {
  try {
    const raw = localStorage.getItem(CARBON_THEME_STORAGE_KEY);
    if (raw === 'white' || raw === 'g100') return raw;
  } catch {
    // ignore
  }
  return 'white';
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

  const [customHistory, setCustomHistory] = useState<string[]>([]);
  const [customPly, setCustomPly] = useState<number>(0);

  // Carbon UI Theme (White default / Gray 100 Dark)
  const [carbonTheme, setCarbonTheme] = useState<CarbonTheme>(loadCarbonTheme);
  const [flipped, setFlipped] = useState<boolean>(false);
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [themeId, setThemeId] = useState<BoardThemeId>(loadBoardTheme);
  const [showThemeMenu, setShowThemeMenu] = useState<boolean>(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);

  const [drillStats, setDrillStats] = useState<DrillStats>(INITIAL_DRILL_STATS);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [feedback, setFeedback] = useState<{ type: 'correct' | 'wrong'; square: string } | null>(
    null
  );
  const [mastery, setMastery] = useState<MasteryMap>(loadMastery);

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

  // Apply Carbon theme token attribute to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-carbon-theme', carbonTheme);
    try {
      localStorage.setItem(CARBON_THEME_STORAGE_KEY, carbonTheme);
    } catch {
      // ignore
    }
  }, [carbonTheme]);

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

  useEffect(() => {
    sound.enabled = soundOn;
  }, [soundOn]);

  useEffect(() => {
    try {
      localStorage.setItem(MASTERY_STORAGE_KEY, JSON.stringify(mastery));
    } catch {
      // ignore
    }
  }, [mastery]);

  useEffect(() => {
    try {
      localStorage.setItem(BOARD_THEME_STORAGE_KEY, themeId);
    } catch {
      // ignore
    }
  }, [themeId]);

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

  const gameStatusText = useMemo(() => {
    if (mode !== 'play') return null;
    if (chess.isCheckmate()) {
      return chess.turn() === 'b'
        ? 'Checkmate — you defeated Stockfish with the London System.'
        : 'Checkmate — Stockfish won this game.';
    }
    if (chess.isStalemate()) return 'Draw by stalemate.';
    if (chess.isThreefoldRepetition()) return 'Draw by threefold repetition.';
    if (chess.isInsufficientMaterial()) return 'Draw by insufficient material.';
    if (chess.isDraw()) return 'Game drawn.';
    return null;
  }, [mode, chess]);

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

  const bookMoves = useMemo(() => {
    return book.get(normalizeFen(fen)) ?? [];
  }, [book, fen]);

  const playMoveSound = (captured: boolean, isCheck: boolean) => {
    if (isCheck) sound.check();
    else if (captured) sound.capture();
    else sound.move();
  };

  const flashSquare = useCallback((type: 'correct' | 'wrong', square: string) => {
    setFeedback({ type, square });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.square === square && prev?.type === type ? null : prev));
    }, 550);
  }, []);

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
        lastMessage: 'Variation mastered.',
        lastMessageType: 'correct',
      };
    });
  }, [selectedVariation.id]);

  useEffect(() => {
    if (mode !== 'drill' || drillStats.completed) return;
    if (currentPly >= selectedVariation.moves.length) return;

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
  }, [mode, currentPly, selectedVariation, fen, drillStats.completed, completeDrill]);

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
            lastMessage: `Correct — ${move.san} is the exact London move.`,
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
            lastMessage: `${move.san} is not the repertoire move here. Try again or use Show hint.`,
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

  const handleSelectVariation = useCallback(
    (v: Variation) => {
      setSelectedVariation(v);
      setCurrentPly(0);
      setDrillStats(INITIAL_DRILL_STATS);
      setHintLevel(0);
      setMobileDrawerOpen(false);
      if (mode === 'explorer' || mode === 'play') {
        setMode('learn');
      }
    },
    [mode]
  );

  const handleSwitchMode = useCallback(
    (nextMode: AppMode) => {
      setHintLevel(0);
      setBotThinking(false);
      if (nextMode === 'drill') {
        setCurrentPly(0);
        setDrillStats(INITIAL_DRILL_STATS);
      } else if (nextMode === 'explorer' || nextMode === 'play') {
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
          ? 'Hint: Inspect the highlighted piece on the board.'
          : `Solution: Play ${expected.san}${expected.keyIdea ? ` (${expected.keyIdea})` : ''}.`,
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

  const { boardArrows, hintSquare } = useMemo(() => {
    const arrows: BoardArrow[] = [];
    let hSq: string | null = null;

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
  }, [
    mode,
    currentPly,
    selectedVariation,
    fen,
    hintLevel,
    drillStats.completed,
    engineEnabled,
    engineState.lines,
  ]);

  const topEngineLine = engineState.lines[0];

  const MODE_TABS: { id: AppMode; label: string; shortLabel: string }[] = [
    { id: 'learn', label: 'Learn lines', shortLabel: 'Learn' },
    { id: 'drill', label: 'Drill moves', shortLabel: 'Drill' },
    { id: 'explorer', label: 'Explorer', shortLabel: 'Explore' },
    { id: 'play', label: 'Play Stockfish', shortLabel: 'Play SF' },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[var(--cds-background)] text-[var(--cds-text-primary)]">
      {/* IBM Carbon Dark Masthead: #161616, exact 48px height, 0px radius */}
      <header className="sticky top-0 z-30 border-b border-[#393939] bg-[#161616] text-[#ffffff]">
        <div className="mx-auto flex h-12 max-w-[1584px] items-stretch justify-between">
          {/* Left: Mobile drawer trigger + Carbon Brand Lockup + Desktop Nav Links */}
          <div className="flex items-stretch">
            <button
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open variations menu"
              className="flex h-12 w-12 items-center justify-center text-[#f4f4f4] transition hover:bg-[#262626] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 whitespace-nowrap border-r border-[#393939] px-3 sm:px-4">
              <span className="hidden text-[14px] font-normal tracking-[0.16px] text-[#c6c6c6] sm:inline">
                Chess
              </span>
              <span className="text-[14px] font-semibold tracking-[0.16px] text-[#ffffff]">
                London System
              </span>
              <span className="hidden cds-mono text-[11px] text-[#78a9ff] sm:inline">
                SF 17.1
              </span>
            </div>

            {/* Carbon Horizontal Navigation Links */}
            <nav className="hidden items-stretch md:flex">
              {MODE_TABS.map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => handleSwitchMode(tab.id)}
                    className={`relative flex h-12 items-center px-4 text-[14px] tracking-[0.16px] transition ${
                      active
                        ? 'font-semibold text-[#ffffff] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[#0f62fe]'
                        : 'font-normal text-[#c6c6c6] hover:bg-[#262626] hover:text-[#ffffff]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right: 48px Carbon Utility Actions */}
          <div className="flex items-stretch">
            {/* Board Theme Dropdown */}
            <div className="relative flex">
              <button
                onClick={() => setShowThemeMenu((s) => !s)}
                title="Board theme"
                className="flex h-12 w-12 items-center justify-center text-[#f4f4f4] transition hover:bg-[#262626]"
              >
                <Palette className="h-4.5 w-4.5" />
              </button>
              {showThemeMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowThemeMenu(false)}
                  />
                  <div className="absolute right-0 top-12 z-50 w-52 border border-[var(--cds-border-subtle)] bg-[var(--cds-background)] shadow-[0_2px_6px_rgba(0,0,0,0.3)]">
                    <div className="border-b border-[var(--cds-border-subtle)] bg-[var(--cds-layer-01)] px-4 py-2 cds-caption uppercase text-[var(--cds-text-secondary)]">
                      Board theme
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
                          className={`flex h-10 w-full items-center gap-3 px-4 text-[14px] tracking-[0.16px] transition ${
                            themeId === id
                              ? 'bg-[var(--cds-layer-01)] font-semibold text-[var(--cds-link-primary)] border-l-[3px] border-l-[#0f62fe] pl-[13px]'
                              : 'text-[var(--cds-text-primary)] hover:bg-[var(--cds-layer-hover-01)]'
                          }`}
                        >
                          <span className="flex h-4 w-4 border border-[var(--cds-border-strong)]">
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

            {/* White / Gray 100 Carbon Theme Toggle */}
            <button
              onClick={() => setCarbonTheme((t) => (t === 'white' ? 'g100' : 'white'))}
              title={carbonTheme === 'white' ? 'Switch to Carbon Gray 100 (Dark)' : 'Switch to Carbon White (Light)'}
              className="flex h-12 w-12 items-center justify-center text-[#f4f4f4] transition hover:bg-[#262626]"
            >
              {carbonTheme === 'white' ? <Moon className="h-4.5 w-4.5" /> : <Sun className="h-4.5 w-4.5" />}
            </button>

            <button
              onClick={() => setSoundOn((s) => !s)}
              title={soundOn ? 'Mute sounds' : 'Enable sounds'}
              className="flex h-12 w-12 items-center justify-center text-[#f4f4f4] transition hover:bg-[#262626]"
            >
              {soundOn ? <Volume2 className="h-4.5 w-4.5" /> : <VolumeX className="h-4.5 w-4.5 text-[#8d8d8d]" />}
            </button>

            <button
              onClick={() => setFlipped((f) => !f)}
              title="Flip board (F)"
              className="flex h-12 w-12 items-center justify-center text-[#f4f4f4] transition hover:bg-[#262626]"
            >
              <FlipVertical2 className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Mobile Mode Tabs (Carbon flat bottom-border tabs) */}
        <div className="grid grid-cols-4 border-t border-[#393939] bg-[#161616] md:hidden">
          {MODE_TABS.map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleSwitchMode(tab.id)}
                className={`relative h-10 text-[13px] tracking-[0.16px] transition ${
                  active
                    ? 'font-semibold text-[#ffffff] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[#0f62fe]'
                    : 'font-normal text-[#c6c6c6] hover:text-[#ffffff]'
                }`}
              >
                {tab.shortLabel}
              </button>
            );
          })}
        </div>
      </header>

      {/* Carbon 2x Grid Workspace (Max 1584px) */}
      <main className="mx-auto flex w-full max-w-[1584px] flex-1 flex-col lg:grid lg:grid-cols-[304px_minmax(0,1fr)_384px] xl:grid-cols-[320px_minmax(0,1fr)_416px]">
        {/* Left Sidebar (Desktop) */}
        <aside className="hidden border-r border-[var(--cds-border-subtle)] lg:sticky lg:top-12 lg:block lg:h-[calc(100vh-3rem)]">
          <RepertoireSidebar
            selectedVariationId={selectedVariation.id}
            mastery={mastery}
            onSelectVariation={handleSelectVariation}
            onStartRandomDrill={handleStartRandomDrill}
          />
        </aside>

        {/* Center Board Stage */}
        <section className="flex flex-col items-center justify-start bg-[var(--cds-background)] p-4 sm:p-6 lg:justify-center lg:p-8">
          <div className="w-full max-w-[544px] lg:max-w-[576px] xl:max-w-[608px]">
            {/* Mobile Horizontal Eval Bar */}
            <div className="mb-2 lg:hidden">
              <EvalBar
                topLine={topEngineLine}
                flipped={flipped}
                orientation="horizontal"
                enabled={engineEnabled && mode !== 'play'}
              />
            </div>

            {/* Board + Desktop Vertical Eval Bar */}
            <div className="flex items-stretch gap-2">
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

            {/* Carbon Flat Control Toolbar (40px height, 0px radius, Layer 01) */}
            <div className="mt-2 flex items-stretch justify-between border border-[var(--cds-border-subtle)] bg-[var(--cds-layer-01)]">
              <div className="flex items-stretch divide-x divide-[var(--cds-border-subtle)]">
                <button
                  onClick={() => jumpToPly(0)}
                  disabled={activePly === 0 || mode === 'play'}
                  title="Start position (Home)"
                  className="flex h-10 w-10 items-center justify-center text-[var(--cds-text-primary)] transition hover:bg-[var(--cds-layer-hover-01)] disabled:text-[var(--cds-text-disabled)] disabled:hover:bg-transparent"
                >
                  <ChevronFirst className="h-4 w-4" />
                </button>
                <button
                  onClick={() => jumpToPly(activePly - 1)}
                  disabled={activePly === 0 || mode === 'play'}
                  title="Previous move (Left Arrow)"
                  className="flex h-10 w-12 items-center justify-center text-[var(--cds-text-primary)] transition hover:bg-[var(--cds-layer-hover-01)] disabled:text-[var(--cds-text-disabled)] disabled:hover:bg-transparent"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  onClick={() => jumpToPly(activePly + 1)}
                  disabled={activePly >= maxPly || mode === 'drill' || mode === 'play'}
                  title="Next move (Right Arrow)"
                  className="flex h-10 w-12 items-center justify-center text-[var(--cds-text-primary)] transition hover:bg-[var(--cds-layer-hover-01)] disabled:text-[var(--cds-text-disabled)] disabled:hover:bg-transparent"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <button
                  onClick={() => jumpToPly(maxPly)}
                  disabled={activePly >= maxPly || mode === 'drill' || mode === 'play'}
                  title="End of line (End)"
                  className="flex h-10 w-10 items-center justify-center text-[var(--cds-text-primary)] transition hover:bg-[var(--cds-layer-hover-01)] disabled:text-[var(--cds-text-disabled)] disabled:hover:bg-transparent"
                >
                  <ChevronLast className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-stretch">
                {mode === 'drill' && !drillStats.completed && (
                  <button
                    onClick={handleRequestHint}
                    className="flex h-10 items-center gap-1.5 bg-[#0f62fe] px-3.5 text-[13px] text-[#ffffff] transition hover:bg-[#0353e9]"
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
                  className="flex h-10 items-center gap-1.5 border-l border-[var(--cds-border-subtle)] px-3.5 text-[13px] text-[var(--cds-text-primary)] transition hover:bg-[var(--cds-layer-hover-01)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Right Coach & Stockfish Panel */}
        <aside className="border-t border-[var(--cds-border-subtle)] bg-[var(--cds-background)] p-4 lg:sticky lg:top-12 lg:h-[calc(100vh-3rem)] lg:border-l lg:border-t-0">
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

      {/* Mobile Repertoire Slide-Over Panel (Carbon Overlay) */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#161616]/60"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative z-10 flex h-full w-[86vw] max-w-sm flex-col bg-[var(--cds-background)] shadow-[0_2px_6px_rgba(0,0,0,0.3)]">
            <div className="flex h-12 items-center justify-between bg-[#161616] px-4 text-[#ffffff]">
              <span className="text-[14px] font-semibold tracking-[0.16px]">
                London Variations ({VARIATIONS.length})
              </span>
              <button
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close variations menu"
                className="flex h-12 w-12 -mr-4 items-center justify-center text-[#f4f4f4] hover:bg-[#262626]"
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
