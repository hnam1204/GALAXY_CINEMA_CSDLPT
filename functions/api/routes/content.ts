import type { Hono } from 'hono';
import type { AppEnv } from '../lib/db';
import { failure, success, ApiError } from '../lib/response';
import { findArticle, findPromotion, listArticles, listBanners, listCombos, listPromotions } from '../repositories/contentRepository';

export function registerContentRoutes(app: Hono<AppEnv>) {
  app.get('/combos', async (context) => success(context, await listCombos(context.env.DB)));
  app.get('/banners', async (context) => success(context, await listBanners(context.env.DB)));
  app.get('/promotions', async (context) => success(context, await listPromotions(context.env.DB)));
  app.get('/promotions/:slug', async (context) => {
    const promotion = await findPromotion(context.env.DB, context.req.param('slug'));
    if (!promotion) return failure(context, new ApiError(404, 'PROMOTION_NOT_FOUND', 'Không tìm thấy khuyến mãi'));
    return success(context, promotion);
  });
  app.get('/articles', async (context) => {
    const category = context.req.query('category');
    if (category && !['review', 'blog', 'reviews', 'blogs'].includes(category)) return failure(context, new ApiError(400, 'INVALID_CATEGORY', 'category phải là review hoặc blog'));
    return success(context, await listArticles(context.env.DB, category));
  });
  app.get('/articles/:slug', async (context) => {
    const article = await findArticle(context.env.DB, context.req.param('slug'));
    if (!article) return failure(context, new ApiError(404, 'ARTICLE_NOT_FOUND', 'Không tìm thấy bài viết'));
    return success(context, article);
  });
}
