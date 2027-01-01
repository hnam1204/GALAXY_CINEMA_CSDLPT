import type { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../lib/db';
import { enforceAuthRateLimit } from '../lib/rateLimit';
import { ApiError, success } from '../lib/response';
import { requireAuth, requireRole } from '../middleware/auth';
import { createAdminBanner, deleteAdminBanner, listAdminBanners, updateAdminBanner } from '../repositories/adminCmsBannerRepository';
import { createAdminArticle, createAdminPromotion, listAdminArticles, listAdminPromotions, updateAdminArticle, updateAdminPromotion } from '../repositories/adminCmsEditorialRepository';
import { getAuditActorMeta, parseJson } from './adminRouteShared';

const slugRe = /^[a-z0-9-]+$/;
function assertSafeUrl(url: string, allowEmpty = false): string {
  const v = url.trim();
  if (!v) {
    if (allowEmpty) return '';
    throw new ApiError(400, 'INVALID_MEDIA_URL', 'URL media không hợp lệ. Chỉ chấp nhận https:// hoặc /.');
  }
  if (/^(javascript|vbscript|data):/i.test(v) || (!v.startsWith('/') && !v.startsWith('https://'))) {
    throw new ApiError(400, 'INVALID_MEDIA_URL', 'URL không an toàn. Chỉ chấp nhận https:// hoặc đường dẫn nội bộ /.');
  }
  return v;
}

const bannerCreate = z.object({
  title: z.string().trim().min(2).max(180), imageUrl: z.string().trim().min(1).max(500),
  linkUrl: z.string().trim().max(500).default(''), sortOrder: z.number().int().min(0).max(999).default(0), isActive: z.boolean().default(true),
});
const bannerUpdate = z.object({
  title: z.string().trim().min(2).max(180).optional(), imageUrl: z.string().trim().min(1).max(500).optional(),
  linkUrl: z.string().trim().max(500).optional(), sortOrder: z.number().int().min(0).max(999).optional(), isActive: z.boolean().optional(),
});
const promoCreate = z.object({
  slug: z.string().trim().min(2).max(120).regex(slugRe), title: z.string().trim().min(2).max(200),
  imageUrl: z.string().trim().min(1).max(500).default('/fallback-banner.svg'), summary: z.string().trim().max(500).default(''),
  content: z.string().max(10000).default(''), validFrom: z.string().nullable().optional(), validTo: z.string().nullable().optional(), isActive: z.boolean().default(true),
});
const promoUpdate = z.object({
  title: z.string().trim().min(2).max(200).optional(), imageUrl: z.string().trim().min(1).max(500).optional(),
  summary: z.string().trim().max(500).optional(), content: z.string().max(10000).optional(),
  validFrom: z.string().nullable().optional(), validTo: z.string().nullable().optional(), isActive: z.boolean().optional(),
});
const articleCreate = z.object({
  slug: z.string().trim().min(2).max(120).regex(slugRe), category: z.enum(['reviews', 'blog']).default('reviews'),
  title: z.string().trim().min(2).max(200), thumbnailUrl: z.string().trim().min(1).max(500).default('/fallback-banner.svg'),
  summary: z.string().trim().max(500).default(''), content: z.string().max(15000).default(''), isActive: z.boolean().default(true),
});
const articleUpdate = z.object({
  category: z.enum(['reviews', 'blog']).optional(), title: z.string().trim().min(2).max(200).optional(),
  thumbnailUrl: z.string().trim().min(1).max(500).optional(), summary: z.string().trim().max(500).optional(),
  content: z.string().max(15000).optional(), isActive: z.boolean().optional(),
});
const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(50).default(20),
  category: z.enum(['ALL', 'reviews', 'blog']).optional(), isActive: z.enum(['true', 'false', '1', '0']).optional(), q: z.string().trim().max(120).optional(),
});

