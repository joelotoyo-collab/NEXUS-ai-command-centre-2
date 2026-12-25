import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell, StatusChip } from '@/components/GameShell';
import { sound } from '@/lib/audio';
import { useApp } from '@/lib/app-context';

interface Problem {
  text: string;
  answer: number;
  choices: number[];
}

function makeProblem(level: number): Problem {
  const ops = level < 3 ? ['+', '-'] : level < 6 ? ['+', '-', '×'] : ['+', '-', '×', '÷'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  const cap = 10 + level * 5;
  let a = Math.floor(Math.random() * cap) + 2;
  let b = Math.floor(Math.random() * cap) + 2;
  let answer: number;
  switch (op) {
    case '+':
      answer = a + b;
      break;
    case '-':
      if (b > a) [a, b] = [b, a];
      answer = a - b;
      break;
    case '×':
      a = Math.floor(Math.random() * (Math.min(cap, 12))) + 2;
      b = Math.floor(Math.random() * (Math.min(cap, 12))) + 2;
      answer = a * b;
      break;
    default:
      answer = a;
      b = Math.floor(Math.random() * 9) + 2;
      a = answer * b;
  }
  const choices = new Set<number>([answer]);
  while (choices.size < 4) {
    const delta = Math.floor(Math.random() * 15) - 7;
    const cand = answer + (delta === 0 ? 3 : delta);
    if (cand !== answer && cand >= 0) choices.add(cand);
  }
  return {
    text: `${a} ${op} ${b}`,
    answer,
    choices: [...choices].sort(() => Math.random() - 0.5),
  };
}

const GAME_TIME = 45;

export default function MathBlitz({ onExit }: { onExit: () => void }) {
  const { bestScores, saveScore } = useApp();
  const [level, setLevel] = useState(1);
  const [problem, setProblem] = useState<Problem>(() => makeProblem(1));
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_TIME);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [flash, setFlash] = useState<'none' | 'ok' | 'bad'>('none');
  const savedRef = useRef(false);

  const finish = useCallback(() => {
    setRunning(false);
    setFinished(true);
    sound.win();
  }, []);

  useEffect(() => {
    if (!running) return;
    if (timeLeft <= 0) {
      finish();
      return;
    }
    const t = window.setTimeout(() => {
      setTimeLeft((s) => s - 1);
      if (timeLeft <= 5) sound.tick();
    }, 1000);
    return () => window.clearTimeout(t);
  }, [running, timeLeft, finish]);

  const start = () => {
    setLevel(1);
    setProblem(makeProblem(1));
    setScore(0);
    setStreak(0);
    setTimeLeft(GAME_TIME);
    setFinished(false);
    savedRef.current = false;
    setRunning(true);
  };

  const answerPicked = (choice: number) => {
    if (!running) return;
    if (choice === problem.answer) {
      sound.correct();
      setScore((s) => s + 50 + streak * 10 + Math.max(0, timeLeft));
      setStreak((s) => s + 1);
      setFlash('ok');
      const nextLevel = Math.min(10, Math.floor((streak + 1) / 4) + 1);
      setLevel(nextLevel);
      setProblem(makeProblem(nextLevel));
    } else {
      sound.wrong();
      setStreak(0);
      setTimeLeft((t) => Math.max(1, t - 3));
      setFlash('bad');
    }
    setTimeout(() => setFlash('none'), 300);
  };

  useEffect(() => {
    if (finished && !savedRef.current) {
      savedRef.current = true;
      void saveScore('math-blitz', score, score > 300, { level });
    }
  }, [finished, score, level, saveScore]);

  return (
    <GameShell title="Math Blitz" onExit={onExit} onRestart={start} best={bestScores['math-blitz']}>
      <div className="w-full max-w-md space-y-6">
        <div className="flex gap-2 flex-wrap justify-center">
          <StatusChip label="Score" value={score.toLocaleString()} />
          <StatusChip label="Streak" value={`×${streak}`} />
          <StatusChip label="Time" value={`${timeLeft}s`} />
        </div>
        {!running && !finished && (
          <div className="text-center space-y-4 py-8">
            <p className="text-slate-300">
              Solve as many equations as you can in 45 seconds. Wrong answers cost 3 seconds!
            </p>
            <button
              onClick={start}
              className="px-8 py-3 rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 font-bold hover:brightness-110 transition-all"
            >
              Start
            </button>
          </div>
        )}
        {finished && (
          <div className="text-center space-y-3 py-8">
            <p className="text-3xl font-black text-emerald-400">Time's up!</p>
            <p className="text-slate-300">Final score: {score.toLocaleString()}</p>
            <button
              onClick={start}
              className="px-8 py-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-colors"
            >
              Play again
            </button>
          </div>
        )}
        {running && (
          <div
            className={`rounded-2xl border p-6 space-y-6 transition-colors ${
              flash === 'ok'
                ? 'border-emerald-400/60 bg-emerald-400/10'
                : flash === 'bad'
                  ? 'border-rose-400/60 bg-rose-400/10'
                  : 'border-white/10 bg-slate-900/60'
            }`}
          >
            <p className="text-center text-5xl font-black tracking-wide">{problem.text}</p>
            <div className="grid grid-cols-2 gap-3">
              {problem.choices.map((c) => (
                <button
                  key={c}
                  onClick={() => answerPicked(c)}
                  className="py-4 rounded-xl bg-slate-800 border border-white/10 hover:border-teal-400 hover:bg-slate-700 font-bold text-xl transition-all active:scale-95"
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </GameShell>
  );
}
