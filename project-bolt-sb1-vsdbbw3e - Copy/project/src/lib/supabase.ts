import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface ScoreRow {
  id: string;
  game_id: string;
  score: number;
  won: boolean;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface SettingsRow {
  id: string;
  sound_enabled: boolean;
  music_enabled: boolean;
  volume: number;
  player_name: string;
  reduced_motion: boolean;
  updated_at: string;
}
