import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { X, RotateCcw, Trophy } from 'lucide-react';
import { sound } from '@/lib/audio';

export function GameShell({
  title,
  onExit,
  onRestart,
  status,
  best,
  children,
}: {
  title: string;
  onExit: () => void;
  onRestart?: () => void;
  status?: ReactNode;
  best?: number;
  children: ReactNode;
}) {
  const exitRef = useRef(onExit);
  exitRef.current = onExit;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') exitRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="flex items-center gap-3 px-4 py-3 border-b border-white/10 bg-slate-900/60 backdrop-blur sticky top-0 z-10">
        <button
          onClick={() => {
            sound.click();
            onExit();
          }}
          className="p-2 rounded-full hover:bg-white/10 transition-colors"
          aria-label="Back to games"
        >
          <X className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold flex-1 truncate">{title}</h1>
        {typeof best === 'number' && (
          <div className="hidden sm:flex items-center gap-1.5 text-amber-400 text-sm font-semibold">
            <Trophy className="w-4 h-4" />
            Best {best.toLocaleString()}
          </div>
        )}
        {onRestart && (
          <button
            onClick={() => {
              sound.click();
              onRestart();
            }}
            className="p-2 rounded-full hover:bg-white/10 transition-colors"
            aria-label="Restart game"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        )}
      </header>
      {status && (
        <div className="px-4 py-2 flex items-center gap-3 text-sm flex-wrap sm:hidden bg-slate-900/40">
          {status}
        </div>
      )}
      <main className="flex-1 flex flex-col items-center justify-center p-4">{children}</main>
    </div>
  );
}

export function StatusChip({ label, value }: { label: string; value: ReactNode }) {
  return (
    <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-sm">
      <span className="text-slate-400 mr-1.5">{label}</span>
      <span className="font-semibold text-slate-100">{value}</span>
    </span>
  );
}
