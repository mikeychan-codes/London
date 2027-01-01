import { Chess } from 'chess.js';

export interface EngineLine {
  multipv: number;
  depth: number;
  scoreCp: number | null; // White's perspective in centipawns
  mate: number | null; // White's perspective (+N = White mates in N, -N = Black mates in N)
  pvUci: string[];
  pvSan: string[];
  bestMoveFrom: string | null;
  bestMoveTo: string | null;
}

export interface EngineState {
  status: 'loading' | 'ready' | 'analyzing' | 'error';
  depth: number;
  lines: EngineLine[];
  errorMessage?: string;
}

export type StockfishListener = (state: EngineState) => void;

export class StockfishEngine {
  private worker: Worker | null = null;
  private isReady = false;
  private currentFen = '';
  private linesMap = new Map<number, EngineLine>();
  private maxDepth = 0;
  private status: EngineState['status'] = 'loading';
  private listeners = new Set<StockfishListener>();
  private bestMoveResolver: ((uciMove: string | null) => void) | null = null;
  private pendingCommands: string[] = [];

  constructor() {
    this.init();
  }

  private init() {
    if (typeof window === 'undefined') return;
    try {
      const workerUrl = new URL(
        'stockfish/stockfish-17.1-lite-single-03e3232.js',
        window.location.href
      ).toString();
      this.worker = new Worker(workerUrl);
      this.worker.onmessage = (e) => {
        const line = typeof e.data === 'string' ? e.data : String(e.data ?? '');
        this.handleLine(line);
      };
      this.worker.onerror = (err) => {
        console.error('Stockfish Worker error:', err);
        this.status = 'error';
        this.emit('Stockfish WASM worker failed to start.');
      };
      this.worker.postMessage('uci');
    } catch (err) {
      console.error('Failed to initialize Stockfish:', err);
      this.status = 'error';
      this.emit('Could not initialize Stockfish Web Worker.');
    }
  }

  public subscribe(listener: StockfishListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): EngineState {
    const lines = Array.from(this.linesMap.values()).sort((a, b) => a.multipv - b.multipv);
    return {
      status: this.status,
      depth: this.maxDepth,
      lines,
    };
  }

  private emit(errorMessage?: string) {
    const snapshot = this.getSnapshot();
    if (errorMessage) snapshot.errorMessage = errorMessage;
    this.listeners.forEach((fn) => fn(snapshot));
  }

  private post(cmd: string) {
    if (!this.worker) return;
    if (!this.isReady && cmd !== 'uci' && cmd !== 'isready') {
      this.pendingCommands.push(cmd);
      return;
    }
    this.worker.postMessage(cmd);
  }

  private handleLine(line: string) {
    if (line === 'uciok') {
      this.worker?.postMessage('setoption name MultiPV value 3');
      this.worker?.postMessage('isready');
      return;
    }

    if (line === 'readyok') {
      if (!this.isReady) {
        this.isReady = true;
        this.status = 'ready';
        const queued = [...this.pendingCommands];
        this.pendingCommands = [];
        for (const cmd of queued) {
          this.worker?.postMessage(cmd);
        }
        this.emit();
      }
      return;
    }

    if (line.startsWith('bestmove')) {
      const parts = line.split(/\s+/);
      const move = parts[1] && parts[1] !== '(none)' ? parts[1] : null;
      if (this.bestMoveResolver) {
        const resolve = this.bestMoveResolver;
        this.bestMoveResolver = null;
        this.status = 'ready';
        this.emit();
        resolve(move);
      } else {
        this.status = 'ready';
        this.emit();
      }
      return;
    }

    if (line.startsWith('info ') && line.includes(' pv ') && !this.bestMoveResolver) {
      this.parseInfoLine(line);
    }
  }

