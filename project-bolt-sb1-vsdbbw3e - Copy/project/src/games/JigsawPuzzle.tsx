import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Timer } from 'lucide-react';
import { GameShell, StatusChip } from '@/components/GameShell';
import { sound } from '@/lib/audio';
import { useApp } from '@/lib/app-context';

interface Photo {
  id: string;
  label: string;
  url: string;
}

const PHOTOS: Photo[] = [
  {
    id: 'balloons',
    label: 'Balloons',
    url: 'https://images.pexels.com/photos/19326083/pexels-photo-19326083.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  },
  {
    id: 'beach',
    label: 'Sunset',
    url: 'https://images.pexels.com/photos/12446345/pexels-photo-12446345.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  },
  {
    id: 'corgi',
    label: 'Corgi',
    url: 'https://images.pexels.com/photos/7296955/pexels-photo-7296955.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  },
  {
    id: 'lake',
    label: 'Lake',
    url: 'https://images.pexels.com/photos/36103492/pexels-photo-36103492.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  },
];

const ROWS = 3;
const COLS = 4;
const PIECES = ROWS * COLS;

function shuffledSlots(): number[] {
  const slots = Array.from({ length: PIECES }, (_, i) => i);
  // Leave one piece pre-placed to give players a foothold.
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  return slots;
}

export default function JigsawPuzzle({ onExit }: { onExit: () => void }) {
  const { bestScores, saveScore } = useApp();
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [slots, setSlots] = useState<number[]>(() => shuffledSlots());
  const [selected, setSelected] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const savedRef = useRef(false);

  const placed = useMemo(() => slots.filter((p, i) => p === i).length, [slots]);

  const start = useCallback((p: Photo) => {
    setPhoto(p);
    setSlots(shuffledSlots());
    setSelected(null);
    setSeconds(0);
    setRunning(true);
    setDone(false);
    savedRef.current = false;
  }, []);

  useEffect(() => {
    if (!running || done) return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [running, done]);

  const score = Math.max(100, 3000 - seconds * 8);

  const tapPiece = (slotIdx: number) => {
    if (done) return;
    if (selected === null) {
      if (slots[slotIdx] === slotIdx) return;
      setSelected(slotIdx);
      sound.flip();
      return;
    }
    if (selected === slotIdx) {
      setSelected(null);
      return;
    }
    const next = [...slots];
    [next[selected], next[slotIdx]] = [next[slotIdx], next[selected]];
    setSlots(next);
    setSelected(null);
    sound.click();
    if (next.every((p, i) => p === i)) {
      setDone(true);
      setRunning(false);
      sound.win();
    } else {
      const improved = next.filter((p, i) => p === i).length;
      if (improved > placed) sound.correct();
    }
  };

  useEffect(() => {
    if (done && !savedRef.current) {
      savedRef.current = true;
      void saveScore('jigsaw-puzzle', score, true, { seconds, photo: photo?.label });
    }
  }, [done, score, seconds, photo, saveScore]);

  // ---- Photo picker screen ----
  if (!photo) {
    return (
      <GameShell title="Jigsaw Puzzle" onExit={onExit} best={bestScores['jigsaw-puzzle']}>
        <div className="w-full max-w-md space-y-5">
          <p className="text-center text-slate-300">Pick a picture to puzzle over:</p>
          <div className="grid grid-cols-2 gap-4">
            {PHOTOS.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  sound.click();
                  start(p);
                }}
                className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-white/10 hover:border-teal-400/70 transition-all hover:scale-[1.02] active:scale-[0.99]"
              >
                <img
                  src={p.url}
                  alt={p.label}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent" />
                <span className="absolute bottom-2 left-3 text-sm font-bold flex items-center gap-1.5">
                  <Image className="w-4 h-4" /> {p.label}
                </span>
              </button>
            ))}
          </div>
          <p className="text-center text-xs text-slate-500">
            Swap any two pieces until every one is home. One piece starts in place.
          </p>
        </div>
      </GameShell>
    );
  }

  // ---- Puzzle board screen ----
  return (
    <GameShell title={`Jigsaw — ${photo.label}`} onExit={onExit} onRestart={() => setPhoto(null)} best={bestScores['jigsaw-puzzle']}>
      <div className="w-full max-w-md space-y-4">
        <div className="flex gap-2 flex-wrap justify-center">
          <StatusChip label="Placed" value={`${placed}/${PIECES}`} />
          <StatusChip label="Time" value={`${seconds}s`} />
          <button
            onMouseDown={() => setShowPreview(true)}
            onMouseUp={() => setShowPreview(false)}
            onMouseLeave={() => setShowPreview(false)}
            onTouchStart={() => setShowPreview(true)}
            onTouchEnd={() => setShowPreview(false)}
            className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-sm hover:bg-white/10 transition-colors flex items-center gap-1.5"
          >
            <Timer className="w-4 h-4" /> Hold to peek
          </button>
        </div>

        <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden border border-white/10 bg-slate-900">
          {showPreview && (
            <img src={photo.url} alt="Preview" className="absolute inset-0 w-full h-full object-cover z-20 pointer-events-none" />
          )}
          <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridTemplateRows: `repeat(${ROWS}, 1fr)` }}>
            {slots.map((pieceIdx, slotIdx) => {
              const r = Math.floor(pieceIdx / COLS);
              const c = pieceIdx % COLS;
              return (
                <button
                  key={slotIdx}
                  onClick={() => tapPiece(slotIdx)}
                  className={`relative overflow-hidden transition-all duration-150 ${
                    selected === slotIdx ? 'z-10 ring-2 ring-teal-400' : ''
                  } ${pieceIdx === slotIdx ? 'cursor-default' : 'cursor-pointer hover:brightness-125'}`}
                  aria-label={`Piece for row ${r + 1}, column ${c + 1}`}
                >
                  <img
                    src={photo.url}
                    alt=""
                    className="absolute w-[400%] h-[300%] max-w-none pointer-events-none select-none"
                    style={{
                      left: `${-c * 100}%`,
                      top: `${-r * 100}%`,
                    }}
                    draggable={false}
                  />
                  {selected === slotIdx && <span className="absolute inset-0 bg-teal-400/25 pointer-events-none" />}
                  {pieceIdx === slotIdx && (
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-400 pointer-events-none" />
                  )}
                </button>
              );
            })}
          </div>
          {done && (
            <div className="absolute inset-0 z-30 bg-slate-950/70 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
              <p className="text-3xl font-black text-emerald-400">Picture complete!</p>
              <p className="text-slate-300">
                {seconds}s · {score.toLocaleString()} pts
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => start(photo)}
                  className="px-6 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-colors"
                >
                  Shuffle again
                </button>
                <button
                  onClick={() => setPhoto(null)}
                  className="px-6 py-2.5 rounded-full bg-slate-700 hover:bg-slate-600 font-bold transition-colors"
                >
                  New picture
                </button>
              </div>
            </div>
          )}
        </div>
        <p className="text-center text-sm text-slate-500">Tap one piece, then another, to swap them.</p>
      </div>
    </GameShell>
  );
}
