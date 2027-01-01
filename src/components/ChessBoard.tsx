import React, { useMemo, useRef, useState } from 'react';
import { Chess, Square } from 'chess.js';
import { ChessPiece } from './ChessPieces';
import { ArrowColor } from '../data/repertoire';

export type BoardThemeId = 'walnut' | 'emerald' | 'slate' | 'marble';

export interface BoardTheme {
  id: BoardThemeId;
  name: string;
  light: string;
  dark: string;
  coordLight: string;
  coordDark: string;
  lastMoveLight: string;
  lastMoveDark: string;
}

export const BOARD_THEMES: Record<BoardThemeId, BoardTheme> = {
  walnut: {
    id: 'walnut',
    name: 'Tournament Walnut',
    light: '#ecd9b9',
    dark: '#ae7c52',
    coordLight: '#8c5e38',
    coordDark: '#f5e8d0',
    lastMoveLight: '#f4d36c',
    lastMoveDark: '#c99c38',
  },
  emerald: {
    id: 'emerald',
    name: 'Club Emerald',
    light: '#ebecd0',
    dark: '#739552',
    coordLight: '#5a7a3e',
    coordDark: '#ebecd0',
    lastMoveLight: '#f6f669',
    lastMoveDark: '#baca2b',
  },
  slate: {
    id: 'slate',
    name: 'Midnight Slate',
    light: '#cfd8e3',
    dark: '#60758f',
    coordLight: '#475a72',
    coordDark: '#e2e8f0',
    lastMoveLight: '#e9d27a',
    lastMoveDark: '#9e9752',
  },
  marble: {
    id: 'marble',
    name: 'Classic Ivory',
    light: '#f0ece1',
    dark: '#9b8d79',
    coordLight: '#736756',
    coordDark: '#f5f2ea',
    lastMoveLight: '#edd479',
    lastMoveDark: '#bfa347',
  },
};

export interface BoardArrow {
  from: string;
  to: string;
  color: ArrowColor;
  dashed?: boolean;
}

