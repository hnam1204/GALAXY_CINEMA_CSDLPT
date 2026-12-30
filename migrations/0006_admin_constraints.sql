ALTER TABLE bookings ADD COLUMN checkin_note TEXT;

DELETE FROM showtimes
WHERE id IN (
  SELECT duplicate.id
  FROM showtimes duplicate
  WHERE EXISTS (
    SELECT 1 FROM showtimes keeper
    WHERE keeper.room_id = duplicate.room_id
      AND keeper.show_date = duplicate.show_date
      AND keeper.show_time = duplicate.show_time
      AND keeper.id < duplicate.id
  )
  AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.showtime_id = duplicate.id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_showtimes_room_slot
  ON showtimes(room_id, show_date, show_time);
