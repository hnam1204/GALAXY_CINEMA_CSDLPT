import { queryAll, queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';
import type { AuditActorMeta } from '../routes/adminRouteShared';
import { buildAuditLogStatement } from './auditLogRepository';

export interface AdminBannerItem {
  id: string; title: string; imageUrl: string; linkUrl: string; sortOrder: number; isActive: boolean;
}

export async function listAdminBanners(db: D1Database): Promise<AdminBannerItem[]> {
  const rows = await queryAll<{ id: string; title: string; image_url: string; link_url: string; sort_order: number; is_active: number }>(
    db, 'SELECT id, title, image_url, link_url, sort_order, is_active FROM banners ORDER BY sort_order ASC, id ASC',
  );
  return rows.map((r) => ({
    id: r.id, title: r.title, imageUrl: r.image_url, linkUrl: r.link_url, sortOrder: r.sort_order, isActive: r.is_active === 1,
  }));
}

export async function createAdminBanner(
  db: D1Database,
  input: { title: string; imageUrl: string; linkUrl: string; sortOrder: number; isActive: boolean },
  audit: AuditActorMeta,
): Promise<AdminBannerItem> {
  const id = `banner-${crypto.randomUUID().slice(0, 8)}`;
  await db.batch([
    db.prepare('INSERT INTO banners (id, title, image_url, link_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(id, input.title, input.imageUrl, input.linkUrl, input.sortOrder, input.isActive ? 1 : 0),
    buildAuditLogStatement(db, {
      ...audit, action: 'CMS_BANNER_CREATED', targetType: 'banner', targetId: id,
      after: { id, title: input.title, sortOrder: input.sortOrder, isActive: input.isActive },
    }),
  ]);
  return { id, ...input };
}

export async function updateAdminBanner(
  db: D1Database, id: string,
  input: Partial<{ title: string; imageUrl: string; linkUrl: string; sortOrder: number; isActive: boolean }>,
  audit: AuditActorMeta,
): Promise<AdminBannerItem> {
  const prev = await queryFirst<{ id: string; title: string; image_url: string; link_url: string; sort_order: number; is_active: number }>(
    db, 'SELECT id, title, image_url, link_url, sort_order, is_active FROM banners WHERE id = ? LIMIT 1', id,
  );
  if (!prev) throw new ApiError(404, 'BANNER_NOT_FOUND', 'Không tìm thấy banner');
  const next = {
    title: input.title ?? prev.title,
    imageUrl: input.imageUrl ?? prev.image_url,
    linkUrl: input.linkUrl !== undefined ? input.linkUrl : prev.link_url,
    sortOrder: input.sortOrder !== undefined ? input.sortOrder : prev.sort_order,
    isActive: input.isActive !== undefined ? input.isActive : prev.is_active === 1,
  };
  await db.batch([
    db.prepare('UPDATE banners SET title = ?, image_url = ?, link_url = ?, sort_order = ?, is_active = ? WHERE id = ?')
      .bind(next.title, next.imageUrl, next.linkUrl, next.sortOrder, next.isActive ? 1 : 0, id),
    buildAuditLogStatement(db, {
      ...audit, action: 'CMS_BANNER_UPDATED', targetType: 'banner', targetId: id,
      before: { title: prev.title, sortOrder: prev.sort_order, isActive: prev.is_active === 1 },
      after: { title: next.title, sortOrder: next.sortOrder, isActive: next.isActive },
    }),
  ]);
  return { id, ...next };
}

export async function deleteAdminBanner(db: D1Database, id: string, audit: AuditActorMeta): Promise<{ id: string; deleted: true }> {
  const prev = await queryFirst<{ id: string; title: string; image_url: string; link_url: string; sort_order: number; is_active: number }>(
    db, 'SELECT id, title, image_url, link_url, sort_order, is_active FROM banners WHERE id = ? LIMIT 1', id,
  );
  if (!prev) throw new ApiError(404, 'BANNER_NOT_FOUND', 'Không tìm thấy banner');
  await db.batch([
    db.prepare('DELETE FROM banners WHERE id = ?').bind(id),
    buildAuditLogStatement(db, {
      ...audit, action: 'CMS_BANNER_DELETED', targetType: 'banner', targetId: id,
      before: { id: prev.id, title: prev.title, imageUrl: prev.image_url, sortOrder: prev.sort_order },
    }),
  ]);
  return { id, deleted: true };
}
