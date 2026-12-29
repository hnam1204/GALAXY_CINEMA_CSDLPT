import { httpClient } from '@/shared/api/httpClient';
import type { Article, ArticleCategory, Promotion } from '../model/editorial.types';

export async function fetchArticles(category?: ArticleCategory, signal?: AbortSignal): Promise<Article[]> {
  const query = category ? `?category=${encodeURIComponent(category)}` : '';
  return httpClient<Article[]>(`/api/articles${query}`, { signal });
}

export async function fetchArticleBySlug(slug: string, signal?: AbortSignal): Promise<Article> {
  return httpClient<Article>(`/api/articles/${encodeURIComponent(slug)}`, { signal });
}

export async function fetchPromotions(signal?: AbortSignal): Promise<Promotion[]> {
  return httpClient<Promotion[]>('/api/promotions', { signal });
}

export async function fetchPromotionBySlug(slug: string, signal?: AbortSignal): Promise<Promotion> {
  return httpClient<Promotion>(`/api/promotions/${encodeURIComponent(slug)}`, { signal });
}
