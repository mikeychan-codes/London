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
  Pause,
  Play,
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
import { PlayerStrip } from './components/PlayerStrip';
import { MasteryMap, RepertoireSidebar } from './components/RepertoireSidebar';
import { AppMode, CoachPanel, DrillStats } from './components/CoachPanel';
import { EngineState, StockfishEngine } from './utils/stockfish';
import { classifyMove, getCapturedMaterial, getMasteryRank, MoveQuality } from './utils/coaching';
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

  const [carbonTheme, setCarbonTheme] = useState<CarbonTheme>(loadCarbonTheme);
  const [flipped, setFlipped] = useState<boolean>(false);
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [themeId, setThemeId] = useState<BoardThemeId>(loadBoardTheme);
  const [showThemeMenu, setShowThemeMenu] = useState<boolean>(false);
  const [catalogOpen, setCatalogOpen] = useState<boolean>(false);
  const [autoPlaying, setAutoPlaying] = useState<boolean>(false);

  // Drill & Gauntlet state
  const [drillStats, setDrillStats] = useState<DrillStats>(INITIAL_DRILL_STATS);
  const [gauntletMode, setGauntletMode] = useState<boolean>(false);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [feedback, setFeedback] = useState<{ type: 'correct' | 'wrong'; square: string } | null>(
    null
  );
  const [mastery, setMastery] = useState<MasteryMap>(loadMastery);

  // Stockfish & Move Quality Grading
  const engineRef = useRef<StockfishEngine | null>(null);
  const [engineEnabled, setEngineEnabled] = useState<boolean>(true);
  const [engineState, setEngineState] = useState<EngineState>({
    status: 'loading',
    depth: 0,
    lines: [],
  });
  const [botElo, setBotElo] = useState<number>(1500);
  const [botThinking, setBotThinking] = useState<boolean>(false);

  // Pending move grade reference (captures eval before move in Explorer)
  const pendingGradeRef = useRef<{
    prevWhiteCp: number;
    engineBestUci?: string;
    playedUci: string;
    toSquare: string;
    mover: 'w' | 'b';
    targetFen: string;
  } | null>(null);
  const [moveBadge, setMoveBadge] = useState<{ square: string; quality: MoveQuality } | null>(null);

  const book = useMemo(() => getPositionBook(), []);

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

  const material = useMemo(() => getCapturedMaterial(fen), [fen]);

  const masteredCount = useMemo(
    () => VARIATIONS.filter((v) => (mastery[v.id]?.bestAccuracy ?? 0) >= 85).length,
    [mastery]
  );
  const rank = useMemo(() => getMasteryRank(masteredCount, VARIATIONS.length), [masteredCount]);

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

  // Run Stockfish on FEN change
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

  // Compute live Move Quality badge once Stockfish evaluates the new position (depth >= 9)
  useEffect(() => {
    const pending = pendingGradeRef.current;
    if (!pending || mode !== 'explorer') return;
    if (pending.targetFen !== fen) return;
    const top = engineState.lines[0];
    if (!top || top.depth < 9) return;

    const nextWhiteCp =
      top.mate !== null ? (top.mate > 0 ? 1000 : -1000) : top.scoreCp ?? 0;
    const quality = classifyMove(
      pending.prevWhiteCp,
      nextWhiteCp,
      pending.mover,
      pending.playedUci,
      pending.engineBestUci
    );
    setMoveBadge({ square: pending.toSquare, quality });
    pendingGradeRef.current = null;
  }, [engineState, fen, mode]);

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

  // Auto-Play Walkthrough Timer in Learn Mode
  useEffect(() => {
    if (!autoPlaying || mode !== 'learn') return;
    if (currentPly >= selectedVariation.moves.length) {
      setAutoPlaying(false);
      return;
    }

    const timer = window.setTimeout(() => {
      const nextSan = selectedVariation.moves[currentPly]?.san;
      if (nextSan) {
        const c = new Chess(fen);
        const m = c.move(nextSan);
        if (m) playMoveSound(Boolean(m.captured), c.inCheck());
      }
      setCurrentPly((p) => {
        const next = p + 1;
        if (next >= selectedVariation.moves.length) setAutoPlaying(false);
        return next;
      });
    }, 1350);

    return () => window.clearTimeout(timer);
  }, [autoPlaying, mode, currentPly, selectedVariation, fen]);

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

  // Auto-play Black in Drill mode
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

  // Auto-play Stockfish in Play mode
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
      setAutoPlaying(false);
      const c = new Chess(fen);
      const mover = c.turn();
      const move = c.move({ from, to, promotion: promotion ?? 'q' });
      if (!move) return false;

      if (mode === 'drill') {
        if (drillStats.completed) return false;
        const expected = selectedVariation.moves[currentPly];
        if (!expected) return false;

        if (move.san === expected.san) {
          sound.correct();
          flashSquare('correct', to);
          setMoveBadge({
            square: to,
            quality: {
              grade: 'best',
              symbol: '★',
              label: 'Book move',
              color: '#24a148',
              cpLoss: 0,
              summary: expected.comment,
            },
          });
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
          setMoveBadge(null);
          setCurrentPly(currentPly + 1);
          return true;
        }
        // Exploring a sideline: switch smoothly to Explorer and grade with Stockfish!
        playMoveSound(Boolean(move.captured), c.inCheck());
        const top = engineState.lines[0];
        const prevCp = top?.mate != null ? (top.mate > 0 ? 1000 : -1000) : top?.scoreCp ?? 0;
        pendingGradeRef.current = {
          prevWhiteCp: prevCp,
          engineBestUci: top?.pvUci[0],
          playedUci: `${from}${to}${promotion ?? ''}`,
          toSquare: to,
          mover,
          targetFen: c.fen(),
        };
        setMoveBadge(null);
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

        if (mode === 'explorer' && engineEnabled) {
          const top = engineState.lines[0];
          const prevCp = top?.mate != null ? (top.mate > 0 ? 1000 : -1000) : top?.scoreCp ?? 0;
          pendingGradeRef.current = {
            prevWhiteCp: prevCp,
            engineBestUci: top?.pvUci[0],
            playedUci: `${from}${to}${promotion ?? ''}`,
            toSquare: to,
            mover,
            targetFen: c.fen(),
          };
        }
        setMoveBadge(null);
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
      engineState.lines,
      engineEnabled,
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

  const pickRandomGauntletVariation = useCallback(
    (excludeId: string): Variation => {
      const unmastered = VARIATIONS.filter(
        (v) => v.id !== excludeId && (mastery[v.id]?.bestAccuracy ?? 0) < 85
      );
      const pool = unmastered.length > 0 ? unmastered : VARIATIONS.filter((v) => v.id !== excludeId);
      return pool[Math.floor(Math.random() * pool.length)] ?? VARIATIONS[0];
    },
    [mastery]
  );

  const handleSelectVariation = useCallback(
    (v: Variation) => {
      setAutoPlaying(false);
      setMoveBadge(null);
      setSelectedVariation(v);
      setCurrentPly(0);
      setDrillStats(INITIAL_DRILL_STATS);
      setHintLevel(0);
      setCatalogOpen(false);
      if (mode === 'explorer' || mode === 'play') {
        setMode('learn');
      }
    },
    [mode]
  );

  const handleSwitchMode = useCallback(
    (nextMode: AppMode) => {
      setAutoPlaying(false);
      setHintLevel(0);
      setBotThinking(false);
      setMoveBadge(null);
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

  const handleToggleGauntlet = useCallback(
    (enabled: boolean) => {
      setGauntletMode(enabled);
      setMoveBadge(null);
      setCurrentPly(0);
      setDrillStats(INITIAL_DRILL_STATS);
      setHintLevel(0);
      if (enabled) {
        setSelectedVariation(pickRandomGauntletVariation(selectedVariation.id));
      }
    },
    [pickRandomGauntletVariation, selectedVariation.id]
  );

  const handleStartRandomDrill = useCallback(() => {
    setAutoPlaying(false);
    setMoveBadge(null);
    const next = pickRandomGauntletVariation(selectedVariation.id);
    setSelectedVariation(next);
    setCurrentPly(0);
    setDrillStats(INITIAL_DRILL_STATS);
    setHintLevel(0);
    setMode('drill');
    setCatalogOpen(false);
  }, [pickRandomGauntletVariation, selectedVariation.id]);

  const handleNextVariation = useCallback(() => {
    setAutoPlaying(false);
    setMoveBadge(null);
    if (gauntletMode) {
      setSelectedVariation(pickRandomGauntletVariation(selectedVariation.id));
    } else {
      const idx = VARIATIONS.findIndex((v) => v.id === selectedVariation.id);
      setSelectedVariation(VARIATIONS[(idx + 1) % VARIATIONS.length]);
    }
    setCurrentPly(0);
    setDrillStats(INITIAL_DRILL_STATS);
    setHintLevel(0);
  }, [gauntletMode, pickRandomGauntletVariation, selectedVariation.id]);

  const handleUndoPlay = useCallback(() => {
    if (mode !== 'play' || botThinking || customPly === 0) return;
    // Undo back to White's turn (usually 2 plies if Black already replied, else 1)
    const stepsBack = chess.turn() === 'w' && customPly >= 2 ? 2 : 1;
    const nextPly = Math.max(0, customPly - stepsBack);
    setCustomHistory((prev) => prev.slice(0, nextPly));
    setCustomPly(nextPly);
    setMoveBadge(null);
  }, [mode, botThinking, customPly, chess]);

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
      setAutoPlaying(false);
      setMoveBadge(null);
      const clamped = Math.max(0, Math.min(maxPly, ply));
      if (mode === 'learn' || mode === 'drill') {
        if (clamped > currentPly && clamped === currentPly + 1) {
          const nextSan = selectedVariation.moves[currentPly]?.san;
          if (nextSan) {
            const c = new Chess(fen);
            const m = c.move(nextSan);
            if (m) playMoveSound(Boolean(m.captured), c.inCheck());
          }
        }
        setCurrentPly(clamped);
        setHintLevel(0);
      } else {
        setCustomPly(clamped);
      }
    },
    [maxPly, mode, currentPly, selectedVariation.moves, fen]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.key === 'ArrowRight' || e.key === ' ') && mode !== 'drill' && mode !== 'play') {
        if (e.key === ' ') e.preventDefault();
        jumpToPly(activePly + 1);
      } else if (e.key === 'ArrowLeft' && mode !== 'play') {
        jumpToPly(activePly - 1);
      } else if (e.key === 'Home' && mode !== 'play') {
        jumpToPly(0);
      } else if (e.key === 'End' && mode !== 'drill' && mode !== 'play') {
        jumpToPly(maxPly);
      } else if (e.key === 'f' || e.key === 'F') {
        setFlipped((f) => !f);
      } else if ((e.key === 'p' || e.key === 'P') && mode === 'learn') {
        setAutoPlaying((a) => !a);
      } else if ((e.key === 'h' || e.key === 'H') && mode === 'drill') {
        handleRequestHint();
      } else if (e.key === 'Escape') {
        setCatalogOpen(false);
        setShowThemeMenu(false);
        setAutoPlaying(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePly, maxPly, mode, jumpToPly, handleRequestHint]);

  const { boardArrows, hintSquare } = useMemo(() => {
    const arrows: BoardArrow[] = [];
    let hSq: string | null = null;

    if (mode === 'learn') {
      const nextMove = selectedVariation.moves[currentPly];
      if (nextMove) {
        const temp = new Chess(fen);
        const m = temp.move(nextMove.san);
        if (m) {
          arrows.push({ from: m.from, to: m.to, color: 'green' });
        }
      }
      const prevMove = currentPly > 0 ? selectedVariation.moves[currentPly - 1] : null;
      if (prevMove?.arrows) {
        for (const [from, to, color] of prevMove.arrows) {
          if (!arrows.some((a) => a.from === from && a.to === to)) {
            arrows.push({ from, to, color });
          }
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
      mode === 'explorer' &&
      engineState.lines[0]?.bestMoveFrom &&
      engineState.lines[0]?.bestMoveTo
    ) {
      const sfFrom = engineState.lines[0].bestMoveFrom;
      const sfTo = engineState.lines[0].bestMoveTo;
      arrows.push({ from: sfFrom, to: sfTo, color: 'sky', dashed: true });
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
    { id: 'learn', label: 'Learn', shortLabel: 'Learn' },
    { id: 'drill', label: 'Drill', shortLabel: 'Drill' },
    { id: 'explorer', label: 'Explorer', shortLabel: 'Explore' },
    { id: 'play', label: 'Play Stockfish', shortLabel: 'Play SF' },
  ];

  const topPlayerColor: 'w' | 'b' = flipped ? 'w' : 'b';
  const bottomPlayerColor: 'w' | 'b' = flipped ? 'b' : 'w';

  const getPlayerLabel = (color: 'w' | 'b') => {
    if (color === 'w') {
      return { name: 'White · You', subtitle: 'London System' };
    }
    if (mode === 'play') {
      return {
        name: 'Stockfish 17.1',
        subtitle: botElo >= 3000 ? 'Max strength' : `${botElo} ELO`,
      };
    }
    return {
      name: 'Black · Opponent',
      subtitle: mode === 'drill' && gauntletMode && currentPly < 6 ? 'Mystery defense' : selectedVariation.eco,
    };
  };

  const topInfo = getPlayerLabel(topPlayerColor);
  const bottomInfo = getPlayerLabel(bottomPlayerColor);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--cds-background)] text-[var(--cds-text-primary)]">
      {/* IBM Carbon Dark Masthead: #161616, exact 48px height */}
      <header className="sticky top-0 z-30 border-b border-[#393939] bg-[#161616] text-[#ffffff]">
        <div className="mx-auto flex h-12 max-w-[1280px] items-stretch justify-between">
          <div className="flex items-stretch">
            <button
              onClick={() => setCatalogOpen(true)}
              aria-label="Open variations catalog"
              className="flex h-12 items-center gap-2 border-r border-[#393939] px-3.5 text-[14px] tracking-[0.16px] text-[#f4f4f4] transition hover:bg-[#262626]"
            >
              <Menu className="h-4.5 w-4.5" />
              <span className="hidden sm:inline">Variations</span>
            </button>

            <div className="flex items-center gap-2 whitespace-nowrap border-r border-[#393939] px-3.5">
              <span className="text-[14px] font-semibold tracking-[0.16px] text-[#ffffff]">
                London System
              </span>
              <span className="hidden cds-mono text-[11px] text-[#78a9ff] md:inline">
                Stockfish 17.1
              </span>
            </div>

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

          <div className="flex items-stretch">
            <div className="relative flex">
              <button
                onClick={() => setShowThemeMenu((s) => !s)}
                title="Board theme"
                className="flex h-12 w-11 items-center justify-center text-[#f4f4f4] transition hover:bg-[#262626] sm:w-12"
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

            <button
              onClick={() => setCarbonTheme((t) => (t === 'white' ? 'g100' : 'white'))}
              title={carbonTheme === 'white' ? 'Switch to Carbon Dark' : 'Switch to Carbon White'}
              className="flex h-12 w-11 items-center justify-center text-[#f4f4f4] transition hover:bg-[#262626] sm:w-12"
            >
              {carbonTheme === 'white' ? <Moon className="h-4.5 w-4.5" /> : <Sun className="h-4.5 w-4.5" />}
            </button>

            <button
              onClick={() => setSoundOn((s) => !s)}
              title={soundOn ? 'Mute sounds' : 'Enable sounds'}
              className="flex h-12 w-11 items-center justify-center text-[#f4f4f4] transition hover:bg-[#262626] sm:w-12"
            >
              {soundOn ? <Volume2 className="h-4.5 w-4.5" /> : <VolumeX className="h-4.5 w-4.5 text-[#8d8d8d]" />}
            </button>

            <button
              onClick={() => setFlipped((f) => !f)}
              title="Flip board (F)"
              className="flex h-12 w-11 items-center justify-center text-[#f4f4f4] transition hover:bg-[#262626] sm:w-12"
            >
              <FlipVertical2 className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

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

      {/* Spacious 2-Column Studio */}
      <main className="mx-auto grid w-full max-w-[1220px] flex-1 grid-cols-1 gap-6 px-4 py-4 sm:px-6 sm:py-6 lg:grid-cols-[minmax(0,580px)_minmax(340px,1fr)] lg:items-start lg:gap-10 lg:px-8 lg:py-8">
        {/* Left: Player Strips + Board + Eval Bar + Transport */}
        <section className="mx-auto w-full max-w-[560px] lg:max-w-none">
          {/* Mobile Horizontal Eval Bar */}
          <div className="mb-1.5 lg:hidden">
            <EvalBar
              topLine={topEngineLine}
              flipped={flipped}
              orientation="horizontal"
              enabled={engineEnabled && mode !== 'play'}
            />
          </div>

          <div className="flex items-stretch gap-2">
            <div className="hidden lg:block lg:py-8">
              <EvalBar
                topLine={topEngineLine}
                flipped={flipped}
                orientation="vertical"
                enabled={engineEnabled && mode !== 'play'}
              />
            </div>

            <div className="flex-1">
              <PlayerStrip
                name={topInfo.name}
                subtitle={topInfo.subtitle}
                color={topPlayerColor}
                isTurn={chess.turn() === topPlayerColor && !chess.isGameOver()}
                capturedPieces={
                  topPlayerColor === 'w' ? material.whiteCaptured : material.blackCaptured
                }
                materialAdvantage={
                  topPlayerColor === 'w' ? material.whiteAdvantage : -material.whiteAdvantage
                }
              />

              <ChessBoard
                fen={fen}
                flipped={flipped}
                themeId={themeId}
                interactive={mode !== 'play' || (!botThinking && !chess.isGameOver())}
                allowedColor={mode === 'drill' || mode === 'play' ? 'w' : 'both'}
                lastMove={lastMove}
                moveBadge={moveBadge}
                arrows={boardArrows}
                hintSquare={hintSquare}
                feedback={feedback}
                onMove={handleBoardMove}
              />

              <PlayerStrip
                name={bottomInfo.name}
                subtitle={bottomInfo.subtitle}
                color={bottomPlayerColor}
                isTurn={chess.turn() === bottomPlayerColor && !chess.isGameOver()}
                capturedPieces={
                  bottomPlayerColor === 'w' ? material.whiteCaptured : material.blackCaptured
                }
                materialAdvantage={
                  bottomPlayerColor === 'w' ? material.whiteAdvantage : -material.whiteAdvantage
                }
              />
            </div>
          </div>

          {/* Minimalist 40px Carbon Transport Bar */}
          <div className="mt-1 flex items-stretch justify-between border border-[var(--cds-border-subtle)] bg-[var(--cds-layer-01)]">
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
                title="Previous move (←)"
                className="flex h-10 w-11 items-center justify-center text-[var(--cds-text-primary)] transition hover:bg-[var(--cds-layer-hover-01)] disabled:text-[var(--cds-text-disabled)] disabled:hover:bg-transparent"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              {mode === 'learn' && (
                <button
                  onClick={() => {
                    if (currentPly >= selectedVariation.moves.length) {
                      setCurrentPly(0);
                      setAutoPlaying(true);
                    } else {
                      setAutoPlaying((a) => !a);
                    }
                  }}
                  title={autoPlaying ? 'Pause walkthrough (P)' : 'Auto-play walkthrough (P)'}
                  className={`flex h-10 w-11 items-center justify-center transition ${
                    autoPlaying
                      ? 'bg-[#0f62fe] text-[#ffffff]'
                      : 'text-[var(--cds-text-primary)] hover:bg-[var(--cds-layer-hover-01)]'
                  }`}
                >
                  {autoPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
              )}

              <button
                onClick={() => jumpToPly(activePly + 1)}
                disabled={activePly >= maxPly || mode === 'drill' || mode === 'play'}
                title="Next move (→ or Space)"
                className="flex h-10 w-11 items-center justify-center text-[var(--cds-text-primary)] transition hover:bg-[var(--cds-layer-hover-01)] disabled:text-[var(--cds-text-disabled)] disabled:hover:bg-transparent"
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
                  setAutoPlaying(false);
                  setMoveBadge(null);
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
        </section>

        {/* Right: Focused Tabbed Coach Studio */}
        <section className="mx-auto w-full max-w-[560px] lg:max-w-none">
          <CoachPanel
            mode={mode}
            variation={selectedVariation}
            currentPly={activePly}
            historySan={activeHistorySan}
            fen={fen}
            bookMoves={bookMoves}
            engineEnabled={engineEnabled}
            engineState={engineState}
            lastMoveQuality={moveBadge?.quality ?? null}
            drillStats={drillStats}
            gauntletMode={gauntletMode}
            botElo={botElo}
            botThinking={botThinking}
            canUndoPlay={customPly > 0}
            gameStatusText={gameStatusText}
            onToggleEngine={() => setEngineEnabled((e) => !e)}
            onToggleGauntlet={handleToggleGauntlet}
            onJumpToPly={jumpToPly}
            onPlaySan={handlePlaySan}
            onPlayUci={handlePlayUci}
            onSetBotElo={setBotElo}
            onUndoPlay={handleUndoPlay}
            onStartPlayFromHere={() => handleSwitchMode('play')}
            onStartDrillCurrent={() => handleSwitchMode('drill')}
            onRestartDrill={() => {
              setMoveBadge(null);
              setCurrentPly(0);
              setDrillStats(INITIAL_DRILL_STATS);
              setHintLevel(0);
            }}
            onNextVariation={handleNextVariation}
            onRequestHint={handleRequestHint}
            onOpenCatalog={() => setCatalogOpen(true)}
          />
        </section>
      </main>

      {/* Slide-Over Variations Catalog Drawer */}
      {catalogOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#161616]/55"
            onClick={() => setCatalogOpen(false)}
          />
          <div className="relative z-10 flex h-full w-[90vw] max-w-[380px] flex-col bg-[var(--cds-background)] shadow-[0_2px_6px_rgba(0,0,0,0.3)]">
            <div className="flex h-12 items-center justify-between bg-[#161616] px-4 text-[#ffffff]">
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-semibold tracking-[0.16px]">
                  London Variations ({VARIATIONS.length})
                </span>
                <span className="rounded-[24px] bg-[#0f62fe] px-2 py-0.5 text-[10px] font-normal text-[#ffffff]">
                  {rank.title}
                </span>
              </div>
              <button
                onClick={() => setCatalogOpen(false)}
                aria-label="Close variations catalog"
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