export function registerAdminCmsRoutes(app: Hono<AppEnv>) {
  const adminOnly = [requireAuth, requireRole(['ADMIN'])] as const;
  const parseList = (raw: Record<string, string>) => {
    const parsed = listQuery.safeParse(Object.fromEntries(Object.entries(raw).filter(([, v]) => v.trim() !== '')));
    if (!parsed.success) throw new ApiError(400, 'INVALID_QUERY', 'Tham số phân trang hoặc bộ lọc CMS không hợp lệ.');
    const q = parsed.data;
    return { ...q, isActive: q.isActive === undefined ? undefined : q.isActive === 'true' || q.isActive === '1' };
  };

  app.get('/admin/cms/banners', ...adminOnly, async (c) => success(c, await listAdminBanners(c.env.DB)));
  app.post('/admin/cms/banners', ...adminOnly, async (c) => {
    const audit = getAuditActorMeta(c);
    await enforceAuthRateLimit(c.env.DB, `admin-cms:${audit.actorUserId}`, 60, 15);
    const input = await parseJson(c.req.raw, bannerCreate);
    input.imageUrl = assertSafeUrl(input.imageUrl); input.linkUrl = assertSafeUrl(input.linkUrl, true);
    return success(c, await createAdminBanner(c.env.DB, input, audit), undefined, 201);
  });
  app.patch('/admin/cms/banners/:id', ...adminOnly, async (c) => {
    const audit = getAuditActorMeta(c);
    await enforceAuthRateLimit(c.env.DB, `admin-cms:${audit.actorUserId}`, 60, 15);
    const input = await parseJson(c.req.raw, bannerUpdate);
    if (input.imageUrl !== undefined) input.imageUrl = assertSafeUrl(input.imageUrl);
    if (input.linkUrl !== undefined) input.linkUrl = assertSafeUrl(input.linkUrl, true);
    return success(c, await updateAdminBanner(c.env.DB, c.req.param('id'), input, audit));
  });
  app.delete('/admin/cms/banners/:id', ...adminOnly, async (c) => {
    const audit = getAuditActorMeta(c);
    await enforceAuthRateLimit(c.env.DB, `admin-cms:${audit.actorUserId}`, 60, 15);
    return success(c, await deleteAdminBanner(c.env.DB, c.req.param('id'), audit));
  });
  app.get('/admin/cms/promotions', ...adminOnly, async (c) => success(c, await listAdminPromotions(c.env.DB, parseList(c.req.query()))));
  app.post('/admin/cms/promotions', ...adminOnly, async (c) => {
    const audit = getAuditActorMeta(c);
    await enforceAuthRateLimit(c.env.DB, `admin-cms:${audit.actorUserId}`, 60, 15);
    const input = await parseJson(c.req.raw, promoCreate);
    input.imageUrl = assertSafeUrl(input.imageUrl);
    return success(c, await createAdminPromotion(c.env.DB, input, audit), undefined, 201);
  });
  app.patch('/admin/cms/promotions/:id', ...adminOnly, async (c) => {
    const audit = getAuditActorMeta(c);
    await enforceAuthRateLimit(c.env.DB, `admin-cms:${audit.actorUserId}`, 60, 15);
    const input = await parseJson(c.req.raw, promoUpdate);
    if (input.imageUrl !== undefined) input.imageUrl = assertSafeUrl(input.imageUrl);
    return success(c, await updateAdminPromotion(c.env.DB, c.req.param('id'), input, audit));
  });
  app.get('/admin/cms/articles', ...adminOnly, async (c) => success(c, await listAdminArticles(c.env.DB, parseList(c.req.query()))));
  app.post('/admin/cms/articles', ...adminOnly, async (c) => {
    const audit = getAuditActorMeta(c);
    await enforceAuthRateLimit(c.env.DB, `admin-cms:${audit.actorUserId}`, 60, 15);
    const input = await parseJson(c.req.raw, articleCreate);
    input.thumbnailUrl = assertSafeUrl(input.thumbnailUrl);
    return success(c, await createAdminArticle(c.env.DB, input, audit), undefined, 201);
  });
  app.patch('/admin/cms/articles/:id', ...adminOnly, async (c) => {
    const audit = getAuditActorMeta(c);
    await enforceAuthRateLimit(c.env.DB, `admin-cms:${audit.actorUserId}`, 60, 15);
    const input = await parseJson(c.req.raw, articleUpdate);
    if (input.thumbnailUrl !== undefined) input.thumbnailUrl = assertSafeUrl(input.thumbnailUrl);
    return success(c, await updateAdminArticle(c.env.DB, c.req.param('id'), input, audit));
  });
}
