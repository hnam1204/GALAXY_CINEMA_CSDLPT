import { DatabaseSync } from 'node:sqlite';
import { onTestFinished } from 'vitest';
import { apiApp } from '../app';
import { sha256Hex } from '../lib/crypto';
import { sqliteD1 } from './sqliteD1';

export async function fixture() {
  const sql = new DatabaseSync(':memory:');
  onTestFinished(() => sql.close());
  const db = sqliteD1(sql);
  const env = {
    DB: db, JWT_SECRET: crypto.randomUUID(), SEPAY_WEBHOOK_SECRET: crypto.randomUUID(),
    SEPAY_BANK_CODE: 'TEST', SEPAY_ACCOUNT_NO: '123456', SEPAY_ACCOUNT_NAME: 'Test',
  };
  for (const [id, role] of Object.entries({ user: 'MEMBER', staff: 'STAFF', admin: 'ADMIN' })) {
    sql.prepare("INSERT INTO users(id, email, name, password_hash, role) VALUES (?, ?, ?, 'fixture', ?)")
      .run(id, id + '@example.test', id, role);
    sql.prepare("INSERT INTO sessions(id, user_id, token_hash, expires_at) VALUES (?, ?, ?, datetime('now','+1 day'))")
      .run(id, id, await sha256Hex(id));
  }
  sql.exec(`
    INSERT INTO stars_ledger(id, user_id, delta, type, idempotency_key) VALUES ('welcome','user',100,'EARN','welcome:user');
    INSERT INTO rooms(id, cinema_id, name, format, rows_count, cols_count) VALUES ('hall','glx-nguyen-du','Test','2D',10,14);
    UPDATE movies SET duration = 121 WHERE slug = 'david';
    INSERT INTO showtimes(id, movie_id, cinema_id, room_id, show_date, show_time, format, base_price, vip_price, sweetbox_price)
      SELECT 'show', id, 'glx-nguyen-du', 'hall', date('now','+3 days'), '10:05', '2D', 100000,120000,200000
      FROM movies WHERE slug = 'david';
  `);
  const request = (path: string, userId?: string, body?: unknown, headers?: Record<string, string>) => {
    const origin = 'http://localhost';
    return Promise.resolve(apiApp.request(origin + '/api' + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        Origin: origin, 'Content-Type': 'application/json',
        ...(userId ? { Cookie: 'glx_session=' + userId } : {}),
        ...(path === '/webhooks/sepay' ? { Authorization: 'Apikey ' + env.SEPAY_WEBHOOK_SECRET } : {}),
        ...headers,
      },
      body: JSON.stringify(body),
    }, env));
  };
  return { db, sql, request, env };
}
