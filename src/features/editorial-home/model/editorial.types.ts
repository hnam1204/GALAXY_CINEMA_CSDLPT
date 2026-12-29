export type ArticleCategory = 'reviews' | 'blogs';

export interface Article {
  id: string;
  title: string;
  slug: string;
  image: string;
  likes: number;
  views: number;
  category: ArticleCategory;
}

export interface Promotion {
  id: string;
  name: string;
  slug: string;
  imageLandscape: string;
}
