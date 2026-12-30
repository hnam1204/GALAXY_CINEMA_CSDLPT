export async function cleanupExpiredSeats(db: D1Database): Promise<void> {
  await db.batch([
    db.prepare("DELETE FROM seat_holds WHERE expires_at <= datetime('now')"),
    db.prepare(
      `DELETE FROM booking_seats WHERE booking_id IN (
         SELECT id FROM bookings WHERE status = 'PENDING' AND expires_at <= datetime('now')
       )`,
    ),
    db.prepare(
      "UPDATE bookings SET status = 'EXPIRED' WHERE status = 'PENDING' AND expires_at <= datetime('now')",
    ),
  ]);
}
