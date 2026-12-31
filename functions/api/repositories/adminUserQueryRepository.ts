import { queryAll, queryFirst } from '../lib/db';
import { getTierPolicy, getVnYearRangeUtc } from '../lib/loyaltyPolicy';
import { ApiError } from '../lib/response';
import { getUserRedeemedVouchers, getUserStarsHistory, getUserTickets } from './memberRepository';
import { getAvailableStarsBalance, getUserAnnualSpend, getUserStarsBalance } from './userStarsRepository';

export interface AdminUserListFilters {
  page: number; limit: number; role?: 'ALL' | 'MEMBER' | 'STAFF' | 'ADMIN';
  status?: 'ALL' | 'ACTIVE' | 'DISABLED'; q?: string;
}

export interface AdminUserRow {
  id: string; email: string; phone: string; name: string; role: string;
  is_active: number; disabled_at: string | null; disabled_reason: string | null; created_at: string;
  stars_balance: number; annual_spend: number; bookings_count: number;
}

export async function listAdminUsers(db: D1Database, f: AdminUserListFilters) {
  const page = Math.max(1, f.page);
  const limit = Math.min(50, Math.max(1, f.limit));
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (f.role && f.role !== 'ALL') { clauses.push('u.role = ?'); params.push(f.role); }
  if (f.status === 'ACTIVE') clauses.push('u.is_active = 1');
  if (f.status === 'DISABLED') clauses.push('u.is_active = 0');
  if (f.q) {
    const raw = f.q.trim();
    const digits = raw.replace(/\s+/g, '');
    if (/^0\d{8,10}$/.test(digits)) {
      clauses.push("u.phone IS NOT NULL AND trim(u.phone) != '' AND u.phone = ?");
      params.push(digits);
    } else {
      const like = `%${raw.toLowerCase()}%`;
      clauses.push('(lower(u.email) LIKE ? OR lower(u.name) LIKE ? OR u.phone LIKE ?)');
      params.push(like, like, `%${digits}%`);
    }
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const { startUtc, endUtc } = getVnYearRangeUtc();
  const [countRow, countsRow, rows] = await Promise.all([
    queryFirst<{ total: number }>(db, `SELECT COUNT(*) AS total FROM users u ${where}`, ...params),
    queryFirst<{ all_c: number; m_c: number; s_c: number; a_c: number; d_c: number }>(
      db,
      `SELECT COUNT(*) AS all_c,
         SUM(CASE WHEN role = 'MEMBER' THEN 1 ELSE 0 END) AS m_c,
         SUM(CASE WHEN role = 'STAFF' THEN 1 ELSE 0 END) AS s_c,
         SUM(CASE WHEN role = 'ADMIN' THEN 1 ELSE 0 END) AS a_c,
         SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) AS d_c
       FROM users`,
    ),
    queryAll<AdminUserRow>(
      db,
      `SELECT u.id, u.email, u.phone, u.name, u.role, u.is_active, u.disabled_at, u.disabled_reason, u.created_at,
         COALESCE((SELECT SUM(delta) FROM stars_ledger sl WHERE sl.user_id = u.id AND (sl.expires_at IS NULL OR sl.expires_at > datetime('now'))), 0) AS stars_balance,
         COALESCE((SELECT SUM(b.total_amount) FROM bookings b WHERE b.user_id = u.id AND b.status = 'PAID' AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ?), 0) AS annual_spend,
         (SELECT COUNT(*) FROM bookings b WHERE b.user_id = u.id) AS bookings_count
       FROM users u ${where} ORDER BY u.created_at DESC, u.id DESC LIMIT ? OFFSET ?`,
      startUtc, endUtc, ...params, limit, (page - 1) * limit,
    ),
  ]);
  return {
    items: rows.map((r) => {
      const spend = Math.max(0, Number(r.annual_spend ?? 0));
      return {
        id: r.id, email: r.email, phone: r.phone, name: r.name, role: r.role,
        isActive: r.is_active === 1, disabledAt: r.disabled_at, disabledReason: r.disabled_reason,
        createdAt: r.created_at, starsBalance: Math.max(0, Number(r.stars_balance ?? 0)),
        annualSpend: spend, tier: getTierPolicy(spend).tier, bookingsCount: Number(r.bookings_count ?? 0),
      };
    }),
    page, limit, total: Number(countRow?.total ?? 0),
    roleCounts: {
      ALL: Number(countsRow?.all_c ?? 0), MEMBER: Number(countsRow?.m_c ?? 0),
      STAFF: Number(countsRow?.s_c ?? 0), ADMIN: Number(countsRow?.a_c ?? 0),
      DISABLED: Number(countsRow?.d_c ?? 0),
    },
  };
}

export async function getAdminUserDetail(db: D1Database, userId: string) {
  const row = await queryFirst<{
    id: string; email: string; phone: string; name: string; gender: string | null; birth_date: string | null;
    role: string; is_active: number; disabled_at: string | null; disabled_reason: string | null; created_at: string;
  }>(
    db,
    'SELECT id, email, phone, name, gender, birth_date, role, is_active, disabled_at, disabled_reason, created_at FROM users WHERE id = ? LIMIT 1',
    userId,
  );
  if (!row) throw new ApiError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản người dùng');
  const [starsBalance, availableStars, annualSpend, recentBookings, starsHistory, redeemedVouchers] = await Promise.all([
    getUserStarsBalance(db, userId), getAvailableStarsBalance(db, userId), getUserAnnualSpend(db, userId),
    getUserTickets(db, userId, 1, 20), getUserStarsHistory(db, userId), getUserRedeemedVouchers(db, userId),
  ]);
  const policy = getTierPolicy(annualSpend);
  return {
    id: row.id, email: row.email, phone: row.phone, name: row.name, gender: row.gender, birthDate: row.birth_date,
    role: row.role, isActive: row.is_active === 1, disabledAt: row.disabled_at, disabledReason: row.disabled_reason,
    createdAt: row.created_at, starsBalance, availableStars, annualSpend, tier: policy.tier,
    recentBookings: recentBookings.map((b) => ({ ...b, qrToken: null })),
    starsHistory: starsHistory.slice(0, 50),
    redeemedVouchers,
  };
}
