import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell, StatusChip } from '@/components/GameShell';
import { sound } from '@/lib/audio';
import { useApp } from '@/lib/app-context';

const WORDS = [
  'planet', 'silver', 'candle', 'garden', 'whisper', 'journal', 'puzzle', 'orchid',
  'marble', 'thunder', 'compass', 'lantern', 'meadow', 'copper', 'velvet', 'harbor',
  'shadow', 'bridge', 'forest', 'crystal', 'python', 'quartz', 'helmet', 'anchor',
  'frozen', 'wonder', 'circle', 'kernel', 'pepper', 'temple', 'pirate', 'saddle',
];

function scramble(word: string): string {
  const letters = word.split('');
  // Ensure the scrambled version differs from the original.
  for (let tries = 0; tries < 20; tries++) {
    for (let i = letters.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [letters[i], letters[j]] = [letters[j], letters[i]];
    }
    if (letters.join('') !== word) break;
  }
  return letters.join('');
}

interface Round {
  word: string;
  scrambled: string;
}

function nextWord(used: string[]): Round {
  const available = WORDS.filter((w) => !used.includes(w));
  const pool = available.length ? available : WORDS;
  const word = pool[Math.floor(Math.random() * pool.length)];
  return { word, scrambled: scramble(word) };
}

const ROUND_TIME = 60;

export default function WordScramble({ onExit }: { onExit: () => void }) {
  const { bestScores, saveScore } = useApp();
  const [used, setUsed] = useState<string[]>([]);
  const [round, setRound] = useState<Round>(() => nextWord([]));
  const [guess, setGuess] = useState('');
  const [score, setScore] = useState(0);
  const [solved, setSolved] = useState(0);
  const [skipped, setSkipped] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_TIME);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [feedback, setFeedback] = useState<'none' | 'ok' | 'bad'>('none');
  const inputRef = useRef<HTMLInputElement>(null);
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
      if (timeLeft <= 6) sound.tick();
    }, 1000);
    return () => window.clearTimeout(t);
  }, [running, timeLeft, finish]);

  const start = () => {
    setUsed([]);
    setRound(nextWord([]));
    setGuess('');
    setScore(0);
    setSolved(0);
    setSkipped(0);
    setTimeLeft(ROUND_TIME);
    setFinished(false);
    savedRef.current = false;
    setRunning(true);
    setFeedback('none');
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const submit = () => {
    if (!running) return;
    if (guess.trim().toLowerCase() === round.word) {
      sound.correct();
      const points = 100 + Math.max(0, timeLeft) * 2;
      setScore((s) => s + points);
      setSolved((s) => s + 1);
      const nextUsed = [...used, round.word];
      setUsed(nextUsed);
      setRound(nextWord(nextUsed));
      setGuess('');
      setFeedback('ok');
      setTimeout(() => setFeedback('none'), 500);
    } else {
      sound.wrong();
      setFeedback('bad');
      setTimeout(() => setFeedback('none'), 400);
    }
  };

  const skip = () => {
    if (!running) return;
    sound.click();
    setSkipped((s) => s + 1);
    const nextUsed = [...used, round.word];
    setUsed(nextUsed);
    setRound(nextWord(nextUsed));
    setGuess('');
    inputRef.current?.focus();
  };

  useEffect(() => {
    if (finished && !savedRef.current) {
      savedRef.current = true;
      void saveScore('word-scramble', score, solved > 0, { solved, skipped });
    }
  }, [finished, score, solved, skipped, saveScore]);

  return (
    <GameShell title="Word Scramble" onExit={onExit} onRestart={start} best={bestScores['word-scramble']}>
      <div className="w-full max-w-md space-y-5">
        <div className="flex gap-2 flex-wrap justify-center">
          <StatusChip label="Score" value={score.toLocaleString()} />
          <StatusChip label="Solved" value={solved} />
          <StatusChip label="Time" value={`${timeLeft}s`} />
        </div>
        {!running && !finished && (
          <div className="text-center space-y-4 py-8">
            <p className="text-slate-300">Unscramble as many words as you can in 60 seconds.</p>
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
            <p className="text-slate-300">
              You solved {solved} word{solved === 1 ? '' : 's'} for {score.toLocaleString()} points.
            </p>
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
            className={`space-y-5 rounded-2xl border p-6 transition-colors ${
              feedback === 'ok'
                ? 'border-emerald-400/60 bg-emerald-400/10'
                : feedback === 'bad'
                  ? 'border-rose-400/60 bg-rose-400/10'
                  : 'border-white/10 bg-slate-900/60'
            }`}
          >
            <div className="text-center">
              <p className="text-4xl font-black tracking-[0.3em] text-teal-300 uppercase">{round.scrambled}</p>
              <p className="mt-2 text-xs text-slate-500">{round.word.length} letters</p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
              className="flex gap-2"
            >
              <input
                ref={inputRef}
                value={guess}
                onChange={(e) => setGuess(e.target.value)}
                className="flex-1 px-4 py-3 rounded-xl bg-slate-800 border border-white/10 focus:border-teal-400 focus:outline-none text-center text-lg"
                placeholder="Your answer…"
                autoComplete="off"
                autoCapitalize="off"
              />
              <button
                type="submit"
                className="px-5 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold transition-colors"
              >
                Guess
              </button>
            </form>
            <button onClick={skip} className="w-full py-2 text-sm text-slate-400 hover:text-slate-200 transition-colors">
              Skip word
            </button>
          </div>
        )}
      </div>
    </GameShell>
  );
}
