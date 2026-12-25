import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell, StatusChip } from '@/components/GameShell';
import { sound } from '@/lib/audio';
import { useApp } from '@/lib/app-context';

type Grid = number[][];
const SIZE = 4;

const TILE_STYLES: Record<number, string> = {
  2: 'bg-slate-700 text-slate-100',
  4: 'bg-slate-600 text-slate-100',
  8: 'bg-teal-600 text-white',
  16: 'bg-teal-500 text-slate-950',
  32: 'bg-emerald-500 text-slate-950',
  64: 'bg-lime-400 text-slate-950',
  128: 'bg-amber-400 text-slate-950',
  256: 'bg-orange-400 text-slate-950',
  512: 'bg-rose-400 text-slate-950',
  1024: 'bg-fuchsia-400 text-slate-950',
  2048: 'bg-yellow-300 text-slate-950 shadow-lg shadow-yellow-300/40',
};

function emptyGrid(): Grid {
  return Array.from({ length: SIZE }, () => Array<number>(SIZE).fill(0));
}

function spawn(g: Grid): Grid {
  const empties: [number, number][] = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (g[r][c] === 0) empties.push([r, c]);
  if (!empties.length) return g;
  const [r, c] = empties[Math.floor(Math.random() * empties.length)];
  const next = g.map((row) => [...row]);
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function newGame(): Grid {
  return spawn(spawn(emptyGrid()));
}

function slideRow(row: number[]): { row: number[]; gained: number; moved: boolean } {
  const vals = row.filter((v) => v !== 0);
  const out: number[] = [];
  let gained = 0;
  for (let i = 0; i < vals.length; i++) {
    if (i + 1 < vals.length && vals[i] === vals[i + 1]) {
      const merged = vals[i] * 2;
      out.push(merged);
      gained += merged;
      i++;
    } else {
      out.push(vals[i]);
    }
  }
  while (out.length < SIZE) out.push(0);
  return { row: out, gained, moved: out.some((v, i) => v !== row[i]) };
}

function rotate(g: Grid): Grid {
  return Array.from({ length: SIZE }, (_, r) => Array.from({ length: SIZE }, (_, c) => g[SIZE - 1 - c][r]));
}

function move(g: Grid, dir: 'left' | 'up' | 'right' | 'down'): { grid: Grid; gained: number; moved: boolean } {
  let grid = g.map((row) => [...row]);
  const turns = { left: 0, up: 1, right: 2, down: 3 }[dir];
  for (let i = 0; i < turns; i++) grid = rotate(grid);
  let gained = 0;
  let moved = false;
  grid = grid.map((row) => {
    const res = slideRow(row);
    gained += res.gained;
    if (res.moved) moved = true;
    return res.row;
  });
  for (let i = 0; i < (4 - turns) % 4; i++) grid = rotate(grid);
  return { grid, gained, moved };
}

function canMove(g: Grid): boolean {
  return (['left', 'up', 'right', 'down'] as const).some((d) => move(g, d).moved);
}

export default function Game2048({ onExit }: { onExit: () => void }) {
  const { bestScores, saveScore } = useApp();
  const [grid, setGrid] = useState<Grid>(newGame);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const [won, setWon] = useState(false);
  const savedRef = useRef(false);

  const reset = useCallback(() => {
    setGrid(newGame());
    setScore(0);
    setOver(false);
    setWon(false);
    savedRef.current = false;
  }, []);

  const doMove = useCallback(
    (dir: 'left' | 'up' | 'right' | 'down') => {
      if (over) return;
      const { grid: moved, gained, moved: didMove } = move(grid, dir);
      if (!didMove) return;
      sound.flip();
      const withSpawn = spawn(moved);
      setGrid(withSpawn);
      const newScore = score + gained;
      setScore(newScore);
      if (gained > 0) sound.correct();
      if (!won && withSpawn.flat().includes(2048)) {
        setWon(true);
        sound.win();
      }
      if (!canMove(withSpawn)) {
        setOver(true);
        sound.lose();
      }
    },
    [grid, over, score, won]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, 'left' | 'up' | 'right' | 'down'> = {
        ArrowLeft: 'left',
        ArrowUp: 'up',
        ArrowRight: 'right',
        ArrowDown: 'down',
        a: 'left',
        w: 'up',
        d: 'right',
        s: 'down',
      };
      const dir = map[e.key];
      if (dir) {
        e.preventDefault();
        doMove(dir);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doMove]);

  useEffect(() => {
    if ((over || won) && !savedRef.current) {
      savedRef.current = true;
      void saveScore('2048', score, won, { won, over });
    }
  }, [over, won, score, saveScore]);

  // Touch swipe support
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
    doMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    touchStart.current = null;
  };

  return (
    <GameShell title="2048" onExit={onExit} onRestart={reset} best={bestScores['2048']}>
      <div className="w-full max-w-sm space-y-4">
        <div className="flex gap-2 flex-wrap justify-center">
          <StatusChip label="Score" value={score.toLocaleString()} />
          {bestScores['2048'] !== undefined && <StatusChip label="Best" value={bestScores['2048'].toLocaleString()} />}
        </div>
        <div
          className="relative grid grid-cols-4 gap-2.5 bg-slate-800/70 p-3 rounded-2xl border border-white/10 touch-none"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {grid.flat().map((v, i) => (
            <div
              key={i}
              className={`aspect-square rounded-lg flex items-center justify-center font-extrabold text-2xl transition-all ${
                v === 0 ? 'bg-slate-900/60' : TILE_STYLES[v] ?? 'bg-yellow-200 text-slate-950'
              } ${v > 999 ? 'text-xl' : ''}`}
            >
              {v !== 0 && v}
            </div>
          ))}
          {(over || won) && (
            <div className="absolute inset-0 rounded-2xl bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
              <p className="text-3xl font-black">{won ? 'You reached 2048!' : 'No moves left'}</p>
              <p className="text-slate-300">Score: {score.toLocaleString()}</p>
              <button
                onClick={reset}
                className="px-6 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-colors"
              >
                New game
              </button>
            </div>
          )}
        </div>
        <p className="text-center text-sm text-slate-500">Swipe or use arrow keys to slide the tiles.</p>
      </div>
    </GameShell>
  );
}
