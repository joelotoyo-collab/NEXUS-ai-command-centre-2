import { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser } from 'lucide-react';
import { GameShell, StatusChip } from '@/components/GameShell';
import { sound } from '@/lib/audio';
import { useApp } from '@/lib/app-context';

const SIZE = 6;
const BOX_R = 2; // 2 rows per box
const BOX_C = 3; // 3 cols per box

type Grid = number[][]; // 0 = empty

function isValid(grid: Grid, r: number, c: number, v: number): boolean {
  for (let i = 0; i < SIZE; i++) {
    if (i !== c && grid[r][i] === v) return false;
    if (i !== r && grid[i][c] === v) return false;
  }
  const r0 = Math.floor(r / BOX_R) * BOX_R;
  const c0 = Math.floor(c / BOX_C) * BOX_C;
  for (let rr = r0; rr < r0 + BOX_R; rr++)
    for (let cc = c0; cc < c0 + BOX_C; cc++)
      if ((rr !== r || cc !== c) && grid[rr][cc] === v) return false;
  return true;
}

function solve(grid: Grid): boolean {
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++)
      if (grid[r][c] === 0) {
        for (let v = 1; v <= SIZE; v++)
          if (isValid(grid, r, c, v)) {
            grid[r][c] = v;
            if (solve(grid)) return true;
            grid[r][c] = 0;
          }
        return false;
      }
  return true;
}

function makePuzzle(): { puzzle: Grid; solution: Grid } {
  // Start from a solved grid, then remove cells while keeping a valid solution.
  const solution: Grid = Array.from({ length: SIZE }, () => Array<number>(SIZE).fill(0));
  const fill = (idx: number): boolean => {
    if (idx === SIZE * SIZE) return true;
    const r = Math.floor(idx / SIZE);
    const c = idx % SIZE;
    const vals = Array.from({ length: SIZE }, (_, i) => i + 1).sort(() => Math.random() - 0.5);
    for (const v of vals)
      if (isValid(solution, r, c, v)) {
        solution[r][c] = v;
        if (fill(idx + 1)) return true;
        solution[r][c] = 0;
      }
    return false;
  };
  fill(0);
  const puzzle = solution.map((row) => [...row]);
  const cells = Array.from({ length: SIZE * SIZE }, (_, i) => i).sort(() => Math.random() - 0.5);
  for (const idx of cells.slice(0, 14)) puzzle[Math.floor(idx / SIZE)][idx % SIZE] = 0;
  return { puzzle, solution };
}

