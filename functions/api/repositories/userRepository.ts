import { queryFirst, type AuthUser, type MemberTier } from '../lib/db';

export interface UserRecord {
  id: string;
  email: string;
  phone: string;
  name: string;
  password_hash: string;
  role: string;
  tier: string;
}

interface UserPublicRow {
  id: string;
  email: string;
  phone: string;
  name: string;
  role: string;
}

export function computeMemberTier(stars: number): MemberTier {
  if (stars >= 200) return 'X-Star';
  if (stars >= 100) return 'VIP';
  return 'G-Star';
}

export async function getUserStarsBalance(db: D1Database, userId: string): Promise<number> {
  const row = await queryFirst<{ balance: number }>(
    db,
    'SELECT COALESCE(SUM(delta), 0) AS balance FROM stars_ledger WHERE user_id = ?',
    userId,
  );
  return Math.max(0, Number(row?.balance ?? 0));
}

async function toAuthUser(db: D1Database, row: UserPublicRow): Promise<AuthUser> {
  const stars = await getUserStarsBalance(db, row.id);
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    phone: row.phone,
    role: row.role,
    stars,
    tier: computeMemberTier(stars),
  };
}

export async function findUserByEmail(db: D1Database, email: string): Promise<UserRecord | null> {
  return queryFirst<UserRecord>(
    db,
    'SELECT id, email, phone, name, password_hash, role, tier FROM users WHERE lower(email) = lower(?) LIMIT 1',
    email,
  );
}

export async function findUserById(db: D1Database, userId: string): Promise<AuthUser | null> {
  const row = await queryFirst<UserPublicRow>(
    db,
    'SELECT id, email, phone, name, role FROM users WHERE id = ? LIMIT 1',
    userId,
  );
  return row ? toAuthUser(db, row) : null;
}

export async function createUser(
  db: D1Database,
  payload: { id: string; email: string; phone: string; name: string; passwordHash: string },
): Promise<void> {
  await db
    .prepare(
      'INSERT INTO users (id, email, phone, name, password_hash, role, tier) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
    .bind(payload.id, payload.email, payload.phone, payload.name, payload.passwordHash, 'MEMBER', 'G-Star')
    .run();
}

export async function updateUserProfile(
  db: D1Database,
  userId: string,
  payload: { name: string; phone: string },
): Promise<AuthUser | null> {
  await db
    .prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?')
    .bind(payload.name, payload.phone, userId)
    .run();
  return findUserById(db, userId);
}

export async function createSession(
  db: D1Database,
  payload: { id: string; userId: string; tokenHash: string },
): Promise<void> {
  await db
    .prepare(
      "INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, datetime('now', '+7 days'))",
    )
    .bind(payload.id, payload.userId, payload.tokenHash)
    .run();
}

export async function findSessionUserByTokenHash(
  db: D1Database,
  tokenHash: string,
): Promise<AuthUser | null> {
  const row = await queryFirst<UserPublicRow>(
    db,
    `SELECT u.id, u.email, u.phone, u.name, u.role
     FROM sessions s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > datetime('now')
     LIMIT 1`,
    tokenHash,
  );
  return row ? toAuthUser(db, row) : null;
}

export async function deleteSessionByTokenHash(db: D1Database, tokenHash: string): Promise<void> {
  await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
}
