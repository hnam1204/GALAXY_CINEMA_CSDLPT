PRAGMA foreign_keys = OFF;

CREATE TABLE payment_transactions_new (
  id TEXT PRIMARY KEY,
  booking_id TEXT REFERENCES bookings(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'SEPAY',
  sepay_tx_id TEXT UNIQUE,
  amount INTEGER NOT NULL,
  transfer_content TEXT NOT NULL DEFAULT '',
  raw_payload TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL,
  expected_amount INTEGER,
  discrepancy_amount INTEGER NOT NULL DEFAULT 0,
  resolved_at TEXT,
  resolved_by TEXT,
  resolution_note TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO payment_transactions_new (
  id, booking_id, provider, sepay_tx_id, amount, transfer_content, raw_payload, status, created_at
)
SELECT id, booking_id, provider, sepay_tx_id, amount, transfer_content, raw_payload, status, created_at
FROM payment_transactions;

DROP TABLE payment_transactions;
ALTER TABLE payment_transactions_new RENAME TO payment_transactions;

CREATE TABLE IF NOT EXISTS auth_rate_limits (
  rate_key TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  reset_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_status ON payment_transactions(status, created_at);
CREATE INDEX IF NOT EXISTS idx_auth_rate_limits_reset ON auth_rate_limits(reset_at);

PRAGMA foreign_keys = ON;
