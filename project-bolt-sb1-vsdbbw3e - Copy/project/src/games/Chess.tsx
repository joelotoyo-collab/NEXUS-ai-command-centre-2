import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Undo, Cpu, User } from 'lucide-react';
import { GameShell, StatusChip } from '@/components/GameShell';
import { sound } from '@/lib/audio';
import { useApp } from '@/lib/app-context';
import {
  initialState, legalMoves, makeMove, statusOf, inCheck, bestMove, moveLabel,
} from '@/lib/chess';
import type { ChessState, Color, Move, Piece } from '@/lib/chess';

const GLYPHS: Record<string, string> = {
  wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
  bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟',
};

const PIECE_VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function capturedList(state: ChessState, color: Color): { type: string; count: number }[] {
  const counts: Record<string, number> = {};
  for (const p of state.board) {
    if (p && p.color === color && p.type !== 'k') counts[p.type] = (counts[p.type] ?? 0) + 1;
  }
  const start: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const out: { type: string; count: number }[] = [];
  for (const [type, total] of Object.entries(start)) {
    const missing = total - (counts[type] ?? 0);
    for (let i = 0; i < missing; i++) out.push({ type, count: missing });
  }
  return out;
}

export default function Chess({ onExit }: { onExit: () => void }) {
  const { bestScores, saveScore, settings } = useApp();
  const [state, setState] = useState<ChessState>(initialState);
  const [history, setHistory] = useState<{ state: ChessState; move: Move; label: string }[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [thinking, setThinking] = useState(false);
  const [promoPending, setPromoPending] = useState<{ moves: Move[] } | null>(null);
  const [gameOver, setGameOver] = useState(false);
  const savedRef = useRef(false);

  const status = useMemo(() => statusOf(state), [state]);
  const playerColor: Color = 'w';

  const targets = useMemo(() => {
    if (selected === null || gameOver) return [];
    return legalMoves(state, selected);
  }, [state, selected, gameOver]);

  const applyMove = useCallback(
    (move: Move) => {
      const label = moveLabel(state, move);
      const next = makeMove(state, move);
      setHistory((h) => [...h, { state, move, label }]);
      setState(next);
      setLastMove(move);
      setSelected(null);
      if (move.captured) sound.wrong();
      else sound.flip();
      const st = statusOf(next);
      if (st === 'checkmate') {
        sound.win();
        setGameOver(true);
      } else if (st === 'stalemate') {
        sound.lose();
        setGameOver(true);
      } else if (st === 'check') {
        sound.correct();
      }
    },
    [state]
  );

  // AI turn
  useEffect(() => {
    if (gameOver || state.turn === playerColor || thinking) return;
    setThinking(true);
    const t = window.setTimeout(() => {
      const move = bestMove(state, 2);
      if (move) applyMove(move);
      setThinking(false);
    }, 450);
    return () => window.clearTimeout(t);
  }, [state, gameOver, thinking, playerColor, applyMove]);

  useEffect(() => {
    if (gameOver && !savedRef.current) {
      savedRef.current = true;
      const winnerIsPlayer = status === 'checkmate' && state.turn !== playerColor;
      void saveScore('chess', winnerIsPlayer ? 1000 + history.length * 10 : history.length * 5, winnerIsPlayer, {
        result: status,
        moves: history.length,
      });
    }
  }, [gameOver, status, state.turn, playerColor, history, saveScore]);

  const handleSquare = (sq: number) => {
    if (gameOver || thinking || state.turn !== playerColor) return;
    const piece = state.board[sq];
    if (selected !== null) {
      const moves = legalMoves(state, selected);
      const matching = moves.filter((m) => m.to === sq);
      if (matching.length > 0) {
        if (matching[0].promotion) {
          setPromoPending({ moves: matching });
          return;
        }
        applyMove(matching[0]);
        return;
      }
    }
    if (piece && piece.color === state.turn) {
      sound.click();
      setSelected(sq);
    } else {
      setSelected(null);
    }
  };

  const undo = () => {
    if (thinking || history.length === 0) return;
    // Step back to the player's last decision point.
    let h = history.slice();
    const popOne = () => {
      const last = h[h.length - 1];
      h = h.slice(0, -1);
      return last;
    };
    popOne();
    if (h.length > 0 && h[h.length - 1].state.turn !== playerColor) popOne();
    const last = h[h.length - 1];
    if (last) {
      setHistory(h);
      setState(last.state);
      setLastMove(last.move);
      setGameOver(false);
      savedRef.current = false;
    } else {
      setHistory([]);
      setState(initialState());
      setLastMove(null);
      setGameOver(false);
      savedRef.current = false;
    }
    sound.click();
  };

  const restart = () => {
    setState(initialState());
    setHistory([]);
    setSelected(null);
    setLastMove(null);
    setGameOver(false);
    savedRef.current = false;
  };

  const materialLead = useMemo(() => {
    let lead = 0;
    for (const p of state.board as (Piece | null)[]) {
      if (!p) continue;
      lead += p.color === 'w' ? PIECE_VALUES[p.type] : -PIECE_VALUES[p.type];
    }
    return lead;
  }, [state]);

  const playerInCheck = inCheck(state, state.turn);

  return (
    <GameShell title="Chess" onExit={onExit} onRestart={restart} best={bestScores['chess']}>
      <div className="w-full max-w-md space-y-4">
        <div className="flex gap-2 flex-wrap justify-center items-center">
          <StatusChip label={state.turn === 'w' ? 'White to move' : 'Black to move'} value={status === 'playing' ? '—' : status} />
          {playerInCheck && state.turn === playerColor && !gameOver && (
            <span className="px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/50 text-rose-300 text-sm font-bold animate-pulse">
              Check!
            </span>
          )}
          {thinking && <span className="text-sm text-teal-300">Computer thinking…</span>}
        </div>

        <div className="relative grid grid-cols-8 rounded-xl overflow-hidden border border-white/10 shadow-2xl select-none">
          {state.board.map((piece, sq) => {
            const r = sq >> 3;
            const c = sq & 7;
            const dark = (r + c) % 2 === 1;
            const isTarget = targets.some((m) => m.to === sq);
            const isCapture = targets.some((m) => m.to === sq && (m.captured || m.enPassantCapture));
            const isLastFrom = lastMove?.from === sq;
            const isLastTo = lastMove?.to === sq;
            const isSel = selected === sq;
            const inCheckSq = piece?.type === 'k' && piece.color === state.turn && playerInCheck;
            return (
              <button
                key={sq}
                onClick={() => handleSquare(sq)}
                className={`relative aspect-square flex items-center justify-center ${
                  dark ? 'bg-teal-900/60' : 'bg-slate-300/90'
                } ${settings.reducedMotion ? '' : 'transition-colors duration-100'}`}
                aria-label={`Square ${'abcdefgh'[c]}${8 - r}${piece ? `, ${piece.color === 'w' ? 'white' : 'black'} ${piece.type}` : ''}`}
              >
                {(isLastFrom || isLastTo) && (
                  <span className={`absolute inset-0 ${isLastTo ? 'bg-amber-400/45' : 'bg-amber-400/25'}`} />
                )}
                {isSel && <span className="absolute inset-0 bg-teal-400/40" />}
                {inCheckSq && (
                  <span className="absolute inset-0 bg-rose-500/60 rounded-full blur-[6px] scale-75" />
                )}
                {piece && (
                  <span
                    className={`relative text-4xl sm:text-5xl leading-none ${
                      piece.color === 'w' ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]' : 'text-slate-900 drop-shadow-[0_1px_1px_rgba(255,255,255,0.4)]'
                    }`}
                  >
                    {GLYPHS[`${piece.color}${piece.type}`]}
                  </span>
                )}
                {isTarget && !isCapture && (
                  <span className="absolute w-3 h-3 rounded-full bg-teal-500/70" />
                )}
                {isTarget && isCapture && (
                  <span className="absolute inset-1 rounded-full border-4 border-rose-500/70" />
                )}
              </button>
            );
          })}
          {gameOver && (
            <div className="absolute inset-0 z-20 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
              <p className="text-3xl font-black">
                {status === 'checkmate'
                  ? state.turn === playerColor
                    ? 'Black wins'
                    : 'White wins!'
                  : 'Stalemate — draw'}
              </p>
              <p className="text-slate-300">
                {history.length} moves · {(history.length * 5).toLocaleString()}+ pts
              </p>
              <button
                onClick={restart}
                className="px-6 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-colors"
              >
                New game
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 text-sm">
          <div className="flex items-center gap-1 text-lg" title="Captured black pieces">
            {capturedList(state, 'b').map((cp, i) => (
              <span key={i} className="opacity-80">{GLYPHS[`b${cp.type}`]}</span>
            ))}
            {materialLead > 0 && <span className="text-xs text-emerald-400 ml-1">+{materialLead}</span>}
          </div>
          <div className="flex gap-2">
            <button
              onClick={undo}
              disabled={history.length === 0 || thinking}
              className="p-2 rounded-full hover:bg-white/10 transition-colors disabled:opacity-30"
              aria-label="Undo move"
            >
              <Undo className="w-5 h-5" />
            </button>
            <button
              onClick={() => {
                sound.click();
                restart();
              }}
              className="p-2 rounded-full hover:bg-white/10 transition-colors"
              aria-label="New game"
            >
              {history.length > 0 ? <Cpu className="w-5 h-5" /> : <User className="w-5 h-5" />}
            </button>
          </div>
          <div className="flex items-center gap-1 text-lg" title="Captured white pieces">
            {materialLead < 0 && <span className="text-xs text-emerald-400 mr-1">+{-materialLead}</span>}
            {capturedList(state, 'w').map((cp, i) => (
              <span key={i} className="opacity-80">{GLYPHS[`w${cp.type}`]}</span>
            ))}
          </div>
        </div>

        {history.length > 0 && (
          <div className="rounded-xl border border-white/10 bg-slate-900/60 p-3 max-h-32 overflow-y-auto">
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono">
              {history.map((h, i) => (
                <span key={i} className={i === history.length - 1 ? 'text-teal-300 font-bold' : 'text-slate-400'}>
                  {i % 2 === 0 && <span className="text-slate-600">{Math.floor(i / 2) + 1}.</span>} {h.label}
                </span>
              ))}
            </div>
          </div>
        )}

        {promoPending && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center">
            <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 text-center space-y-4">
              <p className="font-bold">Promote your pawn to:</p>
              <div className="flex gap-3">
                {promoPending.moves.map((m) => (
                  <button
                    key={m.promotion}
                    onClick={() => {
                      setPromoPending(null);
                      applyMove(m);
                    }}
                    className="w-14 h-14 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-3xl flex items-center justify-center transition-colors"
                  >
                    {GLYPHS[`w${m.promotion}`]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </GameShell>
  );
}