export default function MiniSudoku({ onExit }: { onExit: () => void }) {
  const { bestScores, saveScore } = useApp();
  const [{ puzzle, solution }, setGame] = useState(makePuzzle);
  const [grid, setGrid] = useState<Grid>(() => puzzle.map((row) => [...row]));
  const [selected, setSelected] = useState<{ r: number; c: number } | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [done, setDone] = useState(false);
  const savedRef = useRef(false);

  const score = Math.max(100, 2500 - seconds * 5 - mistakes * 100);

  const reset = useCallback(() => {
    const g = makePuzzle();
    setGame(g);
    setGrid(g.puzzle.map((row) => [...row]));
    setSelected(null);
    setSeconds(0);
    setMistakes(0);
    setDone(false);
    savedRef.current = false;
  }, []);

  useEffect(() => {
    if (done) return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [done]);

  const placeNumber = (v: number) => {
    if (!selected || done) return;
    const { r, c } = selected;
    if (puzzle[r][c] !== 0) return;
    if (grid[r][c] === v) {
      setGrid((g) => g.map((row, ri) => row.map((cell, ci) => (ri === r && ci === c ? 0 : cell))));
      sound.click();
      return;
    }
    if (v !== solution[r][c]) {
      sound.wrong();
      setMistakes((m) => m + 1);
      return;
    }
    sound.correct();
    const next = grid.map((row) => [...row]);
    next[r][c] = v;
    setGrid(next);
    if (next.flat().every((cell) => cell !== 0)) {
      setDone(true);
      sound.win();
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '6') placeNumber(Number(e.key));
      if (e.key === 'Backspace' || e.key === '0') {
        if (selected && puzzle[selected.r][selected.c] === 0) {
          setGrid((g) => g.map((row, ri) => row.map((cell, ci) => (ri === selected.r && ci === selected.c ? 0 : cell))));
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    if (done && !savedRef.current) {
      savedRef.current = true;
      void saveScore('mini-sudoku', score, true, { seconds, mistakes });
    }
  }, [done, score, seconds, mistakes, saveScore]);

  const conflicts = new Set<string>();
  grid.forEach((row, r) =>
    row.forEach((v, c) => {
      if (v !== 0 && !isValid(grid, r, c, v)) conflicts.add(`${r}-${c}`);
    })
  );

  return (
    <GameShell title="Mini Sudoku" onExit={onExit} onRestart={reset} best={bestScores['mini-sudoku']}>
      <div className="w-full max-w-sm space-y-5">
        <div className="flex gap-2 flex-wrap justify-center">
          <StatusChip label="Time" value={`${seconds}s`} />
          <StatusChip label="Mistakes" value={mistakes} />
          <StatusChip label="Score" value={score.toLocaleString()} />
        </div>
        <div
          className="grid gap-1 bg-slate-800/70 p-2.5 rounded-2xl border border-white/10"
          style={{ gridTemplateColumns: `repeat(${SIZE}, 1fr)` }}
        >
          {grid.map((row, r) =>
            row.map((v, c) => {
              const isGiven = puzzle[r][c] !== 0;
              const isSel = selected?.r === r && selected?.c === c;
              const conflict = conflicts.has(`${r}-${c}`);
              const boxEdgeR = r % BOX_R === BOX_R - 1 && r < SIZE - 1;
              const boxEdgeC = c % BOX_C === BOX_C - 1 && c < SIZE - 1;
              return (
                <button
                  key={`${r}-${c}`}
                  onClick={() => {
                    sound.click();
                    setSelected({ r, c });
                  }}
                  className={`aspect-square flex items-center justify-center text-lg font-bold rounded-md transition-colors ${
                    boxEdgeR ? 'mb-1' : ''
                  } ${boxEdgeC ? 'mr-1' : ''} ${
                    isSel
                      ? 'bg-teal-500/30 ring-2 ring-teal-400'
                      : isGiven
                        ? 'bg-slate-700/60'
                        : 'bg-slate-900/60 hover:bg-slate-800'
                  } ${conflict ? 'text-rose-400' : isGiven ? 'text-slate-100' : 'text-teal-300'}`}
                  aria-label={`Row ${r + 1}, column ${c + 1}${v ? `, value ${v}` : ', empty'}`}
                >
                  {v !== 0 && v}
                </button>
              );
            })
          )}
        </div>
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: SIZE }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              onClick={() => placeNumber(n)}
              disabled={!selected || done}
              className="py-3 rounded-xl bg-slate-800 border border-white/10 hover:border-teal-400 font-bold text-lg transition-colors disabled:opacity-40 active:scale-95"
            >
              {n}
            </button>
          ))}
          <button
            onClick={() => {
              if (selected && puzzle[selected.r][selected.c] === 0) {
                sound.click();
                setGrid((g) =>
                  g.map((row, ri) => row.map((cell, ci) => (ri === selected.r && ci === selected.c ? 0 : cell)))
                );
              }
            }}
            disabled={!selected || done}
            className="py-3 rounded-xl bg-slate-800 border border-white/10 hover:border-teal-400 transition-colors disabled:opacity-40 flex items-center justify-center active:scale-95"
            aria-label="Erase cell"
          >
            <Eraser className="w-5 h-5" />
          </button>
        </div>
        {done ? (
          <div className="text-center space-y-3">
            <p className="text-xl font-bold text-emerald-400">Solved!</p>
            <p className="text-slate-400 text-sm">
              {seconds}s · {mistakes} mistake{mistakes === 1 ? '' : 's'} · {score.toLocaleString()} pts
            </p>
            <button
              onClick={reset}
              className="px-8 py-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-colors"
            >
              New puzzle
            </button>
          </div>
        ) : (
          <p className="text-center text-sm text-slate-500">Pick a cell, then a number. Each row, column and box needs 1–6.</p>
        )}
      </div>
    </GameShell>
  );
}
