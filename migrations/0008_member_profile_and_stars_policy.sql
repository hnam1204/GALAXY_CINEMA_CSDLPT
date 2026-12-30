-- Migration 0008: Member profile fields (gender, birth_date), unique phone index, and stars_ledger expires_at
-- Note: Numbered 0008 because 0007_reseed_unique_showtimes.sql is already applied.

ALTER TABLE users ADD COLUMN gender TEXT NULL CHECK (gender IN ('MALE', 'FEMALE'));
ALTER TABLE users ADD COLUMN birth_date TEXT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone_unique
  ON users(phone)
  WHERE phone IS NOT NULL AND trim(phone) != '';

ALTER TABLE stars_ledger ADD COLUMN expires_at TEXT NULL;

UPDATE stars_ledger
SET expires_at = strftime('%Y', datetime('now', '+7 hours')) || '-12-31 16:59:59'
WHERE expires_at IS NULL;
