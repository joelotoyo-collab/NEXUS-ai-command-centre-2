import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { supabase } from './supabase';
import { sound } from './audio';

export interface Settings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  volume: number;
  playerName: string;
  reducedMotion: boolean;
}

export const GAMES = [
  { id: 'memory-match', name: 'Memory Match', desc: 'Flip cards and find every matching pair.' },
  { id: 'sequence-recall', name: 'Sequence Recall', desc: 'Repeat the growing pattern of lights.' },
  { id: '2048', name: '2048', desc: 'Slide tiles and merge numbers to reach 2048.' },
  { id: 'word-scramble', name: 'Word Scramble', desc: 'Unscramble as many words as you can.' },
  { id: 'math-blitz', name: 'Math Blitz', desc: 'Race the clock with quick equations.' },
  { id: 'sliding-puzzle', name: 'Sliding Puzzle', desc: 'Order the tiles from 1 to 15.' },
  { id: 'jigsaw-puzzle', name: 'Jigsaw Puzzle', desc: 'Drag the pieces to rebuild the picture.' },
  { id: 'lights-out', name: 'Lights Out', desc: 'Switch off every light in the grid.' },
  { id: 'mini-sudoku', name: 'Mini Sudoku', desc: 'Fill the 6×6 grid without repeats.' },
  { id: 'chess', name: 'Chess', desc: 'Play the computer — castling, check and checkmate.' },
  { id: 'towers-of-hanoi', name: 'Towers of Hanoi', desc: 'Move the tower across, fewest moves wins.' },
  { id: 'n-queens', name: 'N-Queens', desc: 'Place six queens that never attack each other.' },
] as const;

export type GameId = (typeof GAMES)[number]['id'];

interface AppContextValue {
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  bestScores: Record<string, number>;
  gamesPlayed: Record<string, number>;
  saveScore: (gameId: GameId, score: number, won: boolean, details?: Record<string, unknown>) => Promise<void>;
}

const DEFAULT_SETTINGS: Settings = {
  soundEnabled: true,
  musicEnabled: true,
  volume: 70,
  playerName: 'Player',
  reducedMotion: false,
};

const AppContext = createContext<AppContextValue | null>(null);

const noopAsync = async () => {};

// Fallback used only if the context is momentarily unavailable (e.g. during a
// hot module swap). Prevents a blank page; real usage always has the provider.
const FALLBACK: AppContextValue = {
  settings: DEFAULT_SETTINGS,
  updateSettings: () => {},
  bestScores: {},
  gamesPlayed: {},
  saveScore: noopAsync,
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [bestScores, setBestScores] = useState<Record<string, number>>({});
  const [gamesPlayed, setGamesPlayed] = useState<Record<string, number>>({});
  const settingsLoaded = useRef(false);

  // Load settings + score stats from the database once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [{ data: s }, { data: scores }] = await Promise.all([
        supabase.from('app_settings').select('*').eq('id', 'default').maybeSingle(),
        supabase.from('game_scores').select('game_id, score, created_at'),
      ]);
      if (cancelled) return;
      if (s) {
        setSettings({
          soundEnabled: s.sound_enabled,
          musicEnabled: s.music_enabled,
          volume: s.volume,
          playerName: s.player_name,
          reducedMotion: s.reduced_motion,
        });
      }
      if (scores) {
        const best: Record<string, number> = {};
        const played: Record<string, number> = {};
        for (const r of scores as { game_id: string; score: number }[]) {
          played[r.game_id] = (played[r.game_id] ?? 0) + 1;
          if (r.score > (best[r.game_id] ?? -Infinity)) best[r.game_id] = r.score;
        }
        setBestScores(best);
        setGamesPlayed(played);
      }
      settingsLoaded.current = true;
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Push audio settings to the sound engine whenever they change.
  useEffect(() => {
    sound.applySettings(settings.soundEnabled, settings.musicEnabled, settings.volume);
  }, [settings.soundEnabled, settings.musicEnabled, settings.volume]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void supabase
        .from('app_settings')
        .update({
          sound_enabled: next.soundEnabled,
          music_enabled: next.musicEnabled,
          volume: next.volume,
          player_name: next.playerName,
          reduced_motion: next.reducedMotion,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 'default');
      return next;
    });
  }, []);

  const saveScore = useCallback(
    async (gameId: GameId, score: number, won: boolean, details?: Record<string, unknown>) => {
      const { error } = await supabase.from('game_scores').insert({
        game_id: gameId,
        score,
        won,
        details: details ?? null,
      });
      if (!error) {
        setBestScores((prev) => ({ ...prev, [gameId]: Math.max(score, prev[gameId] ?? -Infinity) }));
        setGamesPlayed((prev) => ({ ...prev, [gameId]: (prev[gameId] ?? 0) + 1 }));
      }
    },
    []
  );

  const value = useMemo(
    () => ({ settings, updateSettings, bestScores, gamesPlayed, saveScore }),
    [settings, updateSettings, bestScores, gamesPlayed, saveScore]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    console.warn('useApp used outside AppProvider — using defaults');
    return FALLBACK;
  }
  return ctx;
}
