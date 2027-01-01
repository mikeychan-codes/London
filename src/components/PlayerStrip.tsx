import React from 'react';
import { ChessPiece } from './ChessPieces';

interface PlayerStripProps {
  name: string;
  subtitle?: string;
  color: 'w' | 'b';
  isTurn: boolean;
  capturedPieces: ('q' | 'r' | 'b' | 'n' | 'p')[];
  materialAdvantage: number; // positive if this player is ahead
}

export const PlayerStrip: React.FC<PlayerStripProps> = ({
  name,
  subtitle,
  color,
  isTurn,
  capturedPieces,
  materialAdvantage,
}) => {
  const capturedColor = color === 'w' ? 'b' : 'w';

  return (
    <div className="flex h-8 items-center justify-between gap-2 px-1">
      <div className="flex min-w-0 items-center gap-2">
        <span
          className={`h-2.5 w-2.5 shrink-0 border ${
            color === 'w'
              ? 'border-[#8d8d8d] bg-[#ffffff]'
              : 'border-[#525252] bg-[#161616]'
          }`}
        />
        <span className="truncate text-[13px] font-semibold tracking-[0.16px] text-[var(--cds-text-primary)]">
          {name}
        </span>
        {subtitle && (
          <span className="hidden truncate cds-caption text-[var(--cds-text-secondary)] sm:inline">
            {subtitle}
          </span>
        )}
        {isTurn && (
          <span
            title="To move"
            className="h-1.5 w-1.5 shrink-0 bg-[#0f62fe]"
          />
        )}
      </div>

      {/* Captured material + net advantage */}
      <div className="flex shrink-0 items-center gap-1">
        <div className="flex items-center -space-x-1.5">
          {capturedPieces.slice(0, 10).map((type, idx) => (
            <div key={`${type}-${idx}`} className="h-4 w-4">
              <ChessPiece type={type} color={capturedColor} />
            </div>
          ))}
        </div>
        {materialAdvantage > 0 && (
          <span className="ml-1 cds-mono text-[11px] font-semibold text-[var(--cds-text-secondary)]">
            +{materialAdvantage}
          </span>
        )}
      </div>
    </div>
  );
};
