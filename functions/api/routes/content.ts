import type { Hono } from 'hono';
import type { AppEnv } from '../lib/db';
import { failure, okCached, ApiError } from '../lib/response';
import { findArticle, findPromotion, listArticles, listBanners, listCombos, listPromotions } from '../repositories/contentRepository';

export function registerContentRoutes(app: Hono<AppEnv>) {
  app.get('/combos', async (context) => okCached(context, await listCombos(context.env.DB), 'public, max-age=60, stale-while-revalidate=300'));
  app.get('/banners', async (context) => okCached(context, await listBanners(context.env.DB), 'public, max-age=60, stale-while-revalidate=300'));
  app.get('/promotions', async (context) => okCached(context, await listPromotions(context.env.DB), 'public, max-age=60, stale-while-revalidate=300'));
  app.get('/promotions/:slug', async (context) => {
    const promotion = await findPromotion(context.env.DB, context.req.param('slug'));
    if (!promotion) return failure(context, new ApiError(404, 'PROMOTION_NOT_FOUND', 'Không tìm thấy khuyến mãi'));
    return okCached(context, promotion, 'public, max-age=60, stale-while-revalidate=300');
  });
  app.get('/articles', async (context) => {
    const category = context.req.query('category');
    if (category && !['review', 'blog', 'reviews', 'blogs'].includes(category)) return failure(context, new ApiError(400, 'INVALID_CATEGORY', 'category phải là review hoặc blog'));
    return okCached(context, await listArticles(context.env.DB, category), 'public, max-age=60, stale-while-revalidate=300');
  });
  app.get('/articles/:slug', async (context) => {
    const article = await findArticle(context.env.DB, context.req.param('slug'));
    if (!article) return failure(context, new ApiError(404, 'ARTICLE_NOT_FOUND', 'Không tìm thấy bài viết'));
    return okCached(context, article, 'public, max-age=60, stale-while-revalidate=300');
  });
}
