-- Migration 0009: query indexes for catalog, bookings, loyalty, and TTL cleanup.
CREATE INDEX IF NOT EXISTS idx_stars_ledger_user_exp
  ON stars_ledger(user_id, expires_at);

CREATE INDEX IF NOT EXISTS idx_bookings_status_exp
  ON bookings(status, expires_at);

CREATE INDEX IF NOT EXISTS idx_bookings_user_status_exp
  ON bookings(user_id, status, expires_at);

CREATE INDEX IF NOT EXISTS idx_bookings_created_at
  ON bookings(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_booking_seats_booking_id
  ON booking_seats(booking_id);

CREATE INDEX IF NOT EXISTS idx_booking_combos_booking_id
  ON booking_combos(booking_id);

CREATE INDEX IF NOT EXISTS idx_showtimes_status_date_time
  ON showtimes(status, show_date, show_time);

CREATE INDEX IF NOT EXISTS idx_sessions_expires_at
  ON sessions(expires_at);

CREATE INDEX IF NOT EXISTS idx_auth_rate_limits_reset_at
  ON auth_rate_limits(reset_at);
