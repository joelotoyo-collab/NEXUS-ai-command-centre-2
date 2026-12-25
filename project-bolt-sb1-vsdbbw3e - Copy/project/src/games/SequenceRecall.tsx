import { useCallback, useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { GameShell, StatusChip } from '@/components/GameShell';
import { sound } from '@/lib/audio';
import { useApp } from '@/lib/app-context';

const COLORS = [
  { on: 'bg-rose-400 shadow-rose-400/50', base: 'bg-rose-900/40' },
  { on: 'bg-sky-400 shadow-sky-400/50', base: 'bg-sky-900/40' },
  { on: 'bg-amber-300 shadow-amber-300/50', base: 'bg-amber-900/40' },
  { on: 'bg-emerald-400 shadow-emerald-400/50', base: 'bg-emerald-900/40' },
  { on: 'bg-violet-400 shadow-violet-400/50', base: 'bg-violet-900/40' },
  { on: 'bg-pink-400 shadow-pink-400/50', base: 'bg-pink-900/40' },
];

const TONES = [329.63, 392, 440, 523.25, 587.33, 659.25];

export default function SequenceRecall({ onExit }: { onExit: () => void }) {
  const { bestScores, saveScore, settings } = useApp();
  const [sequence, setSequence] = useState<number[]>([]);
  const [playerIdx, setPlayerIdx] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const [phase, setPhase] = useState<'idle' | 'showing' | 'playing' | 'failed'>('idle');
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  useEffect(() => clearTimers, []);

  const speed = Math.max(280, 700 - sequence.length * 25);

  const playSequence = useCallback(
    (seq: number[]) => {
      clearTimers();
      setPhase('showing');
      const gap = Math.max(280, 700 - seq.length * 25);
      seq.forEach((c, i) => {
        timers.current.push(
          window.setTimeout(() => {
            setActive(c);
            sound.tonePublic?.(TONES[c]);
          }, i * gap + 400)
        );
        timers.current.push(
          window.setTimeout(() => setActive(null), i * gap + 400 + gap * 0.6)
        );
      });
      timers.current.push(
        window.setTimeout(() => {
          setPhase('playing');
          setPlayerIdx(0);
        }, seq.length * gap + 600)
      );
    },
    []
  );

  const start = () => {
    const seq = [Math.floor(Math.random() * COLORS.length)];
    setSequence(seq);
    playSequence(seq);
  };

  const press = (c: number) => {
    if (phase !== 'playing') return;
    sound.tonePublic?.(TONES[c]);
    if (sequence[playerIdx] === c) {
      const nextIdx = playerIdx + 1;
      if (nextIdx === sequence.length) {
        setPhase('showing');
        const seq = [...sequence, Math.floor(Math.random() * COLORS.length)];
        setSequence(seq);
        timers.current.push(window.setTimeout(() => playSequence(seq), 600));
      } else {
        setPlayerIdx(nextIdx);
      }
    } else {
      clearTimers();
      setActive(null);
      setPhase('failed');
      sound.lose();
      const score = (sequence.length - 1) * 100;
      void saveScore('sequence-recall', score, false, { level: sequence.length - 1 });
    }
  };

  const level = sequence.length > 0 ? sequence.length - (phase === 'playing' ? 0 : 1) : 0;
  const best = bestScores['sequence-recall'] ?? 0;

  return (
    <GameShell title="Sequence Recall" onExit={onExit} onRestart={start} best={best}>
      <div className="w-full max-w-sm space-y-6 flex flex-col items-center">
        <div className="flex gap-2 flex-wrap justify-center">
          <StatusChip label="Level" value={level} />
          <StatusChip label="Score" value={((sequence.length - 1) * 100).toLocaleString()} />
          <StatusChip
            label="Watch or tap"
            value={phase === 'showing' ? 'Watch…' : phase === 'playing' ? 'Your turn' : phase === 'failed' ? 'Game over' : 'Ready'}
          />
        </div>
        <div className="grid grid-cols-2 gap-4 w-full aspect-square">
          {COLORS.map((col, i) => (
            <button
              key={i}
              onClick={() => press(i)}
              disabled={phase !== 'playing'}
              className={`rounded-2xl transition-all duration-150 border border-white/10 ${
                active === i ? `${col.on} shadow-lg scale-[1.03]` : `${col.base} hover:brightness-125`
              } ${phase === 'failed' && sequence[playerIdx] === i ? 'ring-2 ring-red-500' : ''} ${
                settings.reducedMotion ? '' : 'active:scale-95'
              } disabled:cursor-default`}
              aria-label={`Pad ${i + 1}`}
            />
          ))}
        </div>
        {(phase === 'idle' || phase === 'failed') && (
          <button
            onClick={start}
            className="flex items-center gap-2 px-8 py-3 rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 font-bold hover:brightness-110 transition-all"
          >
            <Play className="w-5 h-5" />
            {phase === 'failed' ? `Level ${sequence.length} — Try again` : 'Start'}
          </button>
        )}
        {phase === 'failed' && (
          <p className="text-slate-400 text-sm">You reached level {sequence.length - 1}. Score saved.</p>
        )}
      </div>
    </GameShell>
  );
}
