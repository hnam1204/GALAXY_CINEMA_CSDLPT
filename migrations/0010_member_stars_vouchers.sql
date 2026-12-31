ALTER TABLE vouchers ADD COLUMN owner_user_id TEXT NULL;
CREATE INDEX IF NOT EXISTS idx_vouchers_owner ON vouchers(owner_user_id);
