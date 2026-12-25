import { useEffect, useState } from 'react';
import { Brain } from 'lucide-react';

export function SplashScreen({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const total = 2200;
    const tick = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / total) * 100);
      setProgress(pct);
      if (pct >= 100) {
        window.clearInterval(tick);
        onDone();
      }
    }, 30);
    return () => window.clearInterval(tick);
  }, [onDone]);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-8 overflow-hidden relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(20,184,166,0.15),transparent_60%)]" />
      <div className="relative flex flex-col items-center gap-6">
        <div className="relative">
          <div className="absolute inset-0 rounded-3xl bg-teal-400/30 blur-2xl animate-pulse" />
          <div className="relative w-24 h-24 rounded-3xl bg-gradient-to-br from-teal-400 to-emerald-600 flex items-center justify-center shadow-2xl shadow-teal-500/30 animate-[splashPop_0.7s_ease-out]">
            <Brain className="w-12 h-12 text-slate-950" strokeWidth={2.4} />
          </div>
        </div>
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-black tracking-tight text-slate-50 animate-[splashFade_0.9s_ease-out]">
            Mind Puzzle
          </h1>
          <p className="text-slate-400 animate-[splashFade_1.3s_ease-out]">Train your brain, one puzzle at a time</p>
        </div>
        <div className="w-52 h-1.5 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-500 transition-[width] duration-100 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
