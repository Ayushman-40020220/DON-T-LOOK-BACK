-- PostgreSQL schema for persistent player profiles, co-op sessions, and Observer AI memory

CREATE TABLE IF NOT EXISTS players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  callsign VARCHAR(32) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS game_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID REFERENCES players(id) ON DELETE SET NULL,
  room_code VARCHAR(10),
  ending_id VARCHAR(24),
  evidence_count INT NOT NULL DEFAULT 0,
  elapsed_seconds INT NOT NULL DEFAULT 0,
  adaptation_level REAL NOT NULL DEFAULT 0,
  survived BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS observer_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_key VARCHAR(64) UNIQUE NOT NULL,
  memory_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
