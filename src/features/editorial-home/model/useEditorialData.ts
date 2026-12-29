import { useQuery } from '@tanstack/react-query';
import {
  fetchArticleBySlug,
  fetchArticles,
  fetchPromotionBySlug,
  fetchPromotions,
} from '../api/editorialApi';
import type { ArticleCategory } from './editorial.types';

export function useArticles(category?: ArticleCategory) {
  return useQuery({
    queryKey: ['articles', category || 'all'],
    queryFn: ({ signal }) => fetchArticles(category, signal),
  });
}

export function useArticleBySlug(slug: string) {
  return useQuery({
    queryKey: ['article-detail', slug],
    queryFn: ({ signal }) => fetchArticleBySlug(slug, signal),
    enabled: Boolean(slug),
  });
}

export function usePromotions() {
  return useQuery({ queryKey: ['promotions'], queryFn: ({ signal }) => fetchPromotions(signal) });
}

export function usePromotionBySlug(slug: string) {
  return useQuery({
    queryKey: ['promotion-detail', slug],
    queryFn: ({ signal }) => fetchPromotionBySlug(slug, signal),
    enabled: Boolean(slug),
  });
}
