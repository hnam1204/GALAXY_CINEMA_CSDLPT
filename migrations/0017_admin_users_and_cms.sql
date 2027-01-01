PRAGMA defer_foreign_keys = ON;

ALTER TABLE users ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;
ALTER TABLE users ADD COLUMN disabled_at TEXT NULL;
ALTER TABLE users ADD COLUMN disabled_reason TEXT NULL;

CREATE TABLE stars_ledger_new (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  booking_id TEXT,
  delta INTEGER NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('EARN', 'REDEEM', 'REFUND', 'ADMIN_ADJUST')),
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT NULL,
  description TEXT NULL
);

INSERT INTO stars_ledger_new (id, user_id, booking_id, delta, type, idempotency_key, created_at, expires_at, description)
SELECT id, user_id, booking_id, delta, type, idempotency_key, created_at, expires_at, NULL
FROM stars_ledger;

DROP TABLE stars_ledger;
ALTER TABLE stars_ledger_new RENAME TO stars_ledger;

CREATE INDEX IF NOT EXISTS idx_stars_ledger_user_created ON stars_ledger(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stars_ledger_user_exp ON stars_ledger(user_id, expires_at);
CREATE INDEX IF NOT EXISTS idx_stars_ledger_booking_type ON stars_ledger(booking_id, type);
CREATE INDEX IF NOT EXISTS idx_stars_ledger_booking_created ON stars_ledger(booking_id, created_at DESC);

ALTER TABLE articles ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;
ALTER TABLE articles ADD COLUMN created_at TEXT NULL;
UPDATE articles SET created_at = COALESCE(published_at, datetime('now')) WHERE created_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_users_role_active_created ON users(role, is_active, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_banners_active_order ON banners(is_active, sort_order ASC, id ASC);
CREATE INDEX IF NOT EXISTS idx_articles_cat_created ON articles(category, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_payment_tx_booking_created ON payment_transactions(booking_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_showtime_status_exp ON bookings(showtime_id, status, expires_at);
CREATE INDEX IF NOT EXISTS idx_showtimes_status_room_date ON showtimes(status, room_id, show_date, show_time, id);
