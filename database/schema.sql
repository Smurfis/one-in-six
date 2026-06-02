CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  balance BIGINT DEFAULT 1000 NOT NULL,
  session_token TEXT UNIQUE,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS rounds (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) NOT NULL,
  bet_amount BIGINT NOT NULL,
  streak INT DEFAULT 0 NOT NULL,
  game_mode TEXT DEFAULT 'classic' NOT NULL CHECK (game_mode IN ('classic', 'double_odds', 'double_sixes')),
  dice_count INT DEFAULT 1 NOT NULL CHECK (dice_count IN (1, 2)),
  status TEXT NOT NULL CHECK (status IN ('active', 'lost', 'cashed_out')),
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  completed_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS game_logs (
  id SERIAL PRIMARY KEY,
  round_id INT REFERENCES rounds(id),
  roll_result INT CHECK (roll_result BETWEEN 1 AND 6),
  roll_results JSONB,
  payout BIGINT DEFAULT 0 NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('bet', 'roll', 'cashout', 'loss')),
  timestamp TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS rtp_stats (
  id SERIAL PRIMARY KEY,
  total_bet BIGINT DEFAULT 0 NOT NULL,
  total_payout BIGINT DEFAULT 0 NOT NULL
);

INSERT INTO rtp_stats (id, total_bet, total_payout)
VALUES (1, 0, 0)
ON CONFLICT (id) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_rounds_user_status ON rounds(user_id, status);
CREATE INDEX IF NOT EXISTS idx_game_logs_round ON game_logs(round_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_round_per_user
  ON rounds(user_id)
  WHERE status = 'active';
