import React from 'react';
import { BookMoveEntry, Variation } from '../data/repertoire';
import { EngineState, formatEval } from '../utils/stockfish';
import {
  AlertTriangle,
  BookOpen,
  Bot,
  CheckCircle2,
  Cpu,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';

export type AppMode = 'learn' | 'drill' | 'explorer' | 'play';

export interface DrillStats {
  correct: number;
  mistakes: number;
  streak: number;
  completed: boolean;
  lastMessage: string | null;
  lastMessageType: 'neutral' | 'correct' | 'wrong' | 'hint';
}

interface CoachPanelProps {
  mode: AppMode;
  variation: Variation;
  currentPly: number;
  historySan: string[];
  bookMoves: BookMoveEntry[];
  engineEnabled: boolean;
  engineState: EngineState;
  drillStats: DrillStats;
  botElo: number;
  botThinking: boolean;
  gameStatusText: string | null;
  onToggleEngine: () => void;
  onJumpToPly: (ply: number) => void;
  onPlaySan: (san: string) => void;
  onPlayUci: (uci: string) => void;
  onSetBotElo: (elo: number) => void;
  onStartPlayFromHere: () => void;
  onRestartDrill: () => void;
  onNextVariation: () => void;
  onRequestHint: () => void;
}

const ELO_PRESETS = [
  { label: 'Club', elo: 1100 },
  { label: 'Interm.', elo: 1500 },
  { label: 'Adv.', elo: 1900 },
  { label: 'Master', elo: 2300 },
  { label: 'Max SF', elo: 3000 },
];

export const CoachPanel: React.FC<CoachPanelProps> = ({
  mode,
  variation,
  currentPly,
  historySan,
  bookMoves,
  engineEnabled,
  engineState,
  drillStats,
  botElo,
  botThinking,
  gameStatusText,
  onToggleEngine,
  onJumpToPly,
  onPlaySan,
  onPlayUci,
  onSetBotElo,
  onStartPlayFromHere,
  onRestartDrill,
  onNextVariation,
  onRequestHint,
}) => {
  const activeMove =
    (mode === 'learn' || mode === 'drill') && currentPly > 0
      ? variation.moves[currentPly - 1]
      : null;

  const nextExpectedMove =
    mode === 'learn' && currentPly < variation.moves.length
      ? variation.moves[currentPly]
      : null;

  // Group moves into pairs for clean PGN transcript
  const movePairs: { moveNumber: number; white?: string; black?: string; whitePly: number; blackPly: number }[] = [];
  const movesToDisplay = mode === 'learn' ? variation.moves.map((m) => m.san) : historySan;

  for (let i = 0; i < movesToDisplay.length; i += 2) {
    movePairs.push({
      moveNumber: i / 2 + 1,
      white: movesToDisplay[i],
      black: movesToDisplay[i + 1],
      whitePly: i + 1,
      blackPly: i + 2,
    });
  }

  const accuracy =
    drillStats.correct + drillStats.mistakes > 0
      ? Math.round((drillStats.correct / (drillStats.correct + drillStats.mistakes)) * 100)
      : 100;

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto">
      {/* Header Card */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#131822] p-4 shadow-lg">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono-chess text-[11px] font-semibold text-amber-300">
                {variation.eco}
              </span>
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                {mode === 'learn' && 'Guided Lesson'}
                {mode === 'drill' && 'Interactive Drill'}
                {mode === 'explorer' && 'Repertoire Explorer'}
                {mode === 'play' && 'Spar vs Stockfish'}
              </span>
            </div>
            <h2 className="font-serif-display mt-1.5 text-xl font-semibold leading-tight text-white">
              {mode === 'explorer' ? 'London Opening Explorer' : variation.name}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {mode === 'explorer'
                ? 'Play any move to see matching London System theory & Stockfish lines'
                : variation.subtitle}
            </p>
          </div>

          {mode !== 'play' && (
            <button
              onClick={onStartPlayFromHere}
              title="Play against Stockfish from this exact board position"
              className="flex shrink-0 items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-500/12 px-2.5 py-1.5 text-[11px] font-semibold text-sky-300 transition hover:bg-sky-500/22"
            >
              <Bot className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Play SF</span>
            </button>
          )}
        </div>

        {/* Mode-specific Coach Body */}
        {mode === 'learn' && (
          <div className="mt-3.5 space-y-3">
            {activeMove ? (
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-chess text-sm font-bold text-amber-300">
                    {Math.ceil(currentPly / 2)}.{currentPly % 2 === 1 ? '' : '..'} {activeMove.san}
                  </span>
                  {activeMove.keyIdea && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                      <Sparkles className="h-2.5 w-2.5" />
                      {activeMove.keyIdea}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {activeMove.comment}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <p className="text-xs leading-relaxed text-slate-300">{variation.summary}</p>
              </div>
            )}

            {nextExpectedMove && (
              <div className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-900/60 px-3 py-2 text-xs">
                <span className="text-slate-400">
                  Next move:{' '}
                  <strong className="font-mono-chess text-emerald-300">
                    {nextExpectedMove.san}
                  </strong>
                </span>
                <button
                  onClick={() => onJumpToPly(currentPly + 1)}
                  className="inline-flex items-center gap-1 font-semibold text-amber-300 hover:text-amber-200"
                >
                  Step <Play className="h-3 w-3 fill-current" />
                </button>
              </div>
            )}

            {/* Strategic Plans & Trap Warning */}
            <div className="space-y-2 pt-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Key Strategic Plans
              </div>
              <ul className="space-y-1.5">
                {variation.keyPlans.map((plan, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                    <span>{plan}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-2 flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/[0.07] p-2.5 text-xs text-rose-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                <span>
                  <strong className="text-rose-300">Watch out: </strong>
                  {variation.trapsToWatch}
                </span>
              </div>
            </div>
          </div>
        )}

        {mode === 'drill' && (
          <div className="mt-3.5 space-y-3">
            {/* Drill Telemetry */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 text-center">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Accuracy</div>
                <div className="font-mono-chess mt-0.5 text-base font-bold text-emerald-400">
                  {accuracy}%
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 text-center">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Streak</div>
                <div className="font-mono-chess mt-0.5 text-base font-bold text-amber-300">
                  {drillStats.streak}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 text-center">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Progress</div>
                <div className="font-mono-chess mt-0.5 text-base font-bold text-sky-300">
                  {Math.min(currentPly, variation.moves.length)}/{variation.moves.length}
                </div>
              </div>
            </div>

            {/* Feedback Banner */}
            {drillStats.completed ? (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/12 p-3.5">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                  <Trophy className="h-4 w-4" />
                  Variation Mastered! ({accuracy}% accuracy)
                </div>
                <p className="mt-1 text-xs text-emerald-100/80">
                  Great job! Practice this line again or jump into Stockfish sparring from this position.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={onRestartDrill}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Retry
                  </button>
                  <button
                    onClick={onNextVariation}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300"
                  >
                    Next Variation
                  </button>
                  <button
                    onClick={onStartPlayFromHere}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                  >
                    <Bot className="h-3.5 w-3.5" /> Play vs Stockfish
                  </button>
                </div>
              </div>
            ) : (
              <div
                className={`rounded-xl border p-3 text-xs leading-relaxed ${
                  drillStats.lastMessageType === 'correct'
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                    : drillStats.lastMessageType === 'wrong'
                    ? 'border-rose-500/35 bg-rose-500/10 text-rose-200'
                    : drillStats.lastMessageType === 'hint'
                    ? 'border-amber-500/35 bg-amber-500/10 text-amber-200'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">
                    {drillStats.lastMessage ??
                      'Your turn as White! Play the right London System move on the board.'}
                  </span>
                </div>
                {activeMove && drillStats.lastMessageType === 'correct' && (
                  <p className="mt-1.5 text-[11px] text-slate-300">{activeMove.comment}</p>
                )}
              </div>
            )}

            {!drillStats.completed && (
              <div className="flex gap-2">
                <button
                  onClick={onRequestHint}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
                >
                  <Lightbulb className="h-3.5 w-3.5" /> Show Hint
                </button>
                <button
                  onClick={onRestartDrill}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              </div>
            )}
          </div>
        )}

        {mode === 'explorer' && (
          <div className="mt-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              <BookOpen className="h-3.5 w-3.5" />
              London Repertoire Book Moves
            </div>
            {bookMoves.length > 0 ? (
              <div className="space-y-1.5">
                {bookMoves.map((bm) => (
                  <button
                    key={bm.san}
                    onClick={() => onPlaySan(bm.san)}
                    className="flex w-full items-start justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 text-left transition hover:border-amber-500/50 hover:bg-slate-800/80"
                  >
                    <div>
                      <span className="font-mono-chess text-sm font-bold text-emerald-300">
                        {bm.san}
                      </span>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">
                        {bm.comment}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                      {bm.variationNames.length}{' '}
                      {bm.variationNames.length === 1 ? 'line' : 'lines'}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-400">
                Out of London opening book — use Stockfish 17.1 below to analyze any sideline or middlegame plan!
              </div>
            )}
          </div>
        )}

        {mode === 'play' && (
          <div className="mt-3.5 space-y-3">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Target className="h-3.5 w-3.5 text-sky-400" />
                  Stockfish Strength
                </span>
                <span className="font-mono-chess text-sky-300">
                  {botElo >= 3000 ? 'Full (3200+)' : `${botElo} ELO`}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {ELO_PRESETS.map((preset) => (
                  <button
                    key={preset.elo}
                    onClick={() => onSetBotElo(preset.elo)}
                    className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                      botElo === preset.elo
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {gameStatusText ? (
              <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/12 p-3 text-xs font-semibold text-amber-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-300" />
                {gameStatusText}
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2.5 text-xs">
                <span className="text-slate-300">
                  {botThinking ? 'Stockfish is calculating...' : 'Your move as White — play on the board!'}
                </span>
                {botThinking && (
                  <span className="h-2 w-2 animate-ping rounded-full bg-sky-400" />
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Stockfish 17.1 Analysis Card */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#131822] p-3.5 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-sky-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Stockfish 17.1 Engine
            </span>
            {engineEnabled && (
              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono-chess text-[10px] text-sky-300">
                {engineState.status === 'loading'
                  ? 'Loading WASM...'
                  : `depth ${engineState.depth}`}
              </span>
            )}
          </div>

          <button
            onClick={onToggleEngine}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
              engineEnabled
                ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {engineEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        {engineEnabled && (
          <div className="mt-2.5 space-y-1.5">
            {engineState.status === 'error' ? (
              <p className="text-xs text-rose-400">
                {engineState.errorMessage ?? 'Engine error.'}
              </p>
            ) : engineState.lines.length === 0 ? (
              <div className="py-2 text-xs text-slate-500">
                {mode === 'play'
                  ? 'Live hints paused while sparring vs Stockfish (switch to Explorer to inspect lines).'
                  : 'Calculating best continuations...'}
              </div>
            ) : (
              engineState.lines.map((line) => {
                const evalStr = formatEval(line);
                const isWhiteBetter =
                  (line.mate !== null && line.mate > 0) ||
                  (line.scoreCp !== null && line.scoreCp >= 0);

                return (
                  <button
                    key={line.multipv}
                    onClick={() => {
                      if (line.pvUci[0] && mode !== 'drill' && mode !== 'play') {
                        onPlayUci(line.pvUci[0]);
                      }
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg border border-slate-800/80 bg-slate-900/70 px-2.5 py-1.5 text-left transition ${
                      mode === 'explorer' || mode === 'learn'
                        ? 'hover:border-sky-500/40 hover:bg-slate-800/80 cursor-pointer'
                        : 'cursor-default'
                    }`}
                  >
                    <span
                      className={`w-12 shrink-0 rounded px-1.5 py-0.5 text-center font-mono-chess text-[11px] font-bold ${
                        isWhiteBetter
                          ? 'bg-slate-100 text-slate-900'
                          : 'bg-slate-800 text-slate-200 ring-1 ring-slate-700'
                      }`}
                    >
                      {evalStr}
                    </span>
                    <span className="truncate font-mono-chess text-xs text-slate-300">
                      {line.pvSan.slice(0, 6).join(' ')}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Move Transcript Card */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#131822] p-3.5 shadow-lg">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Move Sequence
          </span>
          <span className="font-mono-chess text-[10px] text-slate-500">
            Ply {currentPly}/{movesToDisplay.length}
          </span>
        </div>

        {movePairs.length === 0 ? (
          <p className="text-xs text-slate-500">Starting position — make a move on the board.</p>
        ) : (
          <div className="max-h-40 overflow-y-auto pr-1">
            <div className="grid grid-cols-[28px_1fr_1fr] gap-y-1 font-mono-chess text-xs">
              {movePairs.map((pair) => (
                <React.Fragment key={pair.moveNumber}>
                  <span className="py-1 text-slate-500">{pair.moveNumber}.</span>
                  <button
                    onClick={() => mode !== 'play' && onJumpToPly(pair.whitePly)}
                    className={`rounded px-2 py-1 text-left transition ${
                      currentPly === pair.whitePly
                        ? 'bg-amber-400/20 font-bold text-amber-200 ring-1 ring-amber-400/40'
                        : 'text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {pair.white}
                  </button>
                  {pair.black ? (
                    <button
                      onClick={() => mode !== 'play' && onJumpToPly(pair.blackPly)}
                      className={`rounded px-2 py-1 text-left transition ${
                        currentPly === pair.blackPly
                          ? 'bg-amber-400/20 font-bold text-amber-200 ring-1 ring-amber-400/40'
                          : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {pair.black}
                    </button>
                  ) : (
                    <span />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