interface ChessBoardProps {
  fen: string;
  flipped?: boolean;
  themeId?: BoardThemeId;
  interactive?: boolean;
  allowedColor?: 'w' | 'b' | 'both';
  lastMove?: { from: string; to: string } | null;
  arrows?: BoardArrow[];
  hintSquare?: string | null;
  feedback?: { type: 'correct' | 'wrong'; square: string } | null;
  onMove: (from: string, to: string, promotion?: string) => boolean;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

const ARROW_COLORS: Record<ArrowColor, string> = {
  green: 'rgba(52, 211, 153, 0.85)',
  amber: 'rgba(245, 158, 11, 0.88)',
  sky: 'rgba(56, 189, 248, 0.85)',
  rose: 'rgba(244, 63, 94, 0.85)',
};

function squareToCoords(sq: string, flipped: boolean): { x: number; y: number } {
  const fileIdx = sq.charCodeAt(0) - 97; // 0..7
  const rankIdx = 8 - parseInt(sq[1], 10); // 0..7 (8 is top)
  const col = flipped ? 7 - fileIdx : fileIdx;
  const row = flipped ? 7 - rankIdx : rankIdx;
  return { x: col * 100 + 50, y: row * 100 + 50 };
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  flipped = false,
  themeId = 'walnut',
  interactive = true,
  allowedColor = 'both',
  lastMove = null,
  arrows = [],
  hintSquare = null,
  feedback = null,
  onMove,
}) => {
  const theme = BOARD_THEMES[themeId];
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: string; to: string; color: 'w' | 'b' } | null>(null);
  const [dragging, setDragging] = useState<{
    square: string;
    piece: { type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k'; color: 'w' | 'b' };
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const legalMovesForSelected = useMemo(() => {
    if (!selectedSquare) return [];
    try {
      return chess.moves({ square: selectedSquare as Square, verbose: true });
    } catch {
      return [];
    }
  }, [chess, selectedSquare]);

  const legalTargetMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const m of legalMovesForSelected) {
      map.set(m.to, Boolean(m.captured));
    }
    return map;
  }, [legalMovesForSelected]);

  const checkKingSquare = useMemo(() => {
    if (!chess.inCheck()) return null;
    const turn = chess.turn();
    const board = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.type === 'k' && p.color === turn) {
          return p.square;
        }
      }
    }
    return null;
  }, [chess]);

  const canMoveColor = (color: 'w' | 'b') => {
    if (!interactive) return false;
    if (chess.turn() !== color) return false;
    if (allowedColor !== 'both' && allowedColor !== color) return false;
    return true;
  };

  const tryExecuteMove = (from: string, to: string) => {
    const matching = chess
      .moves({ square: from as Square, verbose: true })
      .filter((m) => m.to === to);

    if (matching.length === 0) return false;

    const isPromotion = matching.some((m) => m.promotion);
    if (isPromotion) {
      setPendingPromotion({ from, to, color: chess.turn() });
      setSelectedSquare(null);
      return true;
    }

    const ok = onMove(from, to);
    setSelectedSquare(null);
    return ok;
  };

  const getSquareFromPoint = (clientX: number, clientY: number): string | null => {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
      return null;
    }
    const col = Math.floor(((clientX - rect.left) / rect.width) * 8);
    const row = Math.floor(((clientY - rect.top) / rect.height) * 8);
    const file = flipped ? FILES[7 - col] : FILES[col];
    const rank = flipped ? RANKS[7 - row] : RANKS[row];
    if (!file || !rank) return null;
    return `${file}${rank}`;
  };

  const handlePointerDown = (e: React.PointerEvent, square: string) => {
    if (e.button !== 0 || pendingPromotion) return;
    const piece = chess.get(square as Square);

    // If a square is already selected and user taps a legal target, execute immediately
    if (selectedSquare && legalTargetMap.has(square)) {
      tryExecuteMove(selectedSquare, square);
      return;
    }

    if (piece && canMoveColor(piece.color)) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setSelectedSquare(square);
      setDragging({
        square,
        piece: { type: piece.type, color: piece.color },
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
      });
    } else {
      setSelectedSquare(null);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const dist = Math.hypot(e.clientX - dragging.startX, e.clientY - dragging.startY);
    setDragging((prev) =>
      prev
        ? {
            ...prev,
            x: e.clientX,
            y: e.clientY,
            moved: prev.moved || dist > 6,
          }
        : null
    );
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!dragging) return;
    const { square: from, moved } = dragging;
    setDragging(null);

    if (moved) {
      const targetSquare = getSquareFromPoint(e.clientX, e.clientY);
      if (targetSquare && targetSquare !== from) {
        tryExecuteMove(from, targetSquare);
      }
    }
  };

  const displayRanks = flipped ? [...RANKS].reverse() : RANKS;
  const displayFiles = flipped ? [...FILES].reverse() : FILES;

  return (
    <div
      ref={boardRef}
      className={`relative aspect-square w-full select-none overflow-hidden rounded-xl border-2 border-slate-700/80 shadow-[0_20px_60px_rgba(0,0,0,0.65)] touch-none ${
        feedback?.type === 'wrong' ? 'animate-shake' : ''
      }`}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => setDragging(null)}
    >
      {/* 8x8 Grid */}
      <div className="grid h-full w-full grid-cols-8 grid-rows-8">
        {displayRanks.map((rank, rIdx) =>
          displayFiles.map((file, cIdx) => {
            const square = `${file}${rank}`;
            const fileOriginal = FILES.indexOf(file);
            const rankOriginal = RANKS.indexOf(rank);
            const isLight = (fileOriginal + rankOriginal) % 2 === 0;
            const piece = chess.get(square as Square);

            const isSelected = selectedSquare === square;
            const isLastMove = lastMove?.from === square || lastMove?.to === square;
            const isLegalTarget = legalTargetMap.has(square);
            const isLegalCapture = legalTargetMap.get(square) === true;
            const isCheckKing = checkKingSquare === square;
            const isHint = hintSquare === square;
            const isFeedbackSq = feedback?.square === square;
            const isBeingDragged = dragging?.moved && dragging.square === square;

            let bgColor = isLight ? theme.light : theme.dark;
            if (isLastMove) {
              bgColor = isLight ? theme.lastMoveLight : theme.lastMoveDark;
            }

            return (
              <div
                key={square}
                onPointerDown={(e) => handlePointerDown(e, square)}
                style={{ backgroundColor: bgColor }}
                className="relative flex items-center justify-center cursor-pointer"
              >
                {/* Selected highlight */}
                {isSelected && (
                  <div className="pointer-events-none absolute inset-0 bg-amber-400/45 ring-2 ring-inset ring-amber-300/80" />
                )}

                {/* Hint pulse */}
                {isHint && (
                  <div className="pointer-events-none absolute inset-0 bg-emerald-400/40 ring-2 ring-inset ring-emerald-300 animate-pulse" />
                )}

                {/* Check glow */}
                {isCheckKing && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(239,68,68,0.85) 0%, rgba(220,38,38,0.5) 55%, rgba(220,38,38,0) 80%)',
                    }}
                  />
                )}

                {/* Move feedback flash */}
                {isFeedbackSq && feedback?.type === 'correct' && (
                  <div className="pointer-events-none absolute inset-0 bg-emerald-400/45 ring-2 ring-inset ring-emerald-300" />
                )}
                {isFeedbackSq && feedback?.type === 'wrong' && (
                  <div className="pointer-events-none absolute inset-0 bg-rose-500/55 ring-2 ring-inset ring-rose-300" />
                )}

                {/* Legal move dot or capture ring */}
                {isLegalTarget && !isLegalCapture && (
                  <div className="pointer-events-none z-10 h-[30%] w-[30%] rounded-full bg-slate-900/28" />
                )}
                {isLegalTarget && isLegalCapture && (
                  <div className="pointer-events-none absolute inset-[6%] z-10 rounded-full border-[5px] border-slate-900/30" />
                )}

                {/* Piece */}
                {piece && !isBeingDragged && (
                  <div className="relative z-10 h-[86%] w-[86%] transition-transform duration-100">
                    <ChessPiece type={piece.type} color={piece.color} />
                  </div>
                )}

                {/* Coordinates */}
                {cIdx === 0 && (
                  <span
                    style={{ color: isLight ? theme.coordLight : theme.coordDark }}
                    className="pointer-events-none absolute left-1 top-0.5 text-[10px] font-bold leading-none opacity-85"
                  >
                    {rank}
                  </span>
                )}
                {rIdx === 7 && (
                  <span
                    style={{ color: isLight ? theme.coordLight : theme.coordDark }}
                    className="pointer-events-none absolute bottom-0.5 right-1 text-[10px] font-bold leading-none opacity-85"
                  >
                    {file}
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* SVG Arrows Overlay */}
      {arrows.length > 0 && (
        <svg
          viewBox="0 0 800 800"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        >
          <defs>
            {(['green', 'amber', 'sky', 'rose'] as ArrowColor[]).map((c) => (
              <marker
                key={c}
                id={`arrowhead-${c}`}
                markerWidth="4.2"
                markerHeight="4.2"
                refX="2.4"
                refY="2.1"
                orient="auto"
              >
                <polygon points="0 0, 4.2 2.1, 0 4.2" fill={ARROW_COLORS[c]} />
              </marker>
            ))}
          </defs>
          {arrows.map((arrow, idx) => {
            const p1 = squareToCoords(arrow.from, flipped);
            const p2 = squareToCoords(arrow.to, flipped);
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const len = Math.hypot(dx, dy);
            if (len < 1) return null;
            const ux = dx / len;
            const uy = dy / len;
            const startX = p1.x + ux * 18;
            const startY = p1.y + uy * 18;
            const endX = p2.x - ux * 24;
            const endY = p2.y - uy * 24;

            return (
              <line
                key={`${arrow.from}-${arrow.to}-${arrow.color}-${idx}`}
                x1={startX}
                y1={startY}
                x2={endX}
                y2={endY}
                stroke={ARROW_COLORS[arrow.color]}
                strokeWidth="15"
                strokeLinecap="round"
                strokeDasharray={arrow.dashed ? '18 14' : undefined}
                markerEnd={`url(#arrowhead-${arrow.color})`}
              />
            );
          })}
        </svg>
      )}

      {/* Floating dragged piece */}
      {dragging && dragging.moved && (
        <div
          className="pointer-events-none fixed z-50 h-14 w-14 -translate-x-1/2 -translate-y-1/2 sm:h-16 sm:w-16"
          style={{ left: dragging.x, top: dragging.y }}
        >
          <ChessPiece type={dragging.piece.type} color={dragging.piece.color} />
        </div>
      )}

      {/* Pawn Promotion Modal */}
      {pendingPromotion && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs">
          <div className="rounded-xl border border-amber-500/40 bg-slate-900 p-4 shadow-2xl">
            <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wider text-amber-300">
              Promote Pawn
            </p>
            <div className="flex gap-2">
              {(['q', 'r', 'b', 'n'] as const).map((promo) => (
                <button
                  key={promo}
                  onClick={() => {
                    onMove(pendingPromotion.from, pendingPromotion.to, promo);
                    setPendingPromotion(null);
                  }}
                  className="h-14 w-14 rounded-lg border border-slate-700 bg-slate-800 p-1.5 transition hover:border-amber-400 hover:bg-slate-700"
                >
                  <ChessPiece type={promo} color={pendingPromotion.color} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
