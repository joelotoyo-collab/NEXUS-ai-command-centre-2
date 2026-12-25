export type Color = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface Piece {
  type: PieceType;
  color: Color;
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessState {
  board: (Piece | null)[]; // 64 squares, index 0 = a8 (top-left), 63 = h1
  turn: Color;
  castling: CastlingRights;
  enPassant: number | null;
}

export interface Move {
  from: number;
  to: number;
  piece: PieceType;
  captured?: PieceType | null;
  promotion?: PieceType;
  castle?: 'K' | 'Q';
  enPassantCapture?: boolean;
}

const KNIGHT_OFFSETS = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1],
];
const KING_OFFSETS = [
  [-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1],
];
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

const VALUES: Record<PieceType, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

const inB = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;
const at = (r: number, c: number) => r * 8 + c;

export function initialState(): ChessState {
  const board: (Piece | null)[] = Array(64).fill(null);
  const back: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  for (let c = 0; c < 8; c++) {
    board[at(0, c)] = { type: back[c], color: 'b' };
    board[at(1, c)] = { type: 'p', color: 'b' };
    board[at(6, c)] = { type: 'p', color: 'w' };
    board[at(7, c)] = { type: back[c], color: 'w' };
  }
  return {
    board,
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,
  };
}

export function findKing(board: (Piece | null)[], color: Color): number {
  return board.findIndex((p) => p && p.type === 'k' && p.color === color);
}

