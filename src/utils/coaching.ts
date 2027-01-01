import { Chess } from 'chess.js';

export type MoveGrade = 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

export interface MoveQuality {
  grade: MoveGrade;
  symbol: string;
  label: string;
  color: string;
  cpLoss: number;
  summary: string;
}

export function classifyMove(
  prevWhiteCp: number,
  nextWhiteCp: number,
  mover: 'w' | 'b',
  playedUci?: string,
  engineBestUci?: string
): MoveQuality {
  // Exact match with Stockfish's #1 move is always Best
  if (playedUci && engineBestUci && playedUci.slice(0, 4) === engineBestUci.slice(0, 4)) {
    return {
      grade: 'best',
      symbol: '★',
      label: 'Best move',
      color: '#24a148',
      cpLoss: 0,
      summary: 'Matches Stockfish 17.1’s top recommendation.',
    };
  }

  // Positive cpLoss means the mover worsened their position
  const rawDelta = mover === 'w' ? prevWhiteCp - nextWhiteCp : nextWhiteCp - prevWhiteCp;
  const cpLoss = Math.max(0, Math.round(rawDelta));

  if (cpLoss <= 20) {
    return {
      grade: 'best',
      symbol: '★',
      label: 'Best move',
      color: '#24a148',
      cpLoss,
      summary: 'Engine-grade accuracy.',
    };
  }
  if (cpLoss <= 55) {
    return {
      grade: 'good',
      symbol: '✓',
      label: 'Good move',
      color: '#0f62fe',
      cpLoss,
      summary: `Solid continuation (-${(cpLoss / 100).toFixed(1)} eval).`,
    };
  }
  if (cpLoss <= 115) {
    return {
      grade: 'inaccuracy',
      symbol: '?!',
      label: 'Inaccuracy',
      color: '#d2a106',
      cpLoss,
      summary: `Slightly imprecise (-${(cpLoss / 100).toFixed(1)}). Check Stockfish for a sharper idea.`,
    };
  }
  if (cpLoss <= 230) {
    return {
      grade: 'mistake',
      symbol: '?',
      label: 'Mistake',
      color: '#e65100',
      cpLoss,
      summary: `Drops ${(cpLoss / 100).toFixed(1)} pawns of advantage.`,
    };
  }
  return {
    grade: 'blunder',
    symbol: '??',
    label: 'Blunder',
    color: '#da1e28',
    cpLoss,
    summary: `Major tactical slip (-${(cpLoss / 100).toFixed(1)}). Use Undo or inspect Stockfish!`,
  };
}

const START_COUNTS: Record<'p' | 'n' | 'b' | 'r' | 'q', number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8,
};

const PIECE_VALUES: Record<'p' | 'n' | 'b' | 'r' | 'q', number> = {
  q: 9,
  r: 5,
  b: 3,
  n: 3,
  p: 1,
};

export interface MaterialSummary {
  whiteCaptured: ('q' | 'r' | 'b' | 'n' | 'p')[]; // Black pieces captured by White
  blackCaptured: ('q' | 'r' | 'b' | 'n' | 'p')[]; // White pieces captured by Black
  whiteAdvantage: number; // positive = White up, negative = Black up
}

export function getCapturedMaterial(fen: string): MaterialSummary {
  const c = new Chess(fen);
  const board = c.board();
  const presentW = { q: 0, r: 0, b: 0, n: 0, p: 0 };
  const presentB = { q: 0, r: 0, b: 0, n: 0, p: 0 };

  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = board[r][f];
      if (!sq || sq.type === 'k') continue;
      if (sq.color === 'w') presentW[sq.type]++;
      else presentB[sq.type]++;
    }
  }

  const whiteCaptured: ('q' | 'r' | 'b' | 'n' | 'p')[] = [];
  const blackCaptured: ('q' | 'r' | 'b' | 'n' | 'p')[] = [];
  let scoreW = 0;
  let scoreB = 0;

  (['q', 'r', 'b', 'n', 'p'] as const).forEach((t) => {
    const missingB = Math.max(0, START_COUNTS[t] - presentB[t]);
    const missingW = Math.max(0, START_COUNTS[t] - presentW[t]);
    for (let i = 0; i < missingB; i++) whiteCaptured.push(t);
    for (let i = 0; i < missingW; i++) blackCaptured.push(t);
    scoreW += presentW[t] * PIECE_VALUES[t];
    scoreB += presentB[t] * PIECE_VALUES[t];
  });

  return {
    whiteCaptured,
    blackCaptured,
    whiteAdvantage: scoreW - scoreB,
  };
}

export function getMasteryRank(mastered: number, total: number): {
  title: string;
  nextMilestone: number;
} {
  const ratio = total > 0 ? mastered / total : 0;
  if (ratio >= 1) return { title: 'London Grandmaster', nextMilestone: total };
  if (ratio >= 0.75) return { title: 'London Master', nextMilestone: total };
  if (ratio >= 0.5) return { title: 'Club Specialist', nextMilestone: Math.ceil(total * 0.75) };
  if (ratio >= 0.25) return { title: 'London Tactician', nextMilestone: Math.ceil(total * 0.5) };
  if (mastered >= 1) return { title: 'London Student', nextMilestone: Math.ceil(total * 0.25) };
  return { title: 'Initiate', nextMilestone: 1 };
}
