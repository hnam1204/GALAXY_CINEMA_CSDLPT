-- Migration 0015: Append-only admin audit_logs and sanitized webhook_logs

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT NOT NULL,
  actor_role TEXT NOT NULL CHECK (actor_role IN ('ADMIN', 'STAFF')),
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  before_json TEXT NULL,
  after_json TEXT NULL,
  ip_prefix TEXT NULL,
  request_id TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created
  ON audit_logs(created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_target
  ON audit_logs(target_type, target_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor
  ON audit_logs(actor_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS webhook_logs (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL DEFAULT 'SEPAY',
  event_id TEXT NULL,
  transaction_id TEXT NULL,
  booking_code TEXT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN (
    'MATCHED',
    'OVERPAID_MATCHED',
    'UNDERPAID_NEEDS_REFUND',
    'LATE_PAYMENT_NEEDS_REFUND',
    'UNMATCHED',
    'DUPLICATE',
    'REJECTED',
    'ERROR'
  )),
  attempt INTEGER NOT NULL DEFAULT 1,
  http_status INTEGER NOT NULL,
  error_code TEXT NULL,
  request_id TEXT NULL,
  received_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_webhook_logs_received
  ON webhook_logs(received_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_webhook_logs_outcome
  ON webhook_logs(outcome, received_at DESC);

CREATE INDEX IF NOT EXISTS idx_webhook_logs_tx
  ON webhook_logs(transaction_id);