export function attacks(board: (Piece | null)[], by: Color, sq: number): boolean {
  const r = sq >> 3;
  const c = sq & 7;
  const pr = by === 'w' ? r + 1 : r - 1;
  for (const dc of [-1, 1]) {
    const pc = c + dc;
    if (inB(pr, pc)) {
      const p = board[at(pr, pc)];
      if (p && p.color === by && p.type === 'p') return true;
    }
  }
  for (const [dr, dc] of KNIGHT_OFFSETS) {
    const nr = r + dr;
    const nc = c + dc;
    if (inB(nr, nc)) {
      const p = board[at(nr, nc)];
      if (p && p.color === by && p.type === 'n') return true;
    }
  }
  for (const [dr, dc] of KING_OFFSETS) {
    const nr = r + dr;
    const nc = c + dc;
    if (inB(nr, nc)) {
      const p = board[at(nr, nc)];
      if (p && p.color === by && p.type === 'k') return true;
    }
  }
  const sliderGroups: [number[][], PieceType[]][] = [
    [ROOK_DIRS, ['r', 'q']],
    [BISHOP_DIRS, ['b', 'q']],
  ];
  for (const [dirs, types] of sliderGroups) {
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inB(nr, nc)) {
        const p = board[at(nr, nc)];
        if (p) {
          if (p.color === by && types.includes(p.type)) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  }
  return false;
}

export function pseudoMoves(state: ChessState, from: number): Move[] {
  const piece = state.board[from];
  if (!piece) return [];
  const r = from >> 3;
  const c = from & 7;
  const moves: Move[] = [];
  const push = (to: number, extra: Partial<Move> = {}) => {
    const target = state.board[to];
    moves.push({ from, to, piece: piece.type, captured: target ? target.type : null, ...extra });
  };

  if (piece.type === 'p') {
    const dir = piece.color === 'w' ? -1 : 1;
    const startRow = piece.color === 'w' ? 6 : 1;
    const promoRow = piece.color === 'w' ? 0 : 7;
    const fwd = r + dir;
    if (inB(fwd, c) && !state.board[at(fwd, c)]) {
      push(at(fwd, c), fwd === promoRow ? { promotion: 'q' } : {});
      if (r === startRow && !state.board[at(r + 2 * dir, c)]) push(at(r + 2 * dir, c));
    }
    for (const dc of [-1, 1]) {
      const nc = c + dc;
      if (!inB(fwd, nc)) continue;
      const target = state.board[at(fwd, nc)];
      if (target && target.color !== piece.color) {
        push(at(fwd, nc), fwd === promoRow ? { promotion: 'q' } : {});
      } else if (!target && state.enPassant === at(fwd, nc)) {
        push(at(fwd, nc), { enPassantCapture: true, captured: 'p' as PieceType });
      }
    }
  } else if (piece.type === 'n' || piece.type === 'k') {
    const offsets = piece.type === 'n' ? KNIGHT_OFFSETS : KING_OFFSETS;
    for (const [dr, dc] of offsets) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inB(nr, nc)) continue;
      const target = state.board[at(nr, nc)];
      if (!target || target.color !== piece.color) push(at(nr, nc));
    }
    if (piece.type === 'k') {
      const enemy: Color = piece.color === 'w' ? 'b' : 'w';
      if (piece.color === 'w' && from === 60) {
        if (
          state.castling.wK &&
          !state.board[61] && !state.board[62] &&
          state.board[63]?.type === 'r' && state.board[63]?.color === 'w' &&
          !attacks(state.board, enemy, 60) && !attacks(state.board, enemy, 61) && !attacks(state.board, enemy, 62)
        ) push(62, { castle: 'K' });
        if (
          state.castling.wQ &&
          !state.board[57] && !state.board[58] && !state.board[59] &&
          state.board[56]?.type === 'r' && state.board[56]?.color === 'w' &&
          !attacks(state.board, enemy, 60) && !attacks(state.board, enemy, 59)
        ) push(58, { castle: 'Q' });
      }
      if (piece.color === 'b' && from === 4) {
        if (
          state.castling.bK &&
          !state.board[5] && !state.board[6] &&
          state.board[7]?.type === 'r' && state.board[7]?.color === 'b' &&
          !attacks(state.board, enemy, 4) && !attacks(state.board, enemy, 5) && !attacks(state.board, enemy, 6)
        ) push(6, { castle: 'K' });
        if (
          state.castling.bQ &&
          !state.board[1] && !state.board[2] && !state.board[3] &&
          state.board[0]?.type === 'r' && state.board[0]?.color === 'b' &&
          !attacks(state.board, enemy, 4) && !attacks(state.board, enemy, 3)
        ) push(2, { castle: 'Q' });
      }
    }
  } else {
    const dirs = piece.type === 'r' ? ROOK_DIRS : piece.type === 'b' ? BISHOP_DIRS : [...ROOK_DIRS, ...BISHOP_DIRS];
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inB(nr, nc)) {
        const target = state.board[at(nr, nc)];
        if (target) {
          if (target.color !== piece.color) push(at(nr, nc));
          break;
        }
        push(at(nr, nc));
        nr += dr;
        nc += dc;
      }
    }
  }
  return moves;
}

export function makeMove(state: ChessState, move: Move): ChessState {
  const board = state.board.slice();
  const piece = board[move.from]!;
  board[move.from] = null;
  if (move.enPassantCapture) {
    board[move.to + (piece.color === 'w' ? 8 : -8)] = null;
  }
  board[move.to] = move.promotion ? { type: move.promotion, color: piece.color } : piece;
  if (move.castle === 'K') {
    const rookFrom = piece.color === 'w' ? 63 : 7;
    const rookTo = piece.color === 'w' ? 61 : 5;
    board[rookTo] = board[rookFrom];
    board[rookFrom] = null;
  }
  if (move.castle === 'Q') {
    const rookFrom = piece.color === 'w' ? 56 : 0;
    const rookTo = piece.color === 'w' ? 59 : 3;
    board[rookTo] = board[rookFrom];
    board[rookFrom] = null;
  }
  const castling = { ...state.castling };
  if (piece.type === 'k') {
    if (piece.color === 'w') {
      castling.wK = false;
      castling.wQ = false;
    } else {
      castling.bK = false;
      castling.bQ = false;
    }
  }
  for (const sq of [move.from, move.to]) {
    if (sq === 63) castling.wK = false;
    if (sq === 56) castling.wQ = false;
    if (sq === 7) castling.bK = false;
    if (sq === 0) castling.bQ = false;
  }
  const enPassant =
    piece.type === 'p' && Math.abs(move.to - move.from) === 16 ? (move.from + move.to) / 2 : null;
  return { board, turn: state.turn === 'w' ? 'b' : 'w', castling, enPassant };
}

