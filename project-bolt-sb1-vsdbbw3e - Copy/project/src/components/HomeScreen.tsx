import { Settings, BarChart3, Play } from 'lucide-react';
import { useApp, GAMES } from '@/lib/app-context';
import { sound } from '@/lib/audio';

const GAME_ICONS: Record<string, string> = {
  'memory-match': '🧠',
  'sequence-recall': '🎯',
  '2048': '🔢',
  'word-scramble': '📝',
  'math-blitz': '⚡',
  'sliding-puzzle': '🧩',
  'jigsaw-puzzle': '🖼️',
  'lights-out': '💡',
  'mini-sudoku': '🔨',
  chess: '♟️',
  'towers-of-hanoi': '🗼',
  'n-queens': '♛',
};

const GAME_GRADIENTS: Record<string, string> = {
  'memory-match': 'from-teal-500/20 to-emerald-500/10 border-teal-400/20 hover:border-teal-400/60',
  'sequence-recall': 'from-rose-500/20 to-orange-500/10 border-rose-400/20 hover:border-rose-400/60',
  '2048': 'from-amber-500/20 to-yellow-500/10 border-amber-400/20 hover:border-amber-400/60',
  'word-scramble': 'from-sky-500/20 to-cyan-500/10 border-sky-400/20 hover:border-sky-400/60',
  'math-blitz': 'from-lime-500/20 to-green-500/10 border-lime-400/20 hover:border-lime-400/60',
  'sliding-puzzle': 'from-fuchsia-500/20 to-pink-500/10 border-fuchsia-400/20 hover:border-fuchsia-400/60',
  'jigsaw-puzzle': 'from-indigo-500/20 to-blue-500/10 border-indigo-400/20 hover:border-indigo-400/60',
  'lights-out': 'from-yellow-500/20 to-orange-500/10 border-yellow-400/20 hover:border-yellow-400/60',
  'mini-sudoku': 'from-cyan-500/20 to-teal-500/10 border-cyan-400/20 hover:border-cyan-400/60',
  chess: 'from-slate-400/20 to-slate-600/10 border-slate-300/20 hover:border-slate-300/60',
  'towers-of-hanoi': 'from-orange-500/20 to-red-500/10 border-orange-400/20 hover:border-orange-400/60',
  'n-queens': 'from-violet-500/20 to-purple-500/10 border-violet-400/20 hover:border-violet-400/60',
};

export function HomeScreen({
  onPlay,
  onOpenSettings,
  onOpenStats,
}: {
  onPlay: (gameId: string) => void;
  onOpenSettings: () => void;
  onOpenStats: () => void;
}) {
  const { settings, bestScores } = useApp();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top,rgba(20,184,166,0.12),transparent_55%)]" />
      <div className="relative max-w-3xl mx-auto px-4 py-6 sm:py-10">
        <header className="flex items-center gap-3 mb-8">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-600 flex items-center justify-center text-xl shadow-lg shadow-teal-500/20">
            🧠
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-black tracking-tight">Mind Puzzle</h1>
            <p className="text-sm text-slate-400">Welcome back, {settings.playerName}</p>
          </div>
          <button
            onClick={() => {
              sound.click();
              onOpenStats();
            }}
            className="p-3 rounded-full hover:bg-white/10 transition-colors"
            aria-label="View stats"
          >
            <BarChart3 className="w-5 h-5" />
          </button>
          <button
            onClick={() => {
              sound.click();
              onOpenSettings();
            }}
            className="p-3 rounded-full hover:bg-white/10 transition-colors"
            aria-label="Open settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </header>

        <div className="grid sm:grid-cols-2 gap-4">
          {GAMES.map((game) => (
            <button
              key={game.id}
              onClick={() => {
                sound.click();
                onPlay(game.id);
              }}
              className={`group text-left rounded-2xl border bg-gradient-to-br p-5 transition-all duration-200 hover:scale-[1.02] hover:shadow-xl active:scale-[0.99] ${GAME_GRADIENTS[game.id]}`}
            >
              <div className="flex items-start gap-4">
                <span className="text-4xl group-hover:scale-110 transition-transform">{GAME_ICONS[game.id]}</span>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-lg">{game.name}</h3>
                  <p className="text-sm text-slate-400 leading-snug">{game.desc}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400">
                      🏆 {bestScores[game.id]?.toLocaleString() ?? '—'}
                    </span>
                    <span className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-teal-300 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play className="w-3 h-3" /> Play
                    </span>
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>

        <p className="text-center text-xs text-slate-600 mt-10">Progress is saved automatically to your account.</p>
      </div>
    </div>
  );
}
