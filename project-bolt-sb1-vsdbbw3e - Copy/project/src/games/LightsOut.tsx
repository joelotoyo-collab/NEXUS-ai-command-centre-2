import { useCallback, useEffect, useRef, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { GameShell, StatusChip } from '@/components/GameShell';
import { sound } from '@/lib/audio';
import { useApp } from '@/lib/app-context';

const SIZE = 5;

function randomBoard(level: number): boolean[][] {
  // Build the board by pressing random cells from a solved state, so every
  // board is guaranteed solvable. Higher levels press more cells.
  const board: boolean[][] = Array.from({ length: SIZE }, () => Array<boolean>(SIZE).fill(false));
  const presses = 3 + Math.min(level, 10);
  for (let i = 0; i < presses; i++) {
    const r = Math.floor(Math.random() * SIZE);
    const c = Math.floor(Math.random() * SIZE);
    toggleAt(board, r, c);
  }
  return board;
}

function toggleAt(board: boolean[][], r: number, c: number) {
  const dirs = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) board[nr][nc] = !board[nr][nc];
  }
}

export default function LightsOut({ onExit }: { onExit: () => void }) {
  const { bestScores, saveScore } = useApp();
  const [level, setLevel] = useState(1);
  const [board, setBoard] = useState<boolean[][]>(() => randomBoard(1));
  const [moves, setMoves] = useState(0);
  const [levelMoves, setLevelMoves] = useState(0);
  const [totalScore, setTotalScore] = useState(0);
  const [done, setDone] = useState(false);
  const savedRef = useRef(false);

  const lightsOn = board.flat().filter(Boolean).length;

  const nextLevel = useCallback((lv: number) => {
    setLevel(lv);
    setBoard(randomBoard(lv));
    setLevelMoves(0);
    setDone(false);
    savedRef.current = false;
  }, []);

  const restart = useCallback(() => {
    setLevel(1);
    setTotalScore(0);
    setMoves(0);
    nextLevel(1);
  }, [nextLevel]);

  const press = (r: number, c: number) => {
    if (done) return;
    sound.click();
    const next = board.map((row) => [...row]);
    toggleAt(next, r, c);
    setBoard(next);
    setMoves((m) => m + 1);
    setLevelMoves((m) => m + 1);
    if (next.flat().every((v) => !v)) {
      sound.win();
      const bonus = Math.max(50, 500 - levelMoves * 15) + level * 100;
      setTotalScore((s) => s + bonus);
      setDone(true);
    }
  };

  useEffect(() => {
    if (done && !savedRef.current) {
      savedRef.current = true;
      void saveScore('lights-out', totalScore, true, { level, moves });
    }
  }, [done, totalScore, level, moves, saveScore]);

  return (
    <GameShell title="Lights Out" onExit={onExit} onRestart={restart} best={bestScores['lights-out']}>
      <div className="w-full max-w-sm space-y-5">
        <div className="flex gap-2 flex-wrap justify-center">
          <StatusChip label="Level" value={level} />
          <StatusChip label="Moves" value={moves} />
          <StatusChip label="Score" value={totalScore.toLocaleString()} />
        </div>
        <div className="grid grid-cols-5 gap-2 bg-slate-800/70 p-3 rounded-2xl border border-white/10">
          {board.map((row, r) =>
            row.map((on, c) => (
              <button
                key={`${r}-${c}`}
                onClick={() => press(r, c)}
                className={`aspect-square rounded-lg flex items-center justify-center transition-all duration-200 active:scale-90 ${
                  on
                    ? 'bg-yellow-300 shadow-[0_0_16px_rgba(253,224,71,0.6)] text-slate-900'
                    : 'bg-slate-900/70 border border-white/5 text-slate-700'
                }`}
                aria-label={on ? `Light on at row ${r + 1}, column ${c + 1}` : `Light off at row ${r + 1}, column ${c + 1}`}
              >
                <Lightbulb className="w-5 h-5" />
              </button>
            ))
          )}
        </div>
        {done ? (
          <div className="text-center space-y-3">
            <p className="text-xl font-bold text-emerald-400">Level {level} cleared!</p>
            <p className="text-slate-400 text-sm">+{Math.max(50, 500 - levelMoves * 15) + level * 100} bonus points</p>
            <button
              onClick={() => {
                sound.click();
                nextLevel(level + 1);
              }}
              className="px-8 py-3 rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 font-bold hover:brightness-110 transition-all"
            >
              Next level
            </button>
          </div>
        ) : (
          <p className="text-center text-sm text-slate-500">
            Tapping a light flips it and its neighbors. Turn every light off — {lightsOn} still on.
          </p>
        )}
      </div>
    </GameShell>
  );
}
