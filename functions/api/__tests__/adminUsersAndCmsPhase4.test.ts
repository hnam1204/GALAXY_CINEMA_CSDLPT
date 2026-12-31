import { expect, it } from 'vitest';
import { apiApp } from '../app';
import { hashPassword } from '../lib/crypto';
import { updateAdminUserStatus } from '../repositories/adminUserActionRepository';
import { fixture } from './fixture';

it('validates Phase 4 user lifecycle, RBAC guards, stars adjust, CMS CRUD, URL guard and index plans', async () => {
  const { request, sql, env } = await fixture();
  const send = (method: string, path: string, userId: string | undefined, body?: unknown) =>
    Promise.resolve(apiApp.request('http://localhost/api' + path, {
      method,
      headers: { Origin: 'http://localhost', 'Content-Type': 'application/json', ...(userId ? { Cookie: 'glx_session=' + userId } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    }, env));

  // 1. RBAC: STAFF & MEMBER get 403 on all /admin/users & /admin/cms endpoints
  expect((await request('/admin/users', 'staff')).status).toBe(403);
  expect((await request('/admin/cms/banners', 'staff')).status).toBe(403);
  expect((await request('/admin/users', 'user')).status).toBe(403);
  expect((await request('/admin/cms/promotions', 'user')).status).toBe(403);

  // 2. Self-modification & Last-Admin protection
  expect((await send('PATCH', '/admin/users/admin/status', 'admin', { isActive: false, reason: 'Self lock test' })).status).toBe(400);
  expect((await send('PATCH', '/admin/users/admin/role', 'admin', { role: 'STAFF', reason: 'Self demote test' })).status).toBe(400);

  // Last active ADMIN guard (409 LAST_ADMIN_PROTECTED)
  await expect(
    updateAdminUserStatus(env.DB, 'admin', { isActive: false, reason: 'Lock last active admin' }, { actorUserId: 'admin2', actorRole: 'ADMIN', ip: null, requestId: 'r1' }),
  ).rejects.toMatchObject({ status: 409, code: 'LAST_ADMIN_PROTECTED' });

  // 3. Disable user -> sessions deleted, login returns 403 ACCOUNT_DISABLED, audit logged without password_hash
  const userHash = await hashPassword('Secret123!');
  sql.prepare("UPDATE users SET password_hash = ? WHERE id = 'user'").run(userHash);
  expect((await send('PATCH', '/admin/users/user/status', 'admin', { isActive: false, reason: 'Vi phạm quy định đặt vé' })).status).toBe(200);
  expect(sql.prepare("SELECT COUNT(*) AS n FROM sessions WHERE user_id = 'user'").get()?.n).toBe(0);
  expect((await request('/auth/me', 'user')).status).toBe(401);
  const loginDisabled = await request('/auth/login', undefined, { email: 'user@example.test', password: 'Secret123!' });
  expect(loginDisabled.status).toBe(403);
  expect(((await loginDisabled.json()) as { error: { code: string } }).error.code).toBe('ACCOUNT_DISABLED');

  // Re-enable user -> role change MEMBER -> STAFF wipes sessions
  expect((await send('PATCH', '/admin/users/user/status', 'admin', { isActive: true })).status).toBe(200);
  expect((await request('/auth/login', undefined, { email: 'user@example.test', password: 'Secret123!' })).status).toBe(200);
  expect((await send('PATCH', '/admin/users/user/role', 'admin', { role: 'STAFF', reason: 'Bổ nhiệm nhân viên soát vé' })).status).toBe(200);
  expect(sql.prepare("SELECT COUNT(*) AS n FROM sessions WHERE user_id = 'user'").get()?.n).toBe(0);

  // 4. Stars adjustment: +50, -20 ok; -999 -> 400 INSUFFICIENT_STARS & 0 DB change
  expect((await request('/admin/users/user/stars-adjust', 'admin', { delta: 50, reason: 'Bù điểm lỗi hệ thống' })).status).toBe(201);
  expect((await request('/admin/users/user/stars-adjust', 'admin', { delta: -20, reason: 'Thu hồi điểm trùng' })).status).toBe(201);
  const beforeFail = sql.prepare("SELECT COUNT(*) AS n FROM stars_ledger WHERE user_id = 'user'").get()?.n;
  expect((await request('/admin/users/user/stars-adjust', 'admin', { delta: -999, reason: 'Thử trừ vượt số dư' })).status).toBe(400);
  expect(sql.prepare("SELECT COUNT(*) AS n FROM stars_ledger WHERE user_id = 'user'").get()?.n).toBe(beforeFail);

  // 5. CMS CRUD + XSS URL guard + duplicate slug 409 + Public API visibility
  expect((await request('/admin/cms/banners', 'admin', { title: 'Bad', imageUrl: 'javascript:alert(1)', linkUrl: '/' })).status).toBe(400);
  const bRes = await request('/admin/cms/banners', 'admin', { title: 'Banner Phase 4', imageUrl: '/fallback-banner.svg', linkUrl: '/phim-dang-chieu', sortOrder: 1, isActive: true });
  expect(bRes.status).toBe(201);
  const { data: banner } = await bRes.json() as { data: { id: string } };
  expect((await send('PATCH', `/admin/cms/banners/${banner.id}`, 'admin', { sortOrder: 0 })).status).toBe(200);
  const pubBanners = await (await request('/banners')).json() as { data: { name: string }[] };
  expect(pubBanners.data.some((b) => b.name === 'Banner Phase 4')).toBe(true);
  expect((await send('DELETE', `/admin/cms/banners/${banner.id}`, 'admin')).status).toBe(200);

  const pPayload = { slug: 'phase4-promo', title: 'KM Phase 4', imageUrl: '/fallback-banner.svg', summary: 'Sum', content: 'Body', isActive: true };
  expect((await request('/admin/cms/promotions', 'admin', pPayload)).status).toBe(201);
  expect((await request('/admin/cms/promotions', 'admin', pPayload)).status).toBe(409);
  const pubPromos = await (await request('/promotions')).json() as { data: { slug: string }[] };
  expect(pubPromos.data.some((p) => p.slug === 'phase4-promo')).toBe(true);

  const aPayload = { slug: 'phase4-article', category: 'reviews', title: 'Review Phase 4', thumbnailUrl: '/fallback-banner.svg', summary: 'S', content: 'C', isActive: true };
  expect((await request('/admin/cms/articles', 'admin', aPayload)).status).toBe(201);
  expect((await request('/admin/cms/articles', 'admin', aPayload)).status).toBe(409);
  const pubArts = await (await request('/articles?category=reviews')).json() as { data: { slug: string }[] };
  expect(pubArts.data.some((a) => a.slug === 'phase4-article')).toBe(true);

  // 6. Audit log no password_hash + EXPLAIN QUERY PLAN USING INDEX
  const auditDump = JSON.stringify(sql.prepare('SELECT action, before_json, after_json FROM audit_logs').all());
  expect(auditDump).not.toContain('password_hash');
  expect(auditDump).toContain('USER_DISABLED');
  expect(auditDump).toContain('USER_STARS_ADJUSTED');
  expect(auditDump).toContain('CMS_BANNER_DELETED');

  const planUsers = sql.prepare("EXPLAIN QUERY PLAN SELECT id FROM users WHERE role = 'MEMBER' AND is_active = 1 ORDER BY created_at DESC").all() as { detail: string }[];
  expect(planUsers.map((r) => r.detail).join(' ')).toContain('idx_users_role_active_created');
  const planBanners = sql.prepare('EXPLAIN QUERY PLAN SELECT id FROM banners WHERE is_active = 1 ORDER BY sort_order ASC').all() as { detail: string }[];
  expect(planBanners.map((r) => r.detail).join(' ')).toContain('idx_banners_active_order');
  const planArticles = sql.prepare("EXPLAIN QUERY PLAN SELECT id FROM articles WHERE category = 'review' ORDER BY created_at DESC").all() as { detail: string }[];
  expect(planArticles.map((r) => r.detail).join(' ')).toContain('idx_articles_cat_created');
});
