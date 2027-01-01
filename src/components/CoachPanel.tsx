import React, { useState } from 'react';
import { BookMoveEntry, Variation } from '../data/repertoire';
import { EngineState, formatEval } from '../utils/stockfish';
import { MoveQuality } from '../utils/coaching';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Cpu,
  Dumbbell,
  Lightbulb,
  RotateCcw,
  Shuffle,
  Undo2,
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
  fen: string;
  bookMoves: BookMoveEntry[];
  engineEnabled: boolean;
  engineState: EngineState;
  lastMoveQuality: MoveQuality | null;
  drillStats: DrillStats;
  gauntletMode: boolean;
  botElo: number;
  botThinking: boolean;
  canUndoPlay: boolean;
  gameStatusText: string | null;
  onToggleEngine: () => void;
  onToggleGauntlet: (enabled: boolean) => void;
  onJumpToPly: (ply: number) => void;
  onPlaySan: (san: string) => void;
  onPlayUci: (uci: string) => void;
  onSetBotElo: (elo: number) => void;
  onUndoPlay: () => void;
  onStartPlayFromHere: () => void;
  onStartDrillCurrent: () => void;
  onRestartDrill: () => void;
  onNextVariation: () => void;
  onRequestHint: () => void;
  onOpenCatalog: () => void;
}

const ELO_PRESETS = [
  { label: '1100', elo: 1100 },
  { label: '1500', elo: 1500 },
  { label: '1900', elo: 1900 },
  { label: '2300', elo: 2300 },
  { label: 'Max', elo: 3000 },
];

type PanelTab = 'coach' | 'moves' | 'engine';

