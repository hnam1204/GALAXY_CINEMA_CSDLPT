import { queryAll, queryFirst } from '../lib/db';

export interface ComboRecord { id: string; name: string; description: string; price: number; image: string; }
export interface PromotionRecord { id: string; name: string; slug: string; imageLandscape: string; summary: string; content: string; }
export interface ArticleRecord { id: string; title: string; slug: string; image: string; likes: number; views: number; category: 'reviews' | 'blogs'; summary: string; content: string; }
export interface BannerRecord { id: string; name: string; link: string; image: string; imageLandscape: string; trailer: string; }

interface PromotionRow { id: string; name: string; slug: string; image_landscape: string; summary: string; content: string; }
interface ArticleRow { id: string; title: string; slug: string; image: string; likes: number; views: number; category: 'review' | 'blog'; summary: string; content: string; }
interface BannerRow { id: string; title: string; image_url: string; link_url: string; trailer?: string; }

export async function listCombos(db: D1Database): Promise<ComboRecord[]> {
  return queryAll<ComboRecord>(db, 'SELECT id, name, description, price, image FROM combos WHERE is_active = 1 ORDER BY sort_order ASC, name ASC');
}

export async function listPromotions(db: D1Database): Promise<PromotionRecord[]> {
  const rows = await queryAll<PromotionRow>(db, 'SELECT id, name, slug, image_landscape, summary, content FROM promotions WHERE is_active = 1 ORDER BY name');
  return rows.map((row) => ({ id: row.id, name: row.name, slug: row.slug, imageLandscape: row.image_landscape, summary: row.summary, content: row.content }));
}

export async function findPromotion(db: D1Database, slug: string): Promise<PromotionRecord | null> {
  const row = await queryFirst<PromotionRow>(db, 'SELECT id, name, slug, image_landscape, summary, content FROM promotions WHERE slug = ?1 AND is_active = 1', slug);
  return row ? { id: row.id, name: row.name, slug: row.slug, imageLandscape: row.image_landscape, summary: row.summary, content: row.content } : null;
}

function mapArticle(row: ArticleRow): ArticleRecord {
  return { id: row.id, title: row.title, slug: row.slug, image: row.image, likes: row.likes, views: row.views, category: row.category === 'review' ? 'reviews' : 'blogs', summary: row.summary, content: row.content };
}

export async function listArticles(db: D1Database, category?: string): Promise<ArticleRecord[]> {
  const normalized = category === 'reviews' ? 'review' : category === 'blogs' ? 'blog' : category;
  if (normalized === 'review' || normalized === 'blog') {
    const rows = await queryAll<ArticleRow>(db, 'SELECT id, title, slug, image, likes, views, category, summary, content FROM articles WHERE is_active = 1 AND category = ?1 ORDER BY COALESCE(created_at, published_at) DESC, id DESC', normalized);
    return rows.map(mapArticle);
  }
  const rows = await queryAll<ArticleRow>(db, 'SELECT id, title, slug, image, likes, views, category, summary, content FROM articles WHERE is_active = 1 ORDER BY COALESCE(created_at, published_at) DESC, id DESC');
  return rows.map(mapArticle);
}

export async function findArticle(db: D1Database, slug: string): Promise<ArticleRecord | null> {
  const row = await queryFirst<ArticleRow>(db, 'SELECT id, title, slug, image, likes, views, category, summary, content FROM articles WHERE slug = ?1 AND is_active = 1', slug);
  return row ? mapArticle(row) : null;
}

export async function listBanners(db: D1Database): Promise<BannerRecord[]> {
  const rows = await queryAll<BannerRow>(db, 'SELECT id, title, image_url, link_url FROM banners WHERE is_active = 1 ORDER BY sort_order, id');
  return rows.map((row) => ({ id: row.id, name: row.title, link: row.link_url, image: row.image_url, imageLandscape: row.image_url, trailer: row.trailer ?? '' }));
}