  private parseInfoLine(line: string) {
    const depthMatch = line.match(/\bdepth\s+(\d+)/);
    const multipvMatch = line.match(/\bmultipv\s+(\d+)/);
    const scoreMatch = line.match(/\bscore\s+(cp|mate)\s+(-?\d+)/);
    const pvMatch = line.match(/\bpv\s+(.+)$/);

    if (!depthMatch || !scoreMatch || !pvMatch) return;

    const depth = parseInt(depthMatch[1], 10);
    const multipv = multipvMatch ? parseInt(multipvMatch[1], 10) : 1;
    const scoreType = scoreMatch[1];
    let rawScore = parseInt(scoreMatch[2], 10);

    // Normalize score to White's perspective
    const isBlackTurn = this.currentFen.split(' ')[1] === 'b';
    if (isBlackTurn) {
      rawScore = -rawScore;
    }

    const scoreCp = scoreType === 'cp' ? rawScore : null;
    const mate = scoreType === 'mate' ? rawScore : null;

    const pvUci = pvMatch[1].trim().split(/\s+/).slice(0, 8);
    const pvSan = this.uciListToSan(this.currentFen, pvUci);

    const firstMove = pvUci[0] ?? '';
    const bestMoveFrom = firstMove.length >= 4 ? firstMove.slice(0, 2) : null;
    const bestMoveTo = firstMove.length >= 4 ? firstMove.slice(2, 4) : null;

    if (depth > this.maxDepth) {
      this.maxDepth = depth;
    }

    this.linesMap.set(multipv, {
      multipv,
      depth,
      scoreCp,
      mate,
      pvUci,
      pvSan,
      bestMoveFrom,
      bestMoveTo,
    });

    this.emit();
  }

  private uciListToSan(fen: string, uciMoves: string[]): string[] {
    if (!fen) return [];
    try {
      const chess = new Chess(fen);
      const out: string[] = [];
      for (const uci of uciMoves) {
        if (uci.length < 4) break;
        const from = uci.slice(0, 2);
        const to = uci.slice(2, 4);
        const promotion = uci.length > 4 ? uci[4] : undefined;
        const m = chess.move({ from, to, promotion });
        if (!m) break;
        out.push(m.san);
      }
      return out;
    } catch {
      return [];
    }
  }

  public analyzePosition(fen: string, depth = 16, multiPv = 3) {
    this.bestMoveResolver = null;
    this.currentFen = fen;
    this.linesMap.clear();
    this.maxDepth = 0;
    this.status = this.isReady ? 'analyzing' : 'loading';
    this.emit();

    this.post('stop');
    this.post('setoption name UCI_LimitStrength value false');
    this.post(`setoption name MultiPV value ${multiPv}`);
    this.post(`position fen ${fen}`);
    this.post(`go depth ${depth}`);
  }

  public stop() {
    this.bestMoveResolver = null;
    this.post('stop');
    if (this.isReady) {
      this.status = 'ready';
      this.emit();
    }
  }

  public async getBestMove(fen: string, elo: number): Promise<string | null> {
    this.post('stop');
    this.currentFen = fen;
    this.status = 'analyzing';
    this.emit();

    return new Promise((resolve) => {
      this.bestMoveResolver = resolve;
      this.post('setoption name MultiPV value 1');
      if (elo < 2800) {
        // Stockfish 17 UCI_Elo valid range is 1320..3190; for lower club levels we also cap depth
        const clampedElo = Math.max(1320, Math.min(2850, elo));
        this.post('setoption name UCI_LimitStrength value true');
        this.post(`setoption name UCI_Elo value ${clampedElo}`);
        this.post(`position fen ${fen}`);
        if (elo <= 1100) {
          this.post('go depth 3 movetime 250');
        } else if (elo <= 1500) {
          this.post('go depth 7 movetime 400');
        } else {
          this.post('go movetime 550');
        }
      } else {
        this.post('setoption name UCI_LimitStrength value false');
        this.post(`position fen ${fen}`);
        this.post('go depth 14 movetime 700');
      }
    });
  }

  public destroy() {
    this.worker?.terminate();
    this.worker = null;
  }
}

export function formatEval(line?: EngineLine): string {
  if (!line) return '0.0';
  if (line.mate !== null) {
    return line.mate > 0 ? `M${line.mate}` : `-M${Math.abs(line.mate)}`;
  }
  if (line.scoreCp !== null) {
    const val = line.scoreCp / 100;
    const sign = val > 0 ? '+' : '';
    return `${sign}${val.toFixed(1)}`;
  }
  return '0.0';
}

// Returns White's percentage of the eval bar (5..95)
export function evalToWhitePercent(line?: EngineLine): number {
  if (!line) return 50;
  if (line.mate !== null) {
    return line.mate > 0 ? 97 : 3;
  }
  if (line.scoreCp !== null) {
    // Smooth sigmoid mapping centipawns to 4%..96%
    const winChance = 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * line.scoreCp)) - 1);
    return Math.max(4, Math.min(96, winChance));
  }
  return 50;
}
