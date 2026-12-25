import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell, StatusChip } from '@/components/GameShell';
import { sound } from '@/lib/audio';
import { useApp } from '@/lib/app-context';

const SIZE = 4;

function shuffled(): number[] {
  // Start from solved and make random valid moves so it's always solvable.
  const tiles = Array.from({ length: SIZE * SIZE }, (_, i) => (i + 1) % (SIZE * SIZE));
  let blank = SIZE * SIZE - 1;
  for (let i = 0; i < 300; i++) {
    const r = Math.floor(blank / SIZE);
    const c = blank % SIZE;
    const neighbors: number[] = [];
    if (r > 0) neighbors.push(blank - SIZE);
    if (r < SIZE - 1) neighbors.push(blank + SIZE);
    if (c > 0) neighbors.push(blank - 1);
    if (c < SIZE - 1) neighbors.push(blank + 1);
    const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
    [tiles[blank], tiles[pick]] = [tiles[pick], tiles[blank]];
    blank = pick;
  }
  return tiles;
}

function isSolved(tiles: number[]): boolean {
  return tiles.every((t, i) => t === (i + 1) % (SIZE * SIZE));
}

export default function SlidingPuzzle({ onExit }: { onExit: () => void }) {
  const { bestScores, saveScore } = useApp();
  const [tiles, setTiles] = useState<number[]>(shuffled);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const savedRef = useRef(false);

  const reset = useCallback(() => {
    setTiles(shuffled());
    setMoves(0);
    setSeconds(0);
    setRunning(false);
    setDone(false);
    savedRef.current = false;
  }, []);

  useEffect(() => {
    if (!running || done) return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [running, done]);

  const score = Math.max(0, 5000 - moves * 10 - seconds * 5);

  const slide = (idx: number) => {
    if (done) return;
    const blank = tiles.indexOf(0);
    const br = Math.floor(blank / SIZE);
    const bc = blank % SIZE;
    const r = Math.floor(idx / SIZE);
    const c = idx % SIZE;
    if (Math.abs(br - r) + Math.abs(bc - c) !== 1) return;
    sound.click();
    const next = [...tiles];
    [next[blank], next[idx]] = [next[idx], next[blank]];
    setTiles(next);
    setMoves((m) => m + 1);
    if (!running) setRunning(true);
    if (isSolved(next)) {
      setDone(true);
      setRunning(false);
      sound.win();
    }
  };

  useEffect(() => {
    if (done && !savedRef.current) {
      savedRef.current = true;
      void saveScore('sliding-puzzle', score, true, { moves, seconds });
    }
  }, [done, score, moves, seconds, saveScore]);

  return (
    <GameShell title="Sliding Puzzle" onExit={onExit} onRestart={reset} best={bestScores['sliding-puzzle']}>
      <div className="w-full max-w-sm space-y-5">
        <div className="flex gap-2 flex-wrap justify-center">
          <StatusChip label="Moves" value={moves} />
          <StatusChip label="Time" value={`${seconds}s`} />
          <StatusChip label="Score" value={score.toLocaleString()} />
        </div>
        <div className="relative grid grid-cols-4 gap-2 bg-slate-800/70 p-3 rounded-2xl border border-white/10">
          {tiles.map((t, i) => (
            <button
              key={i}
              onClick={() => slide(i)}
              className={`aspect-square rounded-lg flex items-center justify-center text-xl font-extrabold transition-all duration-150 active:scale-95 ${
                t === 0
                  ? 'bg-slate-900/40'
                  : done
                    ? 'bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-950'
                    : 'bg-slate-700 hover:bg-slate-600 text-slate-100 border border-white/10'
              }`}
              aria-label={t === 0 ? 'Empty slot' : `Tile ${t}`}
            >
              {t !== 0 && t}
            </button>
          ))}
          {done && (
            <div className="absolute inset-0 rounded-2xl bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
              <p className="text-3xl font-black text-emerald-400">Solved!</p>
              <p className="text-slate-300">
                {moves} moves · {seconds}s · {score.toLocaleString()} pts
              </p>
              <button
                onClick={reset}
                className="px-6 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-colors"
              >
                New puzzle
              </button>
            </div>
          )}
        </div>
        <p className="text-center text-sm text-slate-500">Tap a tile next to the empty slot to slide it.</p>
      </div>
    </GameShell>
  );
}
