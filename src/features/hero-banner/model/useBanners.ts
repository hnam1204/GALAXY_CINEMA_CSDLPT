import { useQuery } from '@tanstack/react-query';
import { fetchBanners } from '../api/bannerApi';

export function useBanners() {
  return useQuery({ queryKey: ['banners'], queryFn: ({ signal }) => fetchBanners(signal) });
}
