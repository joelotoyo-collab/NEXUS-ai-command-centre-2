import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameShell, StatusChip } from '@/components/GameShell';
import { sound } from '@/lib/audio';
import { useApp } from '@/lib/app-context';

const SIZE = 6;

function attacks(sq: number, queens: number[]): boolean {
  const r = Math.floor(sq / SIZE);
  const c = sq % SIZE;
  return queens.some((q) => {
    const qr = Math.floor(q / SIZE);
    const qc = q % SIZE;
    if (qr === r || qc === c) return true;
    return Math.abs(qr - r) === Math.abs(qc - c);
  });
}

export default function NQueens({ onExit }: { onExit: () => void }) {
  const { bestScores, saveScore } = useApp();
  const [queens, setQueens] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const savedRef = useRef(false);

  const reset = useCallback(() => {
    setQueens([]);
    setDone(false);
    setSeconds(0);
    savedRef.current = false;
  }, []);

  useEffect(() => {
    if (done) return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [done]);

  const score = Math.max(100, 2000 - seconds * 4 - queens.length * 10);

  const tap = (sq: number) => {
    if (done) return;
    if (queens.includes(sq)) {
      sound.click();
      setQueens(queens.filter((q) => q !== sq));
      return;
    }
    if (queens.length >= SIZE) return;
    if (attacks(sq, queens)) {
      sound.wrong();
      return;
    }
    const next = [...queens, sq];
    setQueens(next);
    sound.correct();
    if (next.length === SIZE) {
      setDone(true);
      sound.win();
    }
  };

  useEffect(() => {
    if (done && !savedRef.current) {
      savedRef.current = true;
      void saveScore('n-queens', score, true, { seconds, hints: queens.length });
    }
  }, [done, score, seconds, queens.length, saveScore]);

  const hintCell = useMemo(() => {
    // Highlight squares attacked by any placed queen.
    const set = new Set<number>();
    for (let sq = 0; sq < SIZE * SIZE; sq++) {
      if (!queens.includes(sq) && attacks(sq, queens)) set.add(sq);
    }
    return set;
  }, [queens]);

  return (
    <GameShell title="N-Queens" onExit={onExit} onRestart={reset} best={bestScores['n-queens']}>
      <div className="w-full max-w-sm space-y-5">
        <div className="flex gap-2 flex-wrap justify-center">
          <StatusChip label="Queens" value={`${queens.length}/${SIZE}`} />
          <StatusChip label="Time" value={`${seconds}s`} />
          {done && <StatusChip label="Score" value={score.toLocaleString()} />}
        </div>
        <div className="grid grid-cols-6 rounded-xl overflow-hidden border border-white/10">
          {Array.from({ length: SIZE * SIZE }, (_, sq) => {
            const r = Math.floor(sq / SIZE);
            const c = sq % SIZE;
            const dark = (r + c) % 2 === 1;
            const hasQueen = queens.includes(sq);
            const attacked = hintCell.has(sq);
            return (
              <button
                key={sq}
                onClick={() => tap(sq)}
                className={`relative aspect-square flex items-center justify-center ${
                  dark ? 'bg-teal-900/60' : 'bg-slate-300/90'
                } ${attacked && !done ? 'after:absolute after:inset-0 after:bg-rose-500/25' : ''}`}
                aria-label={`Row ${r + 1}, column ${c + 1}${hasQueen ? ', queen' : attacked ? ', attacked' : ''}`}
              >
                {hasQueen && <span className="text-3xl drop-shadow">♛</span>}
              </button>
            );
          })}
        </div>
        {done ? (
          <div className="text-center space-y-2">
            <p className="text-xl font-bold text-emerald-400">All {SIZE} queens placed!</p>
            <p className="text-slate-400 text-sm">No queen attacks another. {score.toLocaleString()} pts</p>
            <button
              onClick={reset}
              className="px-8 py-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-colors"
            >
              Play again
            </button>
          </div>
        ) : (
          <p className="text-center text-sm text-slate-500">
            Place {SIZE} queens so none attacks another. Tinted squares are under attack; tap a queen to remove it.
          </p>
        )}
      </div>
    </GameShell>
  );
}
