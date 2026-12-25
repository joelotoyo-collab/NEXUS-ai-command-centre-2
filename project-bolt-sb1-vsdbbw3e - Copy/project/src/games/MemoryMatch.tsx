import { useCallback, useEffect, useState } from 'react';
import { GameShell, StatusChip } from '@/components/GameShell';
import { sound } from '@/lib/audio';
import { useApp } from '@/lib/app-context';

interface Card {
  id: number;
  icon: string;
  matched: boolean;
}

const ICONS = ['🧠', '⚡', '🔮', '🚀', '🌿', '🎲', '🌊', '🔥'];

function buildDeck(): Card[] {
  const deck = [...ICONS, ...ICONS];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.map((icon, id) => ({ id, icon, matched: false }));
}

export default function MemoryMatch({ onExit }: { onExit: () => void }) {
  const { bestScores, saveScore } = useApp();
  const [deck, setDeck] = useState<Card[]>(buildDeck);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [done, setDone] = useState(false);

  const matchedPairs = deck.filter((c) => c.matched).length / 2;
  const score = Math.max(0, 1000 - moves * 20 + matchedPairs * 10);

  const reset = useCallback(() => {
    setDeck(buildDeck());
    setFlipped([]);
    setMoves(0);
    setDone(false);
  }, []);

  const handleClick = (id: number) => {
    if (done || flipped.includes(id) || flipped.length === 2) return;
    const card = deck.find((c) => c.id === id);
    if (!card || card.matched) return;
    sound.flip();
    const next = [...flipped, id];
    setFlipped(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = next.map((i) => deck.find((c) => c.id === i)!);
      if (a.icon === b.icon) {
        sound.match();
        setTimeout(() => {
          setDeck((d) => d.map((c) => (c.icon === a.icon ? { ...c, matched: true } : c)));
          setFlipped([]);
        }, 350);
      } else {
        sound.wrong();
        setTimeout(() => setFlipped([]), 800);
      }
    }
  };

  useEffect(() => {
    if (!done && deck.length > 0 && deck.every((c) => c.matched)) {
      setDone(true);
      sound.win();
      void saveScore('memory-match', score, true, { moves });
    }
  }, [deck, done, score, moves, saveScore]);

  return (
    <GameShell title="Memory Match" onExit={onExit} onRestart={reset} best={bestScores['memory-match']}>
      <div className="w-full max-w-md space-y-5">
        <div className="flex gap-2 flex-wrap justify-center">
          <StatusChip label="Moves" value={moves} />
          <StatusChip label="Pairs" value={`${matchedPairs}/${ICONS.length}`} />
          <StatusChip label="Score" value={score.toLocaleString()} />
        </div>
        <div className="grid grid-cols-4 gap-3">
          {deck.map((card) => {
            const faceUp = card.matched || flipped.includes(card.id);
            return (
              <button
                key={card.id}
                onClick={() => handleClick(card.id)}
                className={`aspect-square rounded-xl text-3xl flex items-center justify-center transition-all duration-300 [transform-style:preserve-backface] ${
                  faceUp
                    ? 'bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-900 shadow-lg shadow-emerald-500/20'
                    : 'bg-slate-800 hover:bg-slate-700 border border-white/10 hover:scale-[1.03] active:scale-95'
                } ${card.matched ? 'opacity-60' : ''}`}
                aria-label={faceUp ? `Card ${card.icon}` : 'Hidden card'}
              >
                {faceUp ? card.icon : '?'}
              </button>
            );
          })}
        </div>
        {done && (
          <div className="text-center space-y-2">
            <p className="text-xl font-bold text-emerald-400">Solved in {moves} moves!</p>
            <p className="text-slate-400">Final score: {score.toLocaleString()}</p>
            <button
              onClick={reset}
              className="mt-2 px-6 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-colors"
            >
              Play again
            </button>
          </div>
        )}
      </div>
    </GameShell>
  );
}
