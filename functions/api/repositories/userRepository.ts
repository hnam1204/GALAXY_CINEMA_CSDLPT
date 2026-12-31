import { queryFirst, type AuthUser, type UserGender } from '../lib/db';
import { getTierPolicy, getVnYearRangeUtc } from '../lib/loyaltyPolicy';
import { getUserAnnualSpend, getUserStarsBalance } from './userStarsRepository';

export { getAvailableStarsBalance, getUserAnnualSpend, getUserStarsBalance } from './userStarsRepository';

export interface UserRecord {
  id: string; email: string; phone: string; name: string; password_hash: string; role: string; tier: string; is_active: number;
}

interface UserPublicRow {
  id: string; email: string; phone: string; name: string;
  gender: UserGender | null; birth_date: string | null; role: string; is_active?: number;
}

async function toAuthUser(db: D1Database, row: UserPublicRow): Promise<AuthUser> {
  const [stars, annualSpend] = await Promise.all([
    getUserStarsBalance(db, row.id),
    getUserAnnualSpend(db, row.id),
  ]);
  const policy = getTierPolicy(annualSpend);
  return {
    id: row.id, email: row.email, name: row.name, phone: row.phone,
    gender: row.gender, birthDate: row.birth_date, role: row.role,
    stars, annualSpend, tier: policy.tier, earnRate: policy.earnRate,
    nextTierSpend: policy.nextTierSpend, starsExpiresAt: getVnYearRangeUtc().endUtc,
  };
}

export async function findUserByEmail(db: D1Database, email: string): Promise<UserRecord | null> {
  return queryFirst<UserRecord>(
    db,
    'SELECT id, email, phone, name, password_hash, role, tier, is_active FROM users WHERE lower(email) = lower(?) LIMIT 1',
    email,
  );
}

export async function findUserPasswordHashById(db: D1Database, userId: string): Promise<string | null> {
  const row = await queryFirst<{ password_hash: string }>(
    db, 'SELECT password_hash FROM users WHERE id = ? LIMIT 1', userId,
  );
  return row?.password_hash ?? null;
}

export async function updateUserPasswordHash(
  db: D1Database, userId: string, passwordHash: string, sessionHash: string, previousHash: string,
): Promise<boolean> {
  const [updated] = await db.batch([
    db.prepare(`UPDATE users SET password_hash = ? WHERE id = ? AND password_hash = ?
      AND EXISTS (SELECT 1 FROM sessions WHERE user_id = ? AND token_hash = ? AND expires_at > datetime('now'))`)
      .bind(passwordHash, userId, previousHash, userId, sessionHash),
    db.prepare(`DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?
      AND EXISTS (SELECT 1 FROM users WHERE id = ? AND password_hash = ?)`)
      .bind(userId, sessionHash, userId, passwordHash),
  ]);
  return updated.meta.changes === 1;
}

export async function findUserByPhone(db: D1Database, phone: string): Promise<{ id: string } | null> {
  return queryFirst<{ id: string }>(db, 'SELECT id FROM users WHERE phone = ? LIMIT 1', phone);
}

export async function findUserById(db: D1Database, userId: string): Promise<AuthUser | null> {
  const row = await queryFirst<UserPublicRow>(
    db, 'SELECT id, email, phone, name, gender, birth_date, role FROM users WHERE id = ? LIMIT 1', userId,
  );
  return row ? toAuthUser(db, row) : null;
}

export async function createUser(
  db: D1Database,
  p: { id: string; email: string; phone: string; name: string; gender: UserGender; birthDate: string; passwordHash: string },
): Promise<void> {
  await db
    .prepare('INSERT INTO users (id, email, phone, name, gender, birth_date, password_hash, role, tier) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(p.id, p.email, p.phone, p.name, p.gender, p.birthDate, p.passwordHash, 'MEMBER', 'Star')
    .run();
}

export async function updateUserProfile(
  db: D1Database,
  userId: string,
  p: { name: string; phone: string; gender?: UserGender | null; birthDate?: string | null },
): Promise<AuthUser | null> {
  await db
    .prepare('UPDATE users SET name = ?, phone = ?, gender = COALESCE(?, gender), birth_date = COALESCE(?, birth_date) WHERE id = ?')
    .bind(p.name, p.phone, p.gender ?? null, p.birthDate ?? null, userId)
    .run();
  return findUserById(db, userId);
}

export async function createSession(
  db: D1Database,
  payload: { id: string; userId: string; tokenHash: string },
): Promise<void> {
  await db.prepare("INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, datetime('now', '+7 days'))")
    .bind(payload.id, payload.userId, payload.tokenHash).run();
}

export async function findSessionUserByTokenHash(
  db: D1Database, tokenHash: string,
): Promise<{ user: AuthUser | null; disabled: boolean }> {
  const row = await queryFirst<UserPublicRow>(
    db,
    `SELECT u.id, u.email, u.phone, u.name, u.gender, u.birth_date, u.role, u.is_active
     FROM sessions s INNER JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > datetime('now') LIMIT 1`,
    tokenHash,
  );
  if (!row) return { user: null, disabled: false };
  if (row.is_active === 0) return { user: null, disabled: true };
  return { user: await toAuthUser(db, row), disabled: false };
}

export async function deleteSessionByTokenHash(db: D1Database, tokenHash: string): Promise<void> {
  await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
}
