import React from 'react';
import { EngineLine, evalToWhitePercent, formatEval } from '../utils/stockfish';

interface EvalBarProps {
  topLine?: EngineLine;
  flipped?: boolean;
  orientation: 'vertical' | 'horizontal';
  enabled: boolean;
}

export const EvalBar: React.FC<EvalBarProps> = ({
  topLine,
  flipped = false,
  orientation,
  enabled,
}) => {
  const whitePct = enabled ? evalToWhitePercent(topLine) : 50;
  const label = enabled ? formatEval(topLine) : 'OFF';
  const whiteAdvantage = (topLine?.scoreCp ?? 0) >= 0 && (topLine?.mate ?? 1) > 0;

  if (orientation === 'horizontal') {
    const leftPct = flipped ? 100 - whitePct : whitePct;
    return (
      <div className="relative h-6 w-full overflow-hidden rounded-lg border border-slate-700/60 bg-[#1e2430] shadow-inner">
        <div
          className="h-full transition-all duration-500 ease-out"
          style={{
            width: `${leftPct}%`,
            backgroundColor: flipped ? '#1e2430' : '#f1efe9',
          }}
        />
        {flipped && (
          <div
            className="absolute right-0 top-0 h-full bg-[#f1efe9] transition-all duration-500 ease-out"
            style={{ width: `${whitePct}%` }}
          />
        )}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-between px-2.5 text-[11px] font-bold font-mono-chess">
          <span className={whiteAdvantage ? 'text-slate-900' : 'text-slate-400'}>
            {whiteAdvantage ? label : ''}
          </span>
          <span className="rounded-full bg-slate-900/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-200">
            SF 17.1 {topLine ? `d${topLine.depth}` : ''}
          </span>
          <span className={!whiteAdvantage ? 'text-slate-100' : 'text-slate-500'}>
            {!whiteAdvantage ? label : ''}
          </span>
        </div>
      </div>
    );
  }

  // Vertical bar for desktop
  return (
    <div
      className="relative flex h-full w-7 shrink-0 flex-col overflow-hidden rounded-lg border border-slate-700/70 bg-[#1d222c] shadow-lg select-none"
      title={`Stockfish 17.1 Evaluation: ${label}`}
    >
      {/* White bar anchored bottom (normal) or top (flipped) */}
      <div
        className={`absolute left-0 right-0 bg-[#f1efe9] transition-all duration-500 ease-out ${
          flipped ? 'top-0' : 'bottom-0'
        }`}
        style={{ height: `${whitePct}%` }}
      />
      {/* Midline marker */}
      <div className="pointer-events-none absolute left-0 right-0 top-1/2 h-[1px] bg-amber-500/45" />

      {/* Top label (Black advantage when not flipped) */}
      <div className="pointer-events-none relative z-10 flex h-full flex-col items-center justify-between py-1.5 text-[10px] font-bold font-mono-chess leading-none">
        <span className={flipped ? 'text-slate-900' : 'text-slate-200'}>
          {flipped ? (whiteAdvantage ? label : '') : !whiteAdvantage ? label : ''}
        </span>
        <span className={flipped ? 'text-slate-200' : 'text-slate-900'}>
          {flipped ? (!whiteAdvantage ? label : '') : whiteAdvantage ? label : ''}
        </span>
      </div>
    </div>
  );
};
