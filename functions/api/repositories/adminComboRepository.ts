import { queryAll, queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';
import type { AuditActorMeta } from '../routes/adminRouteShared';
import { buildAuditLogStatement } from './auditLogRepository';

export interface AdminComboItem {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isActive: boolean;
}

export async function listAdminCombos(db: D1Database): Promise<AdminComboItem[]> {
  const rows = await queryAll<{ id: string; name: string; description: string; price: number; image: string; is_active: number }>(
    db, 'SELECT id, name, description, price, image, is_active FROM combos ORDER BY is_active DESC, name ASC',
  );
  return rows.map((r) => ({
    id: r.id, name: r.name, description: r.description, price: r.price,
    imageUrl: r.image, isActive: r.is_active === 1,
  }));
}

export async function createAdminCombo(
  db: D1Database,
  input: { name: string; description: string; price: number; imageUrl: string; isActive: boolean },
  audit: AuditActorMeta,
): Promise<AdminComboItem> {
  const id = `cb-${crypto.randomUUID().slice(0, 8)}`;
  await db.batch([
    db.prepare('INSERT INTO combos (id, name, description, price, image, is_active) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(id, input.name, input.description, input.price, input.imageUrl, input.isActive ? 1 : 0),
    buildAuditLogStatement(db, {
      ...audit, action: 'COMBO_CREATED', targetType: 'combo', targetId: id,
      after: { id, name: input.name, price: input.price, isActive: input.isActive },
    }),
  ]);
  return { id, ...input };
}

export async function updateAdminCombo(
  db: D1Database,
  id: string,
  input: Partial<{ name: string; description: string; price: number; imageUrl: string; isActive: boolean }>,
  audit: AuditActorMeta,
): Promise<AdminComboItem> {
  const prev = await queryFirst<{ id: string; name: string; description: string; price: number; image: string; is_active: number }>(
    db, 'SELECT id, name, description, price, image, is_active FROM combos WHERE id = ? LIMIT 1', id,
  );
  if (!prev) throw new ApiError(404, 'COMBO_NOT_FOUND', 'Không tìm thấy combo bắp nước');
  const next = {
    name: input.name ?? prev.name,
    description: input.description ?? prev.description,
    price: input.price ?? prev.price,
    imageUrl: input.imageUrl ?? prev.image,
    isActive: input.isActive !== undefined ? input.isActive : prev.is_active === 1,
  };
  await db.batch([
    db.prepare('UPDATE combos SET name = ?, description = ?, price = ?, image = ?, is_active = ? WHERE id = ?')
      .bind(next.name, next.description, next.price, next.imageUrl, next.isActive ? 1 : 0, id),
    buildAuditLogStatement(db, {
      ...audit, action: 'COMBO_UPDATED', targetType: 'combo', targetId: id,
      before: { name: prev.name, price: prev.price, isActive: prev.is_active === 1 },
      after: { name: next.name, price: next.price, isActive: next.isActive },
    }),
  ]);
  return { id, ...next };
}
