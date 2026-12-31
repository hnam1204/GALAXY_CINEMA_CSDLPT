import { queryAll, queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';
import type { AuditActorMeta } from '../routes/adminRouteShared';
import { buildAuditLogStatement } from './auditLogRepository';

export async function listAdminPromotions(db: D1Database, f: { page: number; limit: number; isActive?: boolean; q?: string }) {
  const page = Math.max(1, f.page), limit = Math.min(50, Math.max(1, f.limit));
  const clauses: string[] = [], params: unknown[] = [];
  if (f.isActive !== undefined) { clauses.push('is_active = ?'); params.push(f.isActive ? 1 : 0); }
  if (f.q) { const like = `%${f.q.toLowerCase()}%`; clauses.push('(lower(name) LIKE ? OR lower(slug) LIKE ?)'); params.push(like, like); }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const [cnt, rows] = await Promise.all([
    queryFirst<{ total: number }>(db, `SELECT COUNT(*) AS total FROM promotions ${where}`, ...params),
    queryAll<{ id: string; slug: string; name: string; image_landscape: string; summary: string; content: string; valid_from: string | null; valid_to: string | null; is_active: number }>(
      db, `SELECT id, slug, name, image_landscape, summary, content, valid_from, valid_to, is_active FROM promotions ${where} ORDER BY is_active DESC, name ASC LIMIT ? OFFSET ?`,
      ...params, limit, (page - 1) * limit,
    ),
  ]);
  return {
    items: rows.map((r) => ({ id: r.id, slug: r.slug, title: r.name, imageUrl: r.image_landscape, summary: r.summary, content: r.content, validFrom: r.valid_from, validTo: r.valid_to, isActive: r.is_active === 1 })),
    page, limit, total: Number(cnt?.total ?? 0),
  };
}

export async function createAdminPromotion(
  db: D1Database,
  input: { slug: string; title: string; imageUrl: string; summary: string; content: string; validFrom?: string | null; validTo?: string | null; isActive: boolean },
  audit: AuditActorMeta,
) {
  const id = `promo-${crypto.randomUUID().slice(0, 8)}`;
  try {
    await db.batch([
      db.prepare('INSERT INTO promotions (id, slug, name, image_landscape, summary, content, valid_from, valid_to, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, input.slug, input.title, input.imageUrl, input.summary, input.content, input.validFrom ?? null, input.validTo ?? null, input.isActive ? 1 : 0),
      buildAuditLogStatement(db, { ...audit, action: 'CMS_PROMOTION_CREATED', targetType: 'promotion', targetId: id, after: { id, slug: input.slug, title: input.title, isActive: input.isActive } }),
    ]);
  } catch (e) {
    if (e instanceof Error && /UNIQUE/i.test(e.message)) throw new ApiError(409, 'PROMOTION_SLUG_EXISTS', 'Slug khuyến mãi đã tồn tại');
    throw e;
  }
  return { id, slug: input.slug };
}

export async function updateAdminPromotion(
  db: D1Database, id: string,
  input: Partial<{ title: string; imageUrl: string; summary: string; content: string; validFrom: string | null; validTo: string | null; isActive: boolean }>,
  audit: AuditActorMeta,
) {
  const prev = await queryFirst<{ id: string; name: string; image_landscape: string; summary: string; content: string; valid_from: string | null; valid_to: string | null; is_active: number }>(
    db, 'SELECT id, name, image_landscape, summary, content, valid_from, valid_to, is_active FROM promotions WHERE id = ? LIMIT 1', id,
  );
  if (!prev) throw new ApiError(404, 'PROMOTION_NOT_FOUND', 'Không tìm thấy khuyến mãi');
  const nextActive = input.isActive !== undefined ? (input.isActive ? 1 : 0) : prev.is_active;
  await db.batch([
    db.prepare('UPDATE promotions SET name = ?, image_landscape = ?, summary = ?, content = ?, valid_from = ?, valid_to = ?, is_active = ? WHERE id = ?')
      .bind(input.title ?? prev.name, input.imageUrl ?? prev.image_landscape, input.summary ?? prev.summary, input.content ?? prev.content, input.validFrom !== undefined ? input.validFrom : prev.valid_from, input.validTo !== undefined ? input.validTo : prev.valid_to, nextActive, id),
    buildAuditLogStatement(db, { ...audit, action: 'CMS_PROMOTION_UPDATED', targetType: 'promotion', targetId: id, before: { title: prev.name, isActive: prev.is_active === 1 }, after: { title: input.title ?? prev.name, isActive: nextActive === 1 } }),
  ]);
  return { id, updated: true };
}

export async function listAdminArticles(db: D1Database, f: { page: number; limit: number; category?: string; isActive?: boolean; q?: string }) {
  const page = Math.max(1, f.page), limit = Math.min(50, Math.max(1, f.limit));
  const clauses: string[] = [], params: unknown[] = [];
  if (f.category && f.category !== 'ALL') { clauses.push('category = ?'); params.push(f.category === 'reviews' ? 'review' : 'blog'); }
  if (f.isActive !== undefined) { clauses.push('is_active = ?'); params.push(f.isActive ? 1 : 0); }
  if (f.q) { const like = `%${f.q.toLowerCase()}%`; clauses.push('(lower(title) LIKE ? OR lower(slug) LIKE ?)'); params.push(like, like); }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const [cnt, rows] = await Promise.all([
    queryFirst<{ total: number }>(db, `SELECT COUNT(*) AS total FROM articles ${where}`, ...params),
    queryAll<{ id: string; slug: string; category: string; title: string; image: string; summary: string; content: string; is_active: number; created_at: string | null }>(
      db, `SELECT id, slug, category, title, image, summary, content, is_active, created_at FROM articles ${where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      ...params, limit, (page - 1) * limit,
    ),
  ]);
  return {
    items: rows.map((r) => ({ id: r.id, slug: r.slug, category: r.category === 'review' ? 'reviews' : 'blog', title: r.title, thumbnailUrl: r.image, summary: r.summary, content: r.content, isActive: r.is_active === 1, createdAt: r.created_at })),
    page, limit, total: Number(cnt?.total ?? 0),
  };
}

export async function createAdminArticle(
  db: D1Database,
  input: { slug: string; category: 'reviews' | 'blog'; title: string; thumbnailUrl: string; summary: string; content: string; isActive: boolean },
  audit: AuditActorMeta,
) {
  const id = `art-${crypto.randomUUID().slice(0, 8)}`;
  const dbCat = input.category === 'reviews' ? 'review' : 'blog';
  try {
    await db.batch([
      db.prepare("INSERT INTO articles (id, slug, category, title, image, summary, content, published_at, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), ?, datetime('now'))")
        .bind(id, input.slug, dbCat, input.title, input.thumbnailUrl, input.summary, input.content, input.isActive ? 1 : 0),
      buildAuditLogStatement(db, { ...audit, action: 'CMS_ARTICLE_CREATED', targetType: 'article', targetId: id, after: { id, slug: input.slug, category: input.category, title: input.title, isActive: input.isActive } }),
    ]);
  } catch (e) {
    if (e instanceof Error && /UNIQUE/i.test(e.message)) throw new ApiError(409, 'ARTICLE_SLUG_EXISTS', 'Slug bài viết đã tồn tại');
    throw e;
  }
  return { id, slug: input.slug };
}

export async function updateAdminArticle(
  db: D1Database, id: string,
  input: Partial<{ category: 'reviews' | 'blog'; title: string; thumbnailUrl: string; summary: string; content: string; isActive: boolean }>,
  audit: AuditActorMeta,
) {
  const prev = await queryFirst<{ id: string; category: string; title: string; image: string; summary: string; content: string; is_active: number }>(
    db, 'SELECT id, category, title, image, summary, content, is_active FROM articles WHERE id = ? LIMIT 1', id,
  );
  if (!prev) throw new ApiError(404, 'ARTICLE_NOT_FOUND', 'Không tìm thấy bài viết');
  const nextCat = input.category ? (input.category === 'reviews' ? 'review' : 'blog') : prev.category;
  const nextActive = input.isActive !== undefined ? (input.isActive ? 1 : 0) : prev.is_active;
  await db.batch([
    db.prepare('UPDATE articles SET category = ?, title = ?, image = ?, summary = ?, content = ?, is_active = ? WHERE id = ?')
      .bind(nextCat, input.title ?? prev.title, input.thumbnailUrl ?? prev.image, input.summary ?? prev.summary, input.content ?? prev.content, nextActive, id),
    buildAuditLogStatement(db, { ...audit, action: 'CMS_ARTICLE_UPDATED', targetType: 'article', targetId: id, before: { title: prev.title, isActive: prev.is_active === 1 }, after: { title: input.title ?? prev.title, isActive: nextActive === 1 } }),
  ]);
  return { id, updated: true };
}
