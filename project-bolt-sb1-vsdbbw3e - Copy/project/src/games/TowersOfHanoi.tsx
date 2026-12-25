import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell, StatusChip } from '@/components/GameShell';
import { sound } from '@/lib/audio';
import { useApp } from '@/lib/app-context';

const MIN_DISCS = 3;
const MAX_DISCS = 6;

function optimal(disks: number): number {
  return 2 ** disks - 1;
}

export default function TowersOfHanoi({ onExit }: { onExit: () => void }) {
  const { bestScores, saveScore } = useApp();
  const [disks, setDisks] = useState(4);
  const [pegs, setPegs] = useState<number[][]>([[], [], []]);
  const [selected, setSelected] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [done, setDone] = useState(false);
  const savedRef = useRef(false);

  const start = useCallback((n: number) => {
    const first = Array.from({ length: n }, (_, i) => n - i); // bottom = largest
    setPegs([first, [], []]);
    setSelected(null);
    setMoves(0);
    setDone(false);
    savedRef.current = false;
  }, []);

  useEffect(() => {
    start(disks);
  }, [disks, start]);

  const minMoves = optimal(disks);
  const score = done ? Math.max(50, 1000 - (moves - minMoves) * 40) : 0;

  const tapPeg = (peg: number) => {
    if (done) return;
    if (selected === null) {
      if (!pegs[peg].length) return;
      setSelected(peg);
      sound.click();
      return;
    }
    if (selected === peg) {
      setSelected(null);
      return;
    }
    const from = pegs[selected];
    const to = pegs[peg];
    const disc = from[from.length - 1];
    if (to.length && to[to.length - 1] < disc) {
      sound.wrong();
      setSelected(null);
      return;
    }
    const next = pegs.map((p) => [...p]);
    next[selected].pop();
    next[peg].push(disc);
    setPegs(next);
    setSelected(null);
    setMoves((m) => m + 1);
    sound.flip();
    if (next[2].length === disks) {
      setDone(true);
      sound.win();
    }
  };

  useEffect(() => {
    if (done && !savedRef.current) {
      savedRef.current = true;
      void saveScore('towers-of-hanoi', score, true, { disks, moves, optimal: minMoves });
    }
  }, [done, score, disks, moves, minMoves, saveScore]);

  return (
    <GameShell title="Towers of Hanoi" onExit={onExit} onRestart={() => start(disks)} best={bestScores['towers-of-hanoi']}>
      <div className="w-full max-w-md space-y-5">
        <div className="flex gap-2 flex-wrap justify-center items-center">
          <StatusChip label="Moves" value={moves} />
          <StatusChip label="Perfect" value={minMoves} />
          {done && <StatusChip label="Score" value={score.toLocaleString()} />}
          <div className="flex gap-1 items-center">
            {[3, 4, 5, 6].map((n) => (
              <button
                key={n}
                onClick={() => {
                  sound.click();
                  setDisks(n);
                }}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-colors ${
                  disks === n ? 'bg-teal-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {pegs.map((peg, i) => (
            <button
              key={i}
              onClick={() => tapPeg(i)}
              className={`relative h-56 rounded-xl border transition-colors flex flex-col-reverse items-center justify-start pb-2 gap-1 ${
                selected === i ? 'border-teal-400 bg-teal-400/10' : 'border-white/10 bg-slate-900/60 hover:bg-slate-800/60'
              }`}
              aria-label={`Peg ${i + 1} with ${peg.length} discs`}
            >
              <span className="absolute bottom-2 w-[72%] h-2 rounded-full bg-slate-700" />
              <span className="absolute bottom-2 w-2 h-[85%] rounded-full bg-slate-700" />
              <div className="flex flex-col-reverse justify-start items-center gap-1 h-full w-full pt-2 relative z-10">
                {peg.map((d) => (
                  <div
                    key={d}
                    className="h-6 rounded-full"
                    style={{
                      width: `${30 + (d / disks) * 65}%`,
                      background: `linear-gradient(180deg, hsl(${160 + d * 24} 70% 55%), hsl(${160 + d * 24} 70% 40%))`,
                    }}
                  />
                ))}
              </div>
              <span className="absolute top-1.5 text-xs text-slate-500">{i + 1}</span>
            </button>
          ))}
        </div>

        {done ? (
          <div className="text-center space-y-2">
            <p className="text-xl font-bold text-emerald-400">
              Solved in {moves} moves{moves === minMoves ? ' — perfect!' : ` (best possible: ${minMoves})`}
            </p>
            <button
              onClick={() => start(disks)}
              className="px-8 py-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-colors"
            >
              Play again
            </button>
          </div>
        ) : (
          <p className="text-center text-sm text-slate-500">
            Move the whole tower to peg 3. Tap a peg to pick up its top disc, then tap where it goes. Bigger discs can't sit on smaller ones.
          </p>
        )}
      </div>
    </GameShell>
  );
}
