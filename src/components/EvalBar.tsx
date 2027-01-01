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
      <div className="relative h-7 w-full overflow-hidden border border-[var(--cds-border-subtle)] bg-[#161616] select-none">
        <div
          className="h-full transition-all duration-300 ease-out"
          style={{
            width: `${leftPct}%`,
            backgroundColor: flipped ? '#161616' : '#ffffff',
          }}
        />
        {flipped && (
          <div
            className="absolute right-0 top-0 h-full bg-[#ffffff] transition-all duration-300 ease-out"
            style={{ width: `${whitePct}%` }}
          />
        )}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-between px-2 cds-mono text-[11px] font-semibold">
          <span className={whiteAdvantage ? 'text-[#161616]' : 'text-[#8d8d8d]'}>
            {whiteAdvantage ? label : ''}
          </span>
          <span className="bg-[#161616] px-2 py-0.5 text-[10px] font-normal uppercase tracking-[0.32px] text-[#f4f4f4]">
            Stockfish 17.1 {topLine ? `d${topLine.depth}` : ''}
          </span>
          <span className={!whiteAdvantage ? 'text-[#ffffff]' : 'text-[#6f6f6f]'}>
            {!whiteAdvantage ? label : ''}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex h-full w-7 shrink-0 flex-col overflow-hidden border border-[var(--cds-border-subtle)] bg-[#161616] select-none"
      title={`Stockfish 17.1 Evaluation: ${label}`}
    >
      <div
        className={`absolute left-0 right-0 bg-[#ffffff] transition-all duration-300 ease-out ${
          flipped ? 'top-0' : 'bottom-0'
        }`}
        style={{ height: `${whitePct}%` }}
      />
      <div className="pointer-events-none absolute left-0 right-0 top-1/2 h-[1px] bg-[#0f62fe]" />

      <div className="pointer-events-none relative z-10 flex h-full flex-col items-center justify-between py-1.5 cds-mono text-[10px] font-semibold leading-none">
        <span className={flipped ? 'text-[#161616]' : 'text-[#f4f4f4]'}>
          {flipped ? (whiteAdvantage ? label : '') : !whiteAdvantage ? label : ''}
        </span>
        <span className={flipped ? 'text-[#f4f4f4]' : 'text-[#161616]'}>
          {flipped ? (!whiteAdvantage ? label : '') : whiteAdvantage ? label : ''}
        </span>
      </div>
    </div>
  );
};
