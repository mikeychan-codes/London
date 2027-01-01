import React, { useMemo, useRef, useState } from 'react';
import { Chess, Square } from 'chess.js';
import { ChessPiece } from './ChessPieces';
import { ArrowColor } from '../data/repertoire';
import { MoveQuality } from '../utils/coaching';

export type BoardThemeId = 'carbon' | 'walnut' | 'emerald' | 'marble';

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
  carbon: {
    id: 'carbon',
    name: 'Carbon Slate',
    light: '#eef2f6',
    dark: '#75889e',
    coordLight: '#525252',
    coordDark: '#ffffff',
    lastMoveLight: '#d0e2ff',
    lastMoveDark: '#4589ff',
  },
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
  marble: {
    id: 'marble',
    name: 'Monochrome Gray',
    light: '#f4f4f4',
    dark: '#8d8d8d',
    coordLight: '#525252',
    coordDark: '#ffffff',
    lastMoveLight: '#d0e2ff',
    lastMoveDark: '#4589ff',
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
  moveBadge?: { square: string; quality: MoveQuality } | null;
  arrows?: BoardArrow[];
  hintSquare?: string | null;
  feedback?: { type: 'correct' | 'wrong'; square: string } | null;
  onMove: (from: string, to: string, promotion?: string) => boolean;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

const ARROW_COLORS: Record<ArrowColor, string> = {
  green: 'rgba(36, 161, 72, 0.88)',
  amber: 'rgba(241, 194, 27, 0.92)',
  sky: 'rgba(15, 98, 254, 0.88)',
  rose: 'rgba(218, 30, 40, 0.88)',
};

function squareToGrid(sq: string, flipped: boolean): { col: number; row: number } {
  const fileIdx = sq.charCodeAt(0) - 97;
  const rankIdx = 8 - parseInt(sq[1], 10);
  return {
    col: flipped ? 7 - fileIdx : fileIdx,
    row: flipped ? 7 - rankIdx : rankIdx,
  };
}

function squareToCoords(sq: string, flipped: boolean): { x: number; y: number } {
  const { col, row } = squareToGrid(sq, flipped);
  return { x: col * 100 + 50, y: row * 100 + 50 };
}

interface TrackedPiece {
  id: string;
  square: string;
  type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
  color: 'w' | 'b';
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  flipped = false,
  themeId = 'carbon',
  interactive = true,
  allowedColor = 'both',
  lastMove = null,
  moveBadge = null,
  arrows = [],
  hintSquare = null,
  feedback = null,
  onMove,
}) => {
  const theme = BOARD_THEMES[themeId] ?? BOARD_THEMES.carbon;
  const boardRef = useRef<HTMLDivElement | null>(null);
  const prevPiecesRef = useRef<TrackedPiece[]>([]);
  const nextUidRef = useRef<number>(1);

  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [userArrows, setUserArrows] = useState<BoardArrow[]>([]);
  const [rightDragFrom, setRightDragFrom] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: string;
    to: string;
    color: 'w' | 'b';
  } | null>(null);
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

  // Stable piece identity tracking for silky 60fps CSS translate3d gliding!
  const trackedPieces = useMemo<TrackedPiece[]>(() => {
    const board = chess.board();
    const currentRaw: Omit<TrackedPiece, 'id'>[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p) {
          currentRaw.push({ square: p.square, type: p.type, color: p.color });
        }
      }
    }

    const prev = prevPiecesRef.current;
    const usedPrevIds = new Set<string>();
    const assigned = new Map<string, TrackedPiece>();

    // Pass 1: exact same square + type + color (stationary pieces keep identity)
    for (const p of currentRaw) {
      const match = prev.find(
        (old) =>
          !usedPrevIds.has(old.id) &&
          old.square === p.square &&
          old.type === p.type &&
          old.color === p.color
      );
      if (match) {
        usedPrevIds.add(match.id);
        assigned.set(p.square, { ...p, id: match.id });
      }
    }

    // Pass 2: moved pieces (match same type + color by closest Manhattan distance)
    for (const p of currentRaw) {
      if (assigned.has(p.square)) continue;
      const candidates = prev.filter(
        (old) => !usedPrevIds.has(old.id) && old.type === p.type && old.color === p.color
      );
      if (candidates.length > 0) {
        const pCol = p.square.charCodeAt(0);
        const pRow = parseInt(p.square[1], 10);
        candidates.sort((a, b) => {
          const da = Math.abs(a.square.charCodeAt(0) - pCol) + Math.abs(parseInt(a.square[1], 10) - pRow);
          const db = Math.abs(b.square.charCodeAt(0) - pCol) + Math.abs(parseInt(b.square[1], 10) - pRow);
          return da - db;
        });
        const best = candidates[0];
        usedPrevIds.add(best.id);
        assigned.set(p.square, { ...p, id: best.id });
      } else {
        // Newly promoted piece or initial render
        const id = `${p.color}${p.type}-${nextUidRef.current++}`;
        assigned.set(p.square, { ...p, id });
      }
    }

    const result = Array.from(assigned.values());
    prevPiecesRef.current = result;
    return result;
  }, [chess]);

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
    if (pendingPromotion) return;

    // Right-click arrow drawing on desktop
    if (e.button === 2) {
      setRightDragFrom(square);
      return;
    }

    if (e.button !== 0) return;

    if (userArrows.length > 0) setUserArrows([]);

    const piece = chess.get(square as Square);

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
    if (e.button === 2 && rightDragFrom) {
      const targetSquare = getSquareFromPoint(e.clientX, e.clientY);
      if (targetSquare && targetSquare !== rightDragFrom) {
        setUserArrows((prev) => {
          const exists = prev.some((a) => a.from === rightDragFrom && a.to === targetSquare);
          if (exists) {
            return prev.filter((a) => !(a.from === rightDragFrom && a.to === targetSquare));
          }
          return [...prev, { from: rightDragFrom, to: targetSquare, color: 'amber' }];
        });
      }
      setRightDragFrom(null);
      return;
    }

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
  const allArrows = [...arrows, ...userArrows];

  return (
    <div
      ref={boardRef}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative aspect-square w-full select-none overflow-hidden border border-[var(--cds-border-subtle)] touch-none ${
        feedback?.type === 'wrong' ? 'animate-shake' : ''
      }`}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        setDragging(null);
        setRightDragFrom(null);
      }}
    >
      {/* 8x8 Square Background Grid */}
      <div className="grid h-full w-full grid-cols-8 grid-rows-8">
        {displayRanks.map((rank, rIdx) =>
          displayFiles.map((file, cIdx) => {
            const square = `${file}${rank}`;
            const fileOriginal = FILES.indexOf(file);
            const rankOriginal = RANKS.indexOf(rank);
            const isLight = (fileOriginal + rankOriginal) % 2 === 0;

            const isSelected = selectedSquare === square;
            const isLastMove = lastMove?.from === square || lastMove?.to === square;
            const isLegalTarget = legalTargetMap.has(square);
            const isLegalCapture = legalTargetMap.get(square) === true;
            const isCheckKing = checkKingSquare === square;
            const isHint = hintSquare === square;
            const isFeedbackSq = feedback?.square === square;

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
                {isSelected && (
                  <div className="pointer-events-none absolute inset-0 bg-[#0f62fe]/25 ring-2 ring-inset ring-[#0f62fe]" />
                )}

                {isHint && (
                  <div className="pointer-events-none absolute inset-0 bg-[#24a148]/30 ring-2 ring-inset ring-[#24a148]" />
                )}

                {isCheckKing && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(218,30,40,0.85) 0%, rgba(218,30,40,0.45) 58%, rgba(218,30,40,0) 82%)',
                    }}
                  />
                )}

                {isFeedbackSq && feedback?.type === 'correct' && (
                  <div className="pointer-events-none absolute inset-0 bg-[#24a148]/35 ring-2 ring-inset ring-[#24a148]" />
                )}
                {isFeedbackSq && feedback?.type === 'wrong' && (
                  <div className="pointer-events-none absolute inset-0 bg-[#da1e28]/45 ring-2 ring-inset ring-[#da1e28]" />
                )}

                {isLegalTarget && !isLegalCapture && (
                  <div className="pointer-events-none z-20 h-[28%] w-[28%] rounded-full bg-[#161616]/28" />
                )}
                {isLegalTarget && isLegalCapture && (
                  <div className="pointer-events-none absolute inset-[6%] z-20 rounded-full border-[5px] border-[#161616]/32" />
                )}

                {cIdx === 0 && (
                  <span
                    style={{ color: isLight ? theme.coordLight : theme.coordDark }}
                    className="pointer-events-none absolute left-1 top-0.5 cds-mono text-[10px] font-semibold leading-none"
                  >
                    {rank}
                  </span>
                )}
                {rIdx === 7 && (
                  <span
                    style={{ color: isLight ? theme.coordLight : theme.coordDark }}
                    className="pointer-events-none absolute bottom-0.5 right-1 cds-mono text-[10px] font-semibold leading-none"
                  >
                    {file}
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* 60fps GPU-Accelerated Animated Piece Layer */}
      <div className="pointer-events-none absolute inset-0 z-10">
        {trackedPieces.map((p) => {
          const isBeingDragged = dragging?.moved && dragging.square === p.square;
          if (isBeingDragged) return null;
          const { col, row } = squareToGrid(p.square, flipped);
          return (
            <div
              key={p.id}
              style={{
                width: '12.5%',
                height: '12.5%',
                transform: `translate3d(${col * 100}%, ${row * 100}%, 0)`,
                transition: 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                willChange: 'transform',
              }}
              className="absolute left-0 top-0 flex items-center justify-center"
            >
              <div className="h-[86%] w-[86%]">
                <ChessPiece type={p.type} color={p.color} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Move Quality Badge on Destination Square (★, ✓, ?!, ?, ??) */}
      {moveBadge && (
        <div
          style={{
            width: '12.5%',
            height: '12.5%',
            transform: (() => {
              const { col, row } = squareToGrid(moveBadge.square, flipped);
              return `translate3d(${col * 100}%, ${row * 100}%, 0)`;
            })(),
          }}
          className="pointer-events-none absolute left-0 top-0 z-30"
        >
          <span
            style={{ backgroundColor: moveBadge.quality.color }}
            title={`${moveBadge.quality.label}: ${moveBadge.quality.summary}`}
            className="absolute right-0.5 top-0.5 flex h-5 min-w-[20px] items-center justify-center px-1 cds-mono text-[10px] font-semibold text-[#ffffff] shadow-[0_1px_3px_rgba(0,0,0,0.45)]"
          >
            {moveBadge.quality.symbol}
          </span>
        </div>
      )}

      {/* SVG Arrows Overlay */}
      {allArrows.length > 0 && (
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
          {allArrows.map((arrow, idx) => {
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
                strokeLinecap="butt"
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

      {/* Carbon Modal for Pawn Promotion */}
      {pendingPromotion && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#161616]/65">
          <div className="border border-[var(--cds-border-subtle)] bg-[var(--cds-background)] p-4 shadow-[0_2px_6px_rgba(0,0,0,0.3)]">
            <p className="mb-3 cds-caption uppercase text-[var(--cds-text-secondary)]">
              Promote pawn
            </p>
            <div className="flex gap-1">
              {(['q', 'r', 'b', 'n'] as const).map((promo) => (
                <button
                  key={promo}
                  onClick={() => {
                    onMove(pendingPromotion.from, pendingPromotion.to, promo);
                    setPendingPromotion(null);
                  }}
                  className="h-14 w-14 bg-[var(--cds-layer-01)] p-1.5 transition hover:bg-[var(--cds-layer-hover-01)]"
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
