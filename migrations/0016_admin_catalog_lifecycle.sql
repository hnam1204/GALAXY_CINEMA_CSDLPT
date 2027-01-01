-- Migration 0016: Admin catalog lifecycle (ALTER-only, zero DROP TABLE / zero CASCADE)

ALTER TABLE movies ADD COLUMN is_featured INTEGER NOT NULL DEFAULT 0;
ALTER TABLE movies ADD COLUMN is_ended INTEGER NOT NULL DEFAULT 0;
ALTER TABLE cinemas ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;

CREATE INDEX IF NOT EXISTS idx_movies_status_featured ON movies(status, is_ended, is_featured DESC, start_date DESC);
CREATE INDEX IF NOT EXISTS idx_showtimes_room_status_date ON showtimes(room_id, status, show_date, show_time);
