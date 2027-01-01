import React from 'react';
import { BookMoveEntry, Variation } from '../data/repertoire';
import { EngineState, formatEval } from '../utils/stockfish';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Lightbulb,
  RotateCcw,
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
  { label: '1100', elo: 1100 },
  { label: '1500', elo: 1500 },
  { label: '1900', elo: 1900 },
  { label: '2300', elo: 2300 },
  { label: 'Max', elo: 3000 },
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

  const movePairs: {
    moveNumber: number;
    white?: string;
    black?: string;
    whitePly: number;
    blackPly: number;
  }[] = [];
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
    <div className="flex h-full flex-col gap-4 overflow-y-auto">
      {/* Primary Variation & Coaching Tile (Carbon Layer 01, 0px radius, flat) */}
      <div className="bg-[var(--cds-layer-01)] p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {/* Carbon Tag pill */}
              <span className="rounded-[24px] bg-[var(--cds-tag-blue-bg)] px-2.5 py-0.5 cds-mono text-[11px] font-normal text-[var(--cds-tag-blue-text)]">
                {variation.eco}
              </span>
              <span className="cds-caption uppercase text-[var(--cds-text-secondary)]">
                {mode === 'learn' && 'Guided lesson'}
                {mode === 'drill' && 'Interactive drill'}
                {mode === 'explorer' && 'Repertoire explorer'}
                {mode === 'play' && 'Spar vs Stockfish'}
              </span>
            </div>

            {/* Carbon Expressive Light Display Heading (weight 300) */}
            <h2 className="cds-display mt-2 text-[26px] leading-[1.2] text-[var(--cds-text-primary)]">
              {mode === 'explorer' ? 'London Opening Explorer' : variation.name}
            </h2>
            <p className="mt-1 cds-body-short text-[var(--cds-text-secondary)]">
              {mode === 'explorer'
                ? 'Play any move to inspect London theory and live Stockfish lines.'
                : variation.subtitle}
            </p>
          </div>

          {mode !== 'play' && (
            <button
              onClick={onStartPlayFromHere}
              title="Play against Stockfish from this position"
              className="shrink-0 border border-[var(--cds-link-primary)] bg-transparent px-3 py-1.5 text-[12px] font-normal tracking-[0.32px] text-[var(--cds-link-primary)] transition hover:bg-[var(--cds-button-primary)] hover:text-[#ffffff]"
            >
              Play SF
            </button>
          )}
        </div>

        {/* LEARN MODE */}
        {mode === 'learn' && (
          <div className="mt-4 space-y-4">
            {activeMove ? (
              <div className="border-l-[3px] border-l-[#0f62fe] bg-[var(--cds-background)] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="cds-mono text-[15px] font-semibold text-[var(--cds-link-primary)]">
                    {Math.ceil(currentPly / 2)}.{currentPly % 2 === 1 ? '' : '..'} {activeMove.san}
                  </span>
                  {activeMove.keyIdea && (
                    <span className="rounded-[24px] bg-[var(--cds-tag-blue-bg)] px-2.5 py-0.5 text-[11px] text-[var(--cds-tag-blue-text)]">
                      {activeMove.keyIdea}
                    </span>
                  )}
                </div>
                <p className="mt-2 cds-body-short text-[var(--cds-text-primary)]">
                  {activeMove.comment}
                </p>
              </div>
            ) : (
              <div className="bg-[var(--cds-background)] p-3.5">
                <p className="cds-body-short text-[var(--cds-text-primary)]">{variation.summary}</p>
              </div>
            )}

            {nextExpectedMove && (
              <button
                onClick={() => onJumpToPly(currentPly + 1)}
                className="flex h-12 w-full items-center justify-between bg-[var(--cds-button-primary)] px-4 text-[14px] font-normal tracking-[0.16px] text-[#ffffff] transition hover:bg-[var(--cds-button-primary-hover)] active:bg-[var(--cds-button-primary-active)]"
              >
                <span>
                  Step to{' '}
                  <span className="cds-mono font-semibold">{nextExpectedMove.san}</span>
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {/* Strategic Plans */}
            <div className="space-y-2 border-t border-[var(--cds-border-subtle)] pt-3">
              <div className="cds-caption font-semibold uppercase text-[var(--cds-text-secondary)]">
                Key strategic plans
              </div>
              <ul className="space-y-2">
                {variation.keyPlans.map((plan, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 cds-body-short text-[var(--cds-text-primary)]"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#0f62fe]" />
                    <span>{plan}</span>
                  </li>
                ))}
              </ul>

              {/* Carbon Inline Notification (Error / Warning Accent) */}
              <div className="mt-3 flex items-start gap-2.5 border-l-[3px] border-l-[var(--cds-support-error)] bg-[var(--cds-background)] p-3 cds-body-short text-[var(--cds-text-primary)]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cds-support-error)]" />
                <span>
                  <strong className="font-semibold">Watch out: </strong>
                  {variation.trapsToWatch}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* DRILL MODE */}
        {mode === 'drill' && (
          <div className="mt-4 space-y-4">
            {/* Telemetry Grid (1px Carbon hairline grid) */}
            <div className="grid grid-cols-3 gap-[1px] bg-[var(--cds-border-subtle)] border border-[var(--cds-border-subtle)]">
              <div className="bg-[var(--cds-background)] p-3">
                <div className="cds-caption text-[var(--cds-text-secondary)]">Accuracy</div>
                <div className="cds-mono mt-1 text-[20px] font-semibold text-[var(--cds-support-success)]">
                  {accuracy}%
                </div>
              </div>
              <div className="bg-[var(--cds-background)] p-3">
                <div className="cds-caption text-[var(--cds-text-secondary)]">Streak</div>
                <div className="cds-mono mt-1 text-[20px] font-semibold text-[var(--cds-link-primary)]">
                  {drillStats.streak}
                </div>
              </div>
              <div className="bg-[var(--cds-background)] p-3">
                <div className="cds-caption text-[var(--cds-text-secondary)]">Progress</div>
                <div className="cds-mono mt-1 text-[20px] font-semibold text-[var(--cds-text-primary)]">
                  {Math.min(currentPly, variation.moves.length)}/{variation.moves.length}
                </div>
              </div>
            </div>

            {drillStats.completed ? (
              <div className="border-l-[3px] border-l-[var(--cds-support-success)] bg-[var(--cds-background)] p-4">
                <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--cds-support-success)]">
                  <CheckCircle2 className="h-4 w-4" />
                  Variation mastered ({accuracy}% accuracy)
                </div>
                <p className="mt-1 cds-body-short text-[var(--cds-text-secondary)]">
                  Repeat this line to lock it in, move to the next variation, or spar against Stockfish from here.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={onNextVariation}
                    className="flex h-10 items-center gap-2 bg-[var(--cds-button-primary)] px-4 text-[14px] text-[#ffffff] transition hover:bg-[var(--cds-button-primary-hover)]"
                  >
                    <span>Next line</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={onRestartDrill}
                    className="flex h-10 items-center gap-2 bg-[var(--cds-button-secondary)] px-4 text-[14px] text-[#ffffff] transition hover:bg-[var(--cds-button-secondary-hover)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Retry</span>
                  </button>
                  <button
                    onClick={onStartPlayFromHere}
                    className="flex h-10 items-center gap-2 border border-[var(--cds-link-primary)] bg-transparent px-4 text-[14px] text-[var(--cds-link-primary)] transition hover:bg-[var(--cds-button-primary)] hover:text-[#ffffff]"
                  >
                    <span>Play Stockfish</span>
                  </button>
                </div>
              </div>
            ) : (
              <div
                className={`border-l-[3px] bg-[var(--cds-background)] p-3.5 cds-body-short ${
                  drillStats.lastMessageType === 'correct'
                    ? 'border-l-[var(--cds-support-success)] text-[var(--cds-text-primary)]'
                    : drillStats.lastMessageType === 'wrong'
                    ? 'border-l-[var(--cds-support-error)] text-[var(--cds-text-primary)]'
                    : drillStats.lastMessageType === 'hint'
                    ? 'border-l-[#0f62fe] text-[var(--cds-text-primary)]'
                    : 'border-l-[var(--cds-border-strong)] text-[var(--cds-text-secondary)]'
                }`}
              >
                <div className="font-semibold">
                  {drillStats.lastMessage ??
                    'Your move as White. Play the London System move on the board.'}
                </div>
                {activeMove && drillStats.lastMessageType === 'correct' && (
                  <p className="mt-1.5 cds-caption text-[var(--cds-text-secondary)]">
                    {activeMove.comment}
                  </p>
                )}
              </div>
            )}

            {!drillStats.completed && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={onRequestHint}
                  className="flex h-10 items-center justify-between bg-[var(--cds-button-primary)] px-3.5 text-[14px] text-[#ffffff] transition hover:bg-[var(--cds-button-primary-hover)]"
                >
                  <span>Show hint</span>
                  <Lightbulb className="h-4 w-4" />
                </button>
                <button
                  onClick={onRestartDrill}
                  className="flex h-10 items-center justify-between bg-[var(--cds-button-secondary)] px-3.5 text-[14px] text-[#ffffff] transition hover:bg-[var(--cds-button-secondary-hover)]"
                >
                  <span>Reset line</span>
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* EXPLORER MODE */}
        {mode === 'explorer' && (
          <div className="mt-4 space-y-2">
            <div className="cds-caption font-semibold uppercase text-[var(--cds-text-secondary)]">
              London repertoire book moves
            </div>
            {bookMoves.length > 0 ? (
              <div className="divide-y divide-[var(--cds-border-subtle)] border border-[var(--cds-border-subtle)]">
                {bookMoves.map((bm) => (
                  <button
                    key={bm.san}
                    onClick={() => onPlaySan(bm.san)}
                    className="flex w-full items-start justify-between gap-3 bg-[var(--cds-background)] p-3 text-left transition hover:bg-[var(--cds-layer-hover-01)]"
                  >
                    <div className="min-w-0">
                      <span className="cds-mono text-[14px] font-semibold text-[var(--cds-link-primary)]">
                        {bm.san}
                      </span>
                      <p className="mt-0.5 line-clamp-2 cds-caption text-[var(--cds-text-secondary)]">
                        {bm.comment}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-[24px] bg-[var(--cds-tag-gray-bg)] px-2 py-0.5 cds-mono text-[11px] text-[var(--cds-tag-gray-text)]">
                      {bm.variationNames.length}{' '}
                      {bm.variationNames.length === 1 ? 'line' : 'lines'}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="bg-[var(--cds-background)] p-3.5 cds-body-short text-[var(--cds-text-secondary)]">
                Out of London opening book. Use Stockfish 17.1 below to analyze any continuation.
              </div>
            )}
          </div>
        )}

        {/* PLAY VS STOCKFISH MODE */}
        {mode === 'play' && (
          <div className="mt-4 space-y-3">
            <div>
              <div className="mb-2 flex items-center justify-between cds-caption">
                <span className="uppercase text-[var(--cds-text-secondary)]">
                  Stockfish strength
                </span>
                <span className="cds-mono font-semibold text-[var(--cds-link-primary)]">
                  {botElo >= 3000 ? 'Full (3200+)' : `${botElo} ELO`}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-[1px] bg-[var(--cds-border-subtle)] border border-[var(--cds-border-subtle)]">
                {ELO_PRESETS.map((preset) => (
                  <button
                    key={preset.elo}
                    onClick={() => onSetBotElo(preset.elo)}
                    className={`h-10 cds-mono text-[12px] transition ${
                      botElo === preset.elo
                        ? 'bg-[#0f62fe] font-semibold text-[#ffffff]'
                        : 'bg-[var(--cds-background)] text-[var(--cds-text-primary)] hover:bg-[var(--cds-layer-hover-01)]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {gameStatusText ? (
              <div className="border-l-[3px] border-l-[#0f62fe] bg-[var(--cds-background)] p-3.5 cds-body-short font-semibold text-[var(--cds-text-primary)]">
                {gameStatusText}
              </div>
            ) : (
              <div className="flex items-center justify-between bg-[var(--cds-background)] px-3.5 py-3 cds-body-short text-[var(--cds-text-primary)]">
                <span>
                  {botThinking
                    ? 'Stockfish 17.1 is calculating...'
                    : 'Your move as White — play on the board.'}
                </span>
                {botThinking && (
                  <span className="h-2 w-2 animate-ping bg-[#0f62fe]" />
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Stockfish 17.1 Analysis Tile (Carbon Layer 01) */}
      <div className="bg-[var(--cds-layer-01)] p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[var(--cds-link-primary)]" />
            <span className="cds-caption font-semibold uppercase text-[var(--cds-text-primary)]">
              Stockfish 17.1
            </span>
            {engineEnabled && (
              <span className="cds-mono text-[11px] text-[var(--cds-text-secondary)]">
                {engineState.status === 'loading'
                  ? 'Loading WASM...'
                  : `depth ${engineState.depth}`}
              </span>
            )}
          </div>

          <button
            onClick={onToggleEngine}
            className={`h-7 px-3 cds-mono text-[11px] font-semibold transition ${
              engineEnabled
                ? 'bg-[#0f62fe] text-[#ffffff]'
                : 'bg-[var(--cds-layer-02)] text-[var(--cds-text-secondary)] hover:text-[var(--cds-text-primary)]'
            }`}
          >
            {engineEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        {engineEnabled && (
          <div className="mt-3">
            {engineState.status === 'error' ? (
              <p className="cds-body-short text-[var(--cds-support-error)]">
                {engineState.errorMessage ?? 'Engine error.'}
              </p>
            ) : engineState.lines.length === 0 ? (
              <p className="cds-caption text-[var(--cds-text-secondary)]">
                {mode === 'play'
                  ? 'Live hints paused while sparring vs Stockfish.'
                  : 'Calculating best continuations...'}
              </p>
            ) : (
              <div className="divide-y divide-[var(--cds-border-subtle)] border border-[var(--cds-border-subtle)]">
                {engineState.lines.map((line) => {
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
                      className={`flex w-full items-center gap-3 bg-[var(--cds-background)] px-3 py-2 text-left transition ${
                        mode === 'explorer' || mode === 'learn'
                          ? 'hover:bg-[var(--cds-layer-hover-01)] cursor-pointer'
                          : 'cursor-default'
                      }`}
                    >
                      <span
                        className={`w-12 shrink-0 py-0.5 text-center cds-mono text-[12px] font-semibold ${
                          isWhiteBetter
                            ? 'bg-[#f4f4f4] text-[#161616] border border-[#c6c6c6]'
                            : 'bg-[#161616] text-[#ffffff]'
                        }`}
                      >
                        {evalStr}
                      </span>
                      <span className="truncate cds-mono text-[13px] text-[var(--cds-text-primary)]">
                        {line.pvSan.slice(0, 6).join(' ')}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Move Sequence Tile (Carbon Layer 01) */}
      <div className="bg-[var(--cds-layer-01)] p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="cds-caption font-semibold uppercase text-[var(--cds-text-secondary)]">
            Move sequence
          </span>
          <span className="cds-mono text-[11px] text-[var(--cds-text-secondary)]">
            Ply {currentPly}/{movesToDisplay.length}
          </span>
        </div>

        {movePairs.length === 0 ? (
          <p className="cds-caption text-[var(--cds-text-secondary)]">
            Starting position — make a move on the board.
          </p>
        ) : (
          <div className="max-h-44 overflow-y-auto border border-[var(--cds-border-subtle)] bg-[var(--cds-background)]">
            <div className="grid grid-cols-[36px_1fr_1fr] divide-y divide-[var(--cds-border-subtle)] cds-mono text-[13px]">
              {movePairs.map((pair) => (
                <React.Fragment key={pair.moveNumber}>
                  <span className="bg-[var(--cds-layer-01)] px-2 py-1.5 text-[var(--cds-text-secondary)]">
                    {pair.moveNumber}.
                  </span>
                  <button
                    onClick={() => mode !== 'play' && onJumpToPly(pair.whitePly)}
                    className={`px-2.5 py-1.5 text-left transition ${
                      currentPly === pair.whitePly
                        ? 'bg-[#0f62fe] font-semibold text-[#ffffff]'
                        : 'text-[var(--cds-text-primary)] hover:bg-[var(--cds-layer-hover-01)]'
                    }`}
                  >
                    {pair.white}
                  </button>
                  {pair.black ? (
                    <button
                      onClick={() => mode !== 'play' && onJumpToPly(pair.blackPly)}
                      className={`px-2.5 py-1.5 text-left transition ${
                        currentPly === pair.blackPly
                          ? 'bg-[#0f62fe] font-semibold text-[#ffffff]'
                          : 'text-[var(--cds-text-primary)] hover:bg-[var(--cds-layer-hover-01)]'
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
