/*
# Create game_scores and app_settings tables (single-tenant, no auth)

1. New Tables
- `game_scores` — one row per finished game round
  - `id` (uuid, primary key)
  - `game_id` (text, not null) — stable identifier of the game, e.g. "memory-match"
  - `score` (integer, not null) — points earned in the round
  - `won` (boolean, not null, default false) — whether the round was won
  - `details` (jsonb, nullable) — extra round info (level reached, moves, time)
  - `created_at` (timestamptz, default now())
- `app_settings` — a single shared row of user preferences
  - `id` (text, primary key) — always "default"
  - `sound_enabled` (boolean, default true)
  - `music_enabled` (boolean, default true)
  - `volume` (integer 0-100, default 70)
  - `player_name` (text, default "Player")
  - `reduced_motion` (boolean, default false)
  - `updated_at` (timestamptz, default now())

2. Security
- Enable RLS on both tables.
- Grant SELECT/INSERT/UPDATE/DELETE to anon + authenticated because this is an
  intentionally shared, no-sign-in app. Policies use USING(true)/WITH CHECK(true)
  deliberately since the app has no user accounts.
- Grants also given to service_role for completeness of server-side access.
*/

CREATE TABLE IF NOT EXISTS game_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id text NOT NULL,
  score integer NOT NULL DEFAULT 0,
  won boolean NOT NULL DEFAULT false,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS app_settings (
  id text PRIMARY KEY DEFAULT 'default',
  sound_enabled boolean NOT NULL DEFAULT true,
  music_enabled boolean NOT NULL DEFAULT true,
  volume integer NOT NULL DEFAULT 70,
  player_name text NOT NULL DEFAULT 'Player',
  reduced_motion boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO app_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_game_scores_game_created
  ON game_scores (game_id, created_at DESC);

ALTER TABLE game_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON game_scores TO anon, authenticated;
GRANT SELECT, UPDATE ON app_settings TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON game_scores TO service_role;
GRANT SELECT, UPDATE ON app_settings TO service_role;

DROP POLICY IF EXISTS "scores_select" ON game_scores;
CREATE POLICY "scores_select" ON game_scores FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "scores_insert" ON game_scores;
CREATE POLICY "scores_insert" ON game_scores FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "scores_update" ON game_scores;
CREATE POLICY "scores_update" ON game_scores FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "scores_delete" ON game_scores;
CREATE POLICY "scores_delete" ON game_scores FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "settings_select" ON app_settings;
CREATE POLICY "settings_select" ON app_settings FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "settings_update" ON app_settings;
CREATE POLICY "settings_update" ON app_settings FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