export function legalMoves(state: ChessState, from: number): Move[] {
  return pseudoMoves(state, from).filter((m) => {
    const next = makeMove(state, m);
    const kingSq = findKing(next.board, state.turn);
    return !attacks(next.board, next.turn, kingSq);
  });
}

export function allLegalMoves(state: ChessState, color: Color): Move[] {
  const out: Move[] = [];
  for (let i = 0; i < 64; i++) {
    const p = state.board[i];
    if (p && p.color === color) out.push(...legalMoves(state, i));
  }
  return out;
}

export function inCheck(state: ChessState, color: Color): boolean {
  return attacks(state.board, color === 'w' ? 'b' : 'w', findKing(state.board, color));
}

export type GameStatus = 'playing' | 'check' | 'checkmate' | 'stalemate';

export function statusOf(state: ChessState): GameStatus {
  const hasMoves = allLegalMoves(state, state.turn).length > 0;
  const checked = inCheck(state, state.turn);
  if (!hasMoves) return checked ? 'checkmate' : 'stalemate';
  return checked ? 'check' : 'playing';
}

function materialOf(board: (Piece | null)[], color: Color): number {
  let sum = 0;
  for (const p of board) if (p && p.color === color) sum += VALUES[p.type];
  return sum;
}

function evaluate(state: ChessState, aiColor: Color): number {
  return materialOf(state.board, aiColor) - materialOf(state.board, aiColor === 'w' ? 'b' : 'w');
}

function search(state: ChessState, depth: number, alpha: number, beta: number, aiColor: Color): number {
  const moves = allLegalMoves(state, state.turn);
  if (!moves.length) {
    return inCheck(state, state.turn) ? (state.turn === aiColor ? -100000 : 100000) : 0;
  }
  if (depth === 0) return evaluate(state, aiColor);
  moves.sort((a, b) => (b.captured ? VALUES[b.captured] : 0) - (a.captured ? VALUES[a.captured] : 0));
  if (state.turn === aiColor) {
    let best = -Infinity;
    for (const m of moves) {
      best = Math.max(best, search(makeMove(state, m), depth - 1, alpha, beta, aiColor));
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  }
  let best = Infinity;
  for (const m of moves) {
    best = Math.min(best, search(makeMove(state, m), depth - 1, alpha, beta, aiColor));
    beta = Math.min(beta, best);
    if (beta <= alpha) break;
  }
  return best;
}

export function bestMove(state: ChessState, depth = 2): Move | null {
  const aiColor = state.turn;
  const moves = allLegalMoves(state, aiColor);
  if (!moves.length) return null;
  moves.sort((a, b) => (b.captured ? VALUES[b.captured] : 0) - (a.captured ? VALUES[a.captured] : 0));
  let bestScore = -Infinity;
  let best: Move[] = [];
  for (const m of moves) {
    const score = search(makeMove(state, m), depth - 1, -Infinity, Infinity, aiColor);
    if (score > bestScore + 30) {
      bestScore = score;
      best = [m];
    } else if (score > bestScore - 30) {
      best.push(m);
      bestScore = Math.max(bestScore, score);
    }
  }
  return best[Math.floor(Math.random() * best.length)];
}

export function squareName(sq: number): string {
  return `${'abcdefgh'[sq & 7]}${8 - (sq >> 3)}`;
}

export function moveLabel(state: ChessState, move: Move): string {
  if (move.castle) return move.castle === 'K' ? 'O-O' : 'O-O-O';
  const letter = move.piece === 'p' ? '' : move.piece.toUpperCase();
  const capture = move.captured ? '×' : '–';
  const promo = move.promotion ? `=${move.promotion.toUpperCase()}` : '';
  return `${letter}${squareName(move.from)}${capture}${squareName(move.to)}${promo}`;
}
