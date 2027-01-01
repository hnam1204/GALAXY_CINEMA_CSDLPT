#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const DB_NAME = 'galaxy-cinema-db';
const WRANGLER_BIN = resolve(process.cwd(), 'node_modules/wrangler/bin/wrangler.js');

export const REQUIRED_INDEXES = [
  { table: 'stars_ledger', name: 'idx_stars_ledger_user_exp', sql: 'CREATE INDEX IF NOT EXISTS idx_stars_ledger_user_exp ON stars_ledger(user_id, expires_at)' },
  { table: 'stars_ledger', name: 'idx_stars_ledger_booking_type', sql: 'CREATE INDEX IF NOT EXISTS idx_stars_ledger_booking_type ON stars_ledger(booking_id, type)' },
  { table: 'stars_ledger', name: 'idx_stars_ledger_booking_created', sql: 'CREATE INDEX IF NOT EXISTS idx_stars_ledger_booking_created ON stars_ledger(booking_id, created_at DESC)' },
  { table: 'payment_transactions', name: 'idx_payment_tx_booking_created', sql: 'CREATE INDEX IF NOT EXISTS idx_payment_tx_booking_created ON payment_transactions(booking_id, created_at DESC)' },
  { table: 'bookings', name: 'idx_bookings_showtime_status_exp', sql: 'CREATE INDEX IF NOT EXISTS idx_bookings_showtime_status_exp ON bookings(showtime_id, status, expires_at)' },
  { table: 'showtimes', name: 'idx_showtimes_status_room_date', sql: 'CREATE INDEX IF NOT EXISTS idx_showtimes_status_room_date ON showtimes(status, room_id, show_date, show_time)' },
  { table: 'showtimes', name: 'idx_showtimes_room_status_date', sql: 'CREATE INDEX IF NOT EXISTS idx_showtimes_room_status_date ON showtimes(room_id, status, show_date, show_time)' },
  { table: 'movies', name: 'idx_movies_status_featured', sql: 'CREATE INDEX IF NOT EXISTS idx_movies_status_featured ON movies(status, is_ended, is_featured DESC, start_date DESC)' },
];

export function buildCompatStatements(snapshot) {
  const stmts = [];
  if (!snapshot.movieCols.has('is_featured')) {
    stmts.push('ALTER TABLE movies ADD COLUMN is_featured INTEGER NOT NULL DEFAULT 0');
  }
  if (!snapshot.movieCols.has('is_ended')) {
    stmts.push('ALTER TABLE movies ADD COLUMN is_ended INTEGER NOT NULL DEFAULT 0');
  }
  if (!snapshot.cinemaCols.has('is_active')) {
    stmts.push('ALTER TABLE cinemas ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1');
  }
  if (snapshot.roomCols && !snapshot.roomCols.has('seat_config_json')) {
    stmts.push('ALTER TABLE rooms ADD COLUMN seat_config_json TEXT NULL');
  }
  if (snapshot.roomCols && !snapshot.roomCols.has('disabled_seats_json')) {
    stmts.push("ALTER TABLE rooms ADD COLUMN disabled_seats_json TEXT NOT NULL DEFAULT '[]'");
  }
  if (snapshot.voucherCols && !snapshot.voucherCols.has('max_discount')) {
    stmts.push('ALTER TABLE vouchers ADD COLUMN max_discount INTEGER NULL');
  }
  if (snapshot.comboCols && !snapshot.comboCols.has('category')) {
    stmts.push("ALTER TABLE combos ADD COLUMN category TEXT NOT NULL DEFAULT 'COMBO'");
  }
  if (snapshot.comboCols && !snapshot.comboCols.has('sort_order')) {
    stmts.push('ALTER TABLE combos ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0');
  }
  if (snapshot.legacyEndedCount > 0) {
    stmts.push("UPDATE movies SET is_ended = 1, status = 'showing' WHERE status = 'ended'");
  }
  for (const idx of REQUIRED_INDEXES) {
    if (!snapshot.indexes.has(idx.name)) stmts.push(idx.sql);
  }
  return stmts;
}

export function applySchemaCompatSqlite(db) {
  const colSet = (t) => new Set(db.prepare(`PRAGMA table_info(${t})`).all().map((r) => String(r.name)));
  const idxSet = (t) => db.prepare(`PRAGMA index_list(${t})`).all().map((r) => String(r.name));
  const indexes = new Set([
    ...idxSet('stars_ledger'), ...idxSet('payment_transactions'),
    ...idxSet('bookings'), ...idxSet('showtimes'), ...idxSet('movies'),
  ]);
  const legacyRow = db.prepare("SELECT COUNT(*) AS n FROM movies WHERE status = 'ended'").get();
  const stmts = buildCompatStatements({
    movieCols: colSet('movies'),
    cinemaCols: colSet('cinemas'),
    roomCols: colSet('rooms'),
    voucherCols: colSet('vouchers'),
    comboCols: colSet('combos'),
    indexes,
    legacyEndedCount: Number(legacyRow?.n ?? 0),
  });
  for (const sql of stmts) db.exec(sql);
  return stmts;
}

function runWrangler(sql, isRemote) {
  const args = [WRANGLER_BIN, 'd1', 'execute', DB_NAME, isRemote ? '--remote' : '--local', '--json', '--command', sql];
  const out = execFileSync(process.execPath, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const parsed = JSON.parse(out);
  return parsed[0]?.results ?? [];
}

function main() {
  const isRemote = process.argv.includes('--remote');
  const shouldApply = process.argv.includes('--apply');
  const colSet = (t) => new Set(runWrangler(`PRAGMA table_info(${t})`, isRemote).map((r) => String(r.name)));
  const idxSet = (t) => runWrangler(`PRAGMA index_list(${t})`, isRemote).map((r) => String(r.name));
  const indexes = new Set([
    ...idxSet('stars_ledger'), ...idxSet('payment_transactions'),
    ...idxSet('bookings'), ...idxSet('showtimes'), ...idxSet('movies'),
  ]);
  const legacy = runWrangler("SELECT COUNT(*) AS n FROM movies WHERE status = 'ended'", isRemote);
  const stmts = buildCompatStatements({
    movieCols: colSet('movies'),
    cinemaCols: colSet('cinemas'),
    roomCols: colSet('rooms'),
    voucherCols: colSet('vouchers'),
    comboCols: colSet('combos'),
    indexes,
    legacyEndedCount: Number(legacy[0]?.n ?? 0),
  });
  console.log(JSON.stringify({ target: isRemote ? 'remote' : 'local', missingCount: stmts.length, applied: false, statements: stmts }));
  if (stmts.length > 0 && shouldApply) {
    for (const sql of stmts) runWrangler(sql, isRemote);
    console.log(JSON.stringify({ target: isRemote ? 'remote' : 'local', appliedCount: stmts.length, status: 'OK' }));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
