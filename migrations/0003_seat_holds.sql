CREATE TABLE IF NOT EXISTS seat_holds (
  id TEXT PRIMARY KEY,
  showtime_id TEXT NOT NULL REFERENCES showtimes(id) ON DELETE CASCADE,
  seat_code TEXT NOT NULL,
  hold_token TEXT NOT NULL,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(showtime_id, seat_code)
);

CREATE INDEX IF NOT EXISTS idx_seat_holds_showtime_exp ON seat_holds(showtime_id, expires_at);
CREATE INDEX IF NOT EXISTS idx_seat_holds_token ON seat_holds(hold_token);
