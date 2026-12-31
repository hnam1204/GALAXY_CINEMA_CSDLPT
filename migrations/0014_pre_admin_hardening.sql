-- Forward-only. Historical payment identifiers stay NULL until reconciled.
ALTER TABLE bookings ADD COLUMN paid_at TEXT NULL;
ALTER TABLE bookings ADD COLUMN paid_transaction_id TEXT NULL;
ALTER TABLE bookings ADD COLUMN seat_snapshot TEXT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_paid_tx ON bookings(paid_transaction_id)
  WHERE paid_transaction_id IS NOT NULL;

ALTER TABLE payment_transactions ADD COLUMN attempt_count INTEGER NOT NULL DEFAULT 1;
ALTER TABLE payment_transactions ADD COLUMN updated_at TEXT NULL;

DROP INDEX IF EXISTS idx_auth_rate_limits_reset;
CREATE INDEX IF NOT EXISTS idx_bookings_status_created_at ON bookings(status, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_payment_tx_status_created ON payment_transactions(status, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_seat_holds_expires_at ON seat_holds(expires_at);
CREATE INDEX IF NOT EXISTS idx_stars_ledger_booking_type ON stars_ledger(booking_id, type);
CREATE INDEX IF NOT EXISTS idx_bookings_voucher_pending ON bookings(voucher_code, expires_at) WHERE status = 'PENDING';

-- Convert only the former annual cutoff to an exclusive end.
UPDATE stars_ledger SET expires_at = datetime(expires_at, '+1 second')
WHERE expires_at GLOB '????-12-31 16:59:59';

UPDATE banners SET title = 'CINEMAVERSE x Samsung'
WHERE id = '8216d9c0-5173-4366-8a5d-96b98b711e98' AND title = 'Galaxy Cinema x Samsung';
