import { useState } from 'react';
import { Volume2, VolumeX, Music, Music2, X, BarChart3, Trophy } from 'lucide-react';
import { useApp } from '@/lib/app-context';
import { sound } from '@/lib/audio';
import { GAMES } from '@/lib/app-context';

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

export function SettingsPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { settings, updateSettings } = useApp();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full sm:max-w-md bg-slate-900 border border-white/10 rounded-t-3xl sm:rounded-3xl p-6 space-y-6 max-h-[85vh] overflow-y-auto animate-[sheetUp_0.25s_ease-out]">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Settings</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 transition-colors"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <label className="block space-y-2">
          <span className="text-sm text-slate-400">Player name</span>
          <input
            value={settings.playerName}
            onChange={(e) => updateSettings({ playerName: e.target.value.slice(0, 24) })}
            className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-white/10 focus:border-teal-400 focus:outline-none"
            placeholder="Your name"
          />
        </label>

        <div className="space-y-3">
          <Toggle
            icon={settings.soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            label="Sound effects"
            on={settings.soundEnabled}
            onChange={(v) => updateSettings({ soundEnabled: v })}
          />
          <Toggle
            icon={settings.musicEnabled ? <Music2 className="w-5 h-5" /> : <Music className="w-5 h-5" />}
            label="Background music"
            on={settings.musicEnabled}
            onChange={(v) => updateSettings({ musicEnabled: v })}
          />
        </div>

        <label className="block space-y-2">
          <span className="text-sm text-slate-400">Volume — {settings.volume}%</span>
          <input
            type="range"
            min={0}
            max={100}
            value={settings.volume}
            onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
            className="w-full accent-teal-400"
          />
        </label>

        <Toggle
          icon={<BarChart3 className="w-5 h-5" />}
          label="Reduce animations"
          on={settings.reducedMotion}
          onChange={(v) => updateSettings({ reducedMotion: v })}
        />
      </div>
    </div>
  );
}

function Toggle({
  icon,
  label,
  on,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      onClick={() => {
        sound.click();
        onChange(!on);
      }}
      className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl bg-slate-800/70 hover:bg-slate-800 border border-white/5 transition-colors"
    >
      <span className={on ? 'text-teal-400' : 'text-slate-500'}>{icon}</span>
      <span className="flex-1 text-left font-medium">{label}</span>
      <span
        className={`w-11 h-6 rounded-full relative transition-colors ${on ? 'bg-teal-500' : 'bg-slate-600'}`}
      >
        <span
          className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${on ? 'translate-x-[22px]' : 'translate-x-0.5'}`}
        />
      </span>
    </button>
  );
}

export function StatsPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { bestScores, gamesPlayed, settings } = useApp();
  if (!open) return null;
  const totalPlays = Object.values(gamesPlayed).reduce((a, b) => a + b, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full sm:max-w-md bg-slate-900 border border-white/10 rounded-t-3xl sm:rounded-3xl p-6 space-y-5 max-h-[85vh] overflow-y-auto animate-[sheetUp_0.25s_ease-out]">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">{settings.playerName}'s stats</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 transition-colors"
            aria-label="Close stats"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-sm text-slate-400">{totalPlays} rounds played all-time</p>
        <div className="space-y-2">
          {GAMES.map((g) => (
            <div key={g.id} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-800/70 border border-white/5">
              <span className="text-2xl">{GAME_ICONS[g.id]}</span>
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{g.name}</p>
                <p className="text-xs text-slate-400">{gamesPlayed[g.id] ?? 0} rounds played</p>
              </div>
              <div className="text-right">
                <p className="text-amber-400 font-bold">
                  {bestScores[g.id]?.toLocaleString() ?? '—'}
                </p>
                <p className="text-xs text-slate-500">best</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
