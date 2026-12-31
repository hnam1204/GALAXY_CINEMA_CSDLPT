import { execute, migrate } from './localD1.mjs';

migrate();
await import('./cleanupD1.mjs');

// Keep the checkout fixtures bookable even after the demo timetable expires.
execute(`
  INSERT INTO rooms(id, cinema_id, name, format, rows_count, cols_count) VALUES
    ('e2e-checkin', 'glx-nguyen-du', 'E2E Check-in', '2D', 10, 14),
    ('e2e-hcm', 'glx-nguyen-du', 'E2E HCM', '2D', 10, 14),
    ('e2e-hanoi', 'glx-aeon-ha-dong', 'E2E Hanoi', '2D', 10, 14);
  WITH dates(day) AS (VALUES(date('now','+7 hours')), (date('now','+7 hours','+1 day')),
    (date('now','+7 hours','+2 days'))), slots(time) AS (VALUES('11:04'),('14:04'),('17:04'),('23:59'))
  INSERT INTO showtimes(id, movie_id, cinema_id, room_id, show_date, show_time, format, base_price,
    vip_price, sweetbox_price, status)
  SELECT r.id || '-' || d.day || '-' || replace(s.time, ':', ''), m.id, r.cinema_id, r.id, d.day,
    s.time, '2D Phụ Đề', 95000, 115000, 190000, 'OPEN'
  FROM rooms r CROSS JOIN movies m CROSS JOIN dates d CROSS JOIN slots s
  WHERE r.id IN ('e2e-hcm','e2e-hanoi') AND m.slug = 'david';
`);
