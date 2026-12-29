import { httpClient } from '@/shared/api/httpClient';
import type { Banner } from '../model/banner.types';

export async function fetchBanners(signal?: AbortSignal): Promise<Banner[]> {
  return httpClient<Banner[]>('/api/banners', { signal });
}