export const CoachPanel: React.FC<CoachPanelProps> = ({
  mode,
  variation,
  currentPly,
  historySan,
  fen,
  bookMoves,
  engineEnabled,
  engineState,
  lastMoveQuality,
  drillStats,
  gauntletMode,
  botElo,
  botThinking,
  canUndoPlay,
  gameStatusText,
  onToggleEngine,
  onToggleGauntlet,
  onJumpToPly,
  onPlaySan,
  onPlayUci,
  onSetBotElo,
  onUndoPlay,
  onStartPlayFromHere,
  onStartDrillCurrent,
  onRestartDrill,
  onNextVariation,
  onRequestHint,
  onOpenCatalog,
}) => {
  const [activeTab, setActiveTab] = useState<PanelTab>('coach');
  const [showPlans, setShowPlans] = useState<boolean>(false);
  const [copiedType, setCopiedType] = useState<'pgn' | 'fen' | null>(null);

  const activeMove =
    (mode === 'learn' || mode === 'drill') && currentPly > 0
      ? variation.moves[currentPly - 1]
      : null;

  const nextExpectedMove =
    mode === 'learn' && currentPly < variation.moves.length
      ? variation.moves[currentPly]
      : null;

  const totalPlies = variation.moves.length;
  const learnComplete = mode === 'learn' && currentPly >= totalPlies;
  const progressPct =
    totalPlies > 0 ? Math.round((Math.min(currentPly, totalPlies) / totalPlies) * 100) : 0;

  const hideTitleInGauntlet = mode === 'drill' && gauntletMode && currentPly < 6 && !drillStats.completed;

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

  const topEval = formatEval(engineState.lines[0]);

  const copyText = (text: string, type: 'pgn' | 'fen') => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 1600);
    }).catch(() => {});
  };

  const pgnString = movePairs
    .map((p) => `${p.moveNumber}. ${p.white ?? ''}${p.black ? ` ${p.black}` : ''}`)
    .join(' ');

  return (
    <div className="flex flex-col bg-[var(--cds-background)]">
      {/* Compact Variation Header + Switcher */}
      <div className="pb-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-[24px] bg-[var(--cds-tag-blue-bg)] px-2.5 py-0.5 cds-mono text-[11px] text-[var(--cds-tag-blue-text)]">
              {hideTitleInGauntlet ? '???' : variation.eco}
            </span>
            <span className="cds-caption text-[var(--cds-text-secondary)]">
              {hideTitleInGauntlet ? 'Blind Recognition' : variation.difficulty}
            </span>
          </div>

          <button
            onClick={onOpenCatalog}
            className="flex items-center gap-1.5 text-[13px] font-semibold tracking-[0.16px] text-[var(--cds-link-primary)] transition hover:text-[var(--cds-link-primary-hover)] hover:underline"
          >
            <span>Change variation</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>

        <h2 className="cds-display mt-2 text-[28px] leading-[1.18] text-[var(--cds-text-primary)] sm:text-[32px]">
          {mode === 'explorer'
            ? 'Opening Explorer'
            : hideTitleInGauntlet
            ? 'Random Opponent Gauntlet'
            : variation.name}
        </h2>
        <p className="mt-1 cds-body-short text-[var(--cds-text-secondary)]">
          {mode === 'explorer'
            ? 'Play any move to see London book theory and real-time Stockfish grading.'
            : hideTitleInGauntlet
            ? 'Identify Black’s response and play the exact London System refutation.'
            : variation.subtitle}
        </p>

        {/* Subtle Carbon Progress Strip for Learn / Drill */}
        {(mode === 'learn' || mode === 'drill') && (
          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between cds-caption text-[var(--cds-text-secondary)]">
              <span>
                Move {Math.ceil(Math.min(currentPly, totalPlies) / 2)} of {Math.ceil(totalPlies / 2)}
              </span>
              <span className="cds-mono">{progressPct}%</span>
            </div>
            <div className="h-1 w-full bg-[var(--cds-layer-02)]">
              <div
                className="h-full bg-[#0f62fe] transition-all duration-300"
                style={{ width: `${Math.max(2, progressPct)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Carbon Underline Panel Tabs: Coach | Moves | Stockfish */}
      <div className="flex border-b border-[var(--cds-border-subtle)]">
        <button
          onClick={() => setActiveTab('coach')}
          className={`relative h-10 px-4 text-[14px] tracking-[0.16px] transition ${
            activeTab === 'coach'
              ? 'font-semibold text-[var(--cds-text-primary)] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[#0f62fe]'
              : 'font-normal text-[var(--cds-text-secondary)] hover:text-[var(--cds-text-primary)]'
          }`}
        >
          Coach
        </button>
        <button
          onClick={() => setActiveTab('moves')}
          className={`relative h-10 px-4 text-[14px] tracking-[0.16px] transition ${
            activeTab === 'moves'
              ? 'font-semibold text-[var(--cds-text-primary)] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[#0f62fe]'
              : 'font-normal text-[var(--cds-text-secondary)] hover:text-[var(--cds-text-primary)]'
          }`}
        >
          Moves{' '}
          <span className="ml-1 cds-mono text-[11px] text-[var(--cds-text-secondary)]">
            {movesToDisplay.length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab('engine')}
          className={`relative flex h-10 items-center gap-1.5 px-4 text-[14px] tracking-[0.16px] transition ${
            activeTab === 'engine'
              ? 'font-semibold text-[var(--cds-text-primary)] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[#0f62fe]'
              : 'font-normal text-[var(--cds-text-secondary)] hover:text-[var(--cds-text-primary)]'
          }`}
        >
          <span>Stockfish</span>
          {engineEnabled && engineState.lines[0] && (
            <span className="cds-mono text-[11px] text-[var(--cds-link-primary)]">
              {topEval}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: FOCUSED COACH */}
      {activeTab === 'coach' && (
        <div className="pt-4 space-y-4">
          {/* LEARN MODE */}
          {mode === 'learn' && (
            <>
              <div className="bg-[var(--cds-layer-01)] p-5">
                {activeMove ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <span className="cds-mono text-[22px] font-semibold text-[var(--cds-link-primary)]">
                          {Math.ceil(currentPly / 2)}.{currentPly % 2 === 1 ? '' : '..'} {activeMove.san}
                        </span>
                        <span className="cds-caption text-[var(--cds-text-secondary)]">
                          {currentPly % 2 === 1 ? 'White’s move' : 'Black’s reply'}
                        </span>
                      </div>
                      {activeMove.keyIdea && (
                        <span className="rounded-[24px] bg-[var(--cds-tag-blue-bg)] px-2.5 py-1 text-[11px] text-[var(--cds-tag-blue-text)]">
                          {activeMove.keyIdea}
                        </span>
                      )}
                    </div>

                    <p className="mt-3 text-[15px] leading-[1.55] text-[var(--cds-text-primary)]">
                      {activeMove.comment}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="cds-caption font-semibold uppercase text-[var(--cds-link-primary)]">
                      The Big Idea
                    </div>
                    <p className="mt-2 text-[15px] leading-[1.55] text-[var(--cds-text-primary)]">
                      {variation.summary}
                    </p>
                  </>
                )}

                <div className="mt-5">
                  {nextExpectedMove ? (
                    <div className="space-y-2">
                      <button
                        onClick={() => onJumpToPly(currentPly + 1)}
                        className="flex h-12 w-full items-center justify-between bg-[var(--cds-button-primary)] px-4 text-[14px] font-normal tracking-[0.16px] text-[#ffffff] transition hover:bg-[var(--cds-button-primary-hover)] active:bg-[var(--cds-button-primary-active)]"
                      >
                        <span>
                          {currentPly === 0 ? 'Start lesson:' : 'Next move:'}{' '}
                          <strong className="cds-mono font-semibold">{nextExpectedMove.san}</strong>
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <p className="cds-caption text-[var(--cds-text-secondary)]">
                        Play <span className="cds-mono font-semibold">{nextExpectedMove.san}</span> on the board, press <span className="cds-mono">Space</span>, or press <span className="cds-mono">P</span> for auto-play.
                      </p>
                    </div>
                  ) : learnComplete ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--cds-support-success)]">
                        <CheckCircle2 className="h-4 w-4" />
                        Line complete — lock it into muscle memory
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <button
                          onClick={onStartDrillCurrent}
                          className="flex h-12 items-center justify-between bg-[var(--cds-button-primary)] px-4 text-[14px] text-[#ffffff] transition hover:bg-[var(--cds-button-primary-hover)]"
                        >
                          <span>Drill this line</span>
                          <Dumbbell className="h-4 w-4" />
                        </button>
                        <button
                          onClick={onStartPlayFromHere}
                          className="flex h-12 items-center justify-between bg-[var(--cds-button-secondary)] px-4 text-[14px] text-[#ffffff] transition hover:bg-[var(--cds-button-secondary-hover)]"
                        >
                          <span>Play Stockfish</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Collapsible Strategy & Trap Accordion */}
              <div className="border-t border-b border-[var(--cds-border-subtle)]">
                <button
                  onClick={() => setShowPlans((s) => !s)}
                  className="flex h-12 w-full items-center justify-between px-1 text-[14px] font-semibold tracking-[0.16px] text-[var(--cds-text-primary)] transition hover:text-[var(--cds-link-primary)]"
                >
                  <span>Key plans &amp; traps to watch</span>
                  {showPlans ? (
                    <ChevronUp className="h-4 w-4 text-[var(--cds-text-secondary)]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[var(--cds-text-secondary)]" />
                  )}
                </button>

                {showPlans && (
                  <div className="space-y-3 pb-4 pt-1">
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

                    <div className="flex items-start gap-2.5 border-l-[3px] border-l-[var(--cds-support-error)] bg-[var(--cds-layer-01)] p-3 cds-body-short text-[var(--cds-text-primary)]">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cds-support-error)]" />
                      <span>
                        <strong className="font-semibold">Trap to avoid: </strong>
                        {variation.trapsToWatch}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* DRILL MODE */}
          {mode === 'drill' && (
            <div className="space-y-4">
              {/* Single Line vs Random Opponent Gauntlet Toggle */}
              <div className="grid grid-cols-2 gap-[1px] border border-[var(--cds-border-subtle)] bg-[var(--cds-border-subtle)]">
                <button
                  onClick={() => onToggleGauntlet(false)}
                  className={`h-9 text-[13px] tracking-[0.16px] transition ${
                    !gauntletMode
                      ? 'bg-[#161616] font-semibold text-[#ffffff]'
                      : 'bg-[var(--cds-layer-01)] text-[var(--cds-text-secondary)] hover:text-[var(--cds-text-primary)]'
                  }`}
                >
                  Single variation
                </button>
                <button
                  onClick={() => onToggleGauntlet(true)}
                  className={`flex h-9 items-center justify-center gap-1.5 text-[13px] tracking-[0.16px] transition ${
                    gauntletMode
                      ? 'bg-[#0f62fe] font-semibold text-[#ffffff]'
                      : 'bg-[var(--cds-layer-01)] text-[var(--cds-text-secondary)] hover:text-[var(--cds-text-primary)]'
                  }`}
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>Random gauntlet</span>
                </button>
              </div>

              {/* Clean 3-Stat Strip */}
              <div className="grid grid-cols-3 gap-[1px] border border-[var(--cds-border-subtle)] bg-[var(--cds-border-subtle)]">
                <div className="bg-[var(--cds-layer-01)] p-3">
                  <div className="cds-caption text-[var(--cds-text-secondary)]">Accuracy</div>
                  <div className="cds-mono mt-1 text-[20px] font-semibold text-[var(--cds-support-success)]">
                    {accuracy}%
                  </div>
                </div>
                <div className="bg-[var(--cds-layer-01)] p-3">
                  <div className="cds-caption text-[var(--cds-text-secondary)]">Streak</div>
                  <div className="cds-mono mt-1 text-[20px] font-semibold text-[var(--cds-link-primary)]">
                    {drillStats.streak}
                  </div>
                </div>
                <div className="bg-[var(--cds-layer-01)] p-3">
                  <div className="cds-caption text-[var(--cds-text-secondary)]">Step</div>
                  <div className="cds-mono mt-1 text-[20px] font-semibold text-[var(--cds-text-primary)]">
                    {Math.min(currentPly, totalPlies)}/{totalPlies}
                  </div>
                </div>
              </div>

              {drillStats.completed ? (
                <div className="border-l-[3px] border-l-[var(--cds-support-success)] bg-[var(--cds-layer-01)] p-5">
                  <div className="flex items-center gap-2 text-[16px] font-semibold text-[var(--cds-support-success)]">
                    <CheckCircle2 className="h-5 w-5" />
                    {variation.name} mastered ({accuracy}%)
                  </div>
                  <p className="mt-2 cds-body-short text-[var(--cds-text-secondary)]">
                    {gauntletMode
                      ? 'Ready for the next surprise Black defense?'
                      : 'Advance to the next variation or spar against Stockfish from here.'}
                  </p>
                  <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      onClick={onNextVariation}
                      className="flex h-12 items-center justify-between bg-[var(--cds-button-primary)] px-4 text-[14px] text-[#ffffff] transition hover:bg-[var(--cds-button-primary-hover)]"
                    >
                      <span>{gauntletMode ? 'Next surprise line' : 'Next variation'}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      onClick={onStartPlayFromHere}
                      className="flex h-12 items-center justify-between bg-[var(--cds-button-secondary)] px-4 text-[14px] text-[#ffffff] transition hover:bg-[var(--cds-button-secondary-hover)]"
                    >
                      <span>Play Stockfish</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div
                    className={`border-l-[3px] bg-[var(--cds-layer-01)] p-5 ${
                      drillStats.lastMessageType === 'correct'
                        ? 'border-l-[var(--cds-support-success)]'
                        : drillStats.lastMessageType === 'wrong'
                        ? 'border-l-[var(--cds-support-error)]'
                        : drillStats.lastMessageType === 'hint'
                        ? 'border-l-[#0f62fe]'
                        : 'border-l-[var(--cds-border-strong)]'
                    }`}
                  >
                    <div className="text-[15px] font-semibold text-[var(--cds-text-primary)]">
                      {drillStats.lastMessage ?? 'Your turn as White — play the London System move.'}
                    </div>
                    {activeMove && drillStats.lastMessageType === 'correct' && (
                      <p className="mt-2 cds-body-short text-[var(--cds-text-secondary)]">
                        {activeMove.comment}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={onRequestHint}
                      className="flex h-12 items-center justify-between bg-[var(--cds-button-primary)] px-4 text-[14px] text-[#ffffff] transition hover:bg-[var(--cds-button-primary-hover)]"
                    >
                      <span>Show hint</span>
                      <Lightbulb className="h-4 w-4" />
                    </button>
                    <button
                      onClick={onRestartDrill}
                      className="flex h-12 items-center justify-between bg-[var(--cds-button-secondary)] px-4 text-[14px] text-[#ffffff] transition hover:bg-[var(--cds-button-secondary-hover)]"
                    >
                      <span>Restart</span>
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* EXPLORER MODE */}
          {mode === 'explorer' && (
            <div className="space-y-4">
              {/* Live Stockfish Move Quality Verdict */}
              {lastMoveQuality && (
                <div
                  style={{ borderLeftColor: lastMoveQuality.color }}
                  className="border-l-[3px] bg-[var(--cds-layer-01)] p-4"
                >
                  <div className="flex items-center gap-2">
                    <span
                      style={{ backgroundColor: lastMoveQuality.color }}
                      className="inline-flex h-5 min-w-[22px] items-center justify-center px-1.5 cds-mono text-[11px] font-semibold text-[#ffffff]"
                    >
                      {lastMoveQuality.symbol}
                    </span>
                    <span className="text-[14px] font-semibold text-[var(--cds-text-primary)]">
                      {lastMoveQuality.label}
                    </span>
                  </div>
                  <p className="mt-1.5 cds-body-short text-[var(--cds-text-secondary)]">
                    {lastMoveQuality.summary}
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <div className="cds-caption font-semibold uppercase text-[var(--cds-text-secondary)]">
                  London book moves from here
                </div>
                {bookMoves.length > 0 ? (
                  <div className="divide-y divide-[var(--cds-border-subtle)] border border-[var(--cds-border-subtle)]">
                    {bookMoves.map((bm) => (
                      <button
                        key={bm.san}
                        onClick={() => onPlaySan(bm.san)}
                        className="flex w-full items-start justify-between gap-3 bg-[var(--cds-layer-01)] p-3.5 text-left transition hover:bg-[var(--cds-layer-hover-01)]"
                      >
                        <div className="min-w-0">
                          <span className="cds-mono text-[15px] font-semibold text-[var(--cds-link-primary)]">
                            {bm.san}
                          </span>
                          <p className="mt-1 line-clamp-2 cds-caption text-[var(--cds-text-secondary)]">
                            {bm.comment}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-[24px] bg-[var(--cds-tag-gray-bg)] px-2.5 py-0.5 cds-mono text-[11px] text-[var(--cds-tag-gray-text)]">
                          {bm.variationNames.length}{' '}
                          {bm.variationNames.length === 1 ? 'line' : 'lines'}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="bg-[var(--cds-layer-01)] p-4 cds-body-short text-[var(--cds-text-secondary)]">
                    Out of London opening book. Open the{' '}
                    <button
                      onClick={() => setActiveTab('engine')}
                      className="font-semibold text-[var(--cds-link-primary)] underline"
                    >
                      Stockfish tab
                    </button>{' '}
                    to inspect top engine continuations.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PLAY VS STOCKFISH MODE */}
          {mode === 'play' && (
            <div className="space-y-4 bg-[var(--cds-layer-01)] p-5">
              <div>
                <div className="mb-2 flex items-center justify-between cds-caption">
                  <span className="uppercase text-[var(--cds-text-secondary)]">
                    Stockfish strength
                  </span>
                  <span className="cds-mono font-semibold text-[var(--cds-link-primary)]">
                    {botElo >= 3000 ? 'Full (3200+)' : `${botElo} ELO`}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-[1px] border border-[var(--cds-border-subtle)] bg-[var(--cds-border-subtle)]">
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
                <div className="border-l-[3px] border-l-[#0f62fe] bg-[var(--cds-background)] p-4 text-[14px] font-semibold text-[var(--cds-text-primary)]">
                  {gameStatusText}
                </div>
              ) : (
                <div className="flex items-center justify-between bg-[var(--cds-background)] px-4 py-3.5 text-[14px] text-[var(--cds-text-primary)]">
                  <span>
                    {botThinking
                      ? 'Stockfish 17.1 is thinking...'
                      : 'Your turn as White — play on the board.'}
                  </span>
                  {botThinking && <span className="h-2.5 w-2.5 animate-ping bg-[#0f62fe]" />}
                </div>
              )}

              <button
                onClick={onUndoPlay}
                disabled={!canUndoPlay || botThinking}
                className="flex h-10 w-full items-center justify-between bg-[var(--cds-button-secondary)] px-4 text-[14px] text-[#ffffff] transition hover:bg-[var(--cds-button-secondary-hover)] disabled:opacity-40"
              >
                <span>Take back last move</span>
                <Undo2 className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CLEAN MOVE LIST + PGN/FEN EXPORT */}
      {activeTab === 'moves' && (
        <div className="pt-4 space-y-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => copyText(pgnString, 'pgn')}
              className="flex h-9 flex-1 items-center justify-center gap-1.5 border border-[var(--cds-border-subtle)] bg-[var(--cds-layer-01)] px-3 cds-caption font-semibold text-[var(--cds-text-primary)] transition hover:bg-[var(--cds-layer-hover-01)]"
            >
              {copiedType === 'pgn' ? <Check className="h-3.5 w-3.5 text-[#24a148]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedType === 'pgn' ? 'PGN copied' : 'Copy PGN'}</span>
            </button>
            <button
              onClick={() => copyText(fen, 'fen')}
              className="flex h-9 flex-1 items-center justify-center gap-1.5 border border-[var(--cds-border-subtle)] bg-[var(--cds-layer-01)] px-3 cds-caption font-semibold text-[var(--cds-text-primary)] transition hover:bg-[var(--cds-layer-hover-01)]"
            >
              {copiedType === 'fen' ? <Check className="h-3.5 w-3.5 text-[#24a148]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedType === 'fen' ? 'FEN copied' : 'Copy FEN'}</span>
            </button>
          </div>

          {movePairs.length === 0 ? (
            <div className="bg-[var(--cds-layer-01)] p-4 cds-body-short text-[var(--cds-text-secondary)]">
              Starting position — play a move or step forward.
            </div>
          ) : (
            <div className="max-h-[400px] overflow-y-auto border border-[var(--cds-border-subtle)]">
              <div className="grid grid-cols-[44px_1fr_1fr] divide-y divide-[var(--cds-border-subtle)] cds-mono text-[14px]">
                {movePairs.map((pair) => (
                  <React.Fragment key={pair.moveNumber}>
                    <span className="bg-[var(--cds-layer-01)] px-3 py-2 text-[var(--cds-text-secondary)]">
                      {pair.moveNumber}.
                    </span>
                    <button
                      onClick={() => mode !== 'play' && onJumpToPly(pair.whitePly)}
                      className={`px-3 py-2 text-left transition ${
                        currentPly === pair.whitePly
                          ? 'bg-[#0f62fe] font-semibold text-[#ffffff]'
                          : 'bg-[var(--cds-background)] text-[var(--cds-text-primary)] hover:bg-[var(--cds-layer-hover-01)]'
                      }`}
                    >
                      {pair.white}
                    </button>
                    {pair.black ? (
                      <button
                        onClick={() => mode !== 'play' && onJumpToPly(pair.blackPly)}
                        className={`px-3 py-2 text-left transition ${
                          currentPly === pair.blackPly
                            ? 'bg-[#0f62fe] font-semibold text-[#ffffff]'
                            : 'bg-[var(--cds-background)] text-[var(--cds-text-primary)] hover:bg-[var(--cds-layer-hover-01)]'
                        }`}
                      >
                        {pair.black}
                      </button>
                    ) : (
                      <span className="bg-[var(--cds-background)]" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LIVE STOCKFISH 17.1 */}
      {activeTab === 'engine' && (
        <div className="pt-4 space-y-4">
          <div className="bg-[var(--cds-layer-01)] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-[var(--cds-link-primary)]" />
                <span className="text-[14px] font-semibold text-[var(--cds-text-primary)]">
                  Stockfish 17.1 WASM
                </span>
                {engineEnabled && (
                  <span className="cds-mono text-[12px] text-[var(--cds-text-secondary)]">
                    {engineState.status === 'loading' ? 'Loading...' : `depth ${engineState.depth}`}
                  </span>
                )}
              </div>

              <button
                onClick={onToggleEngine}
                className={`h-8 px-3.5 cds-mono text-[12px] font-semibold transition ${
                  engineEnabled
                    ? 'bg-[#0f62fe] text-[#ffffff]'
                    : 'bg-[var(--cds-layer-02)] text-[var(--cds-text-secondary)]'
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
                      ? 'Live analysis is paused while sparring vs Stockfish.'
                      : 'Analyzing position...'}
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
                          className={`flex w-full items-center gap-3 bg-[var(--cds-background)] px-3 py-2.5 text-left transition ${
                            mode === 'explorer' || mode === 'learn'
                              ? 'hover:bg-[var(--cds-layer-hover-01)] cursor-pointer'
                              : 'cursor-default'
                          }`}
                        >
                          <span
                            className={`w-14 shrink-0 py-0.5 text-center cds-mono text-[12px] font-semibold ${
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

          {mode !== 'play' && (
            <button
              onClick={onStartPlayFromHere}
              className="flex h-12 w-full items-center justify-between bg-[var(--cds-button-secondary)] px-4 text-[14px] text-[#ffffff] transition hover:bg-[var(--cds-button-secondary-hover)]"
            >
              <span>Play vs Stockfish from this position</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
