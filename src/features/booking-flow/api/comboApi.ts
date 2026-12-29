import { httpClient } from '@/shared/api/httpClient';
import type { ComboOption } from '../model/combo.types';

export async function fetchCombos(signal?: AbortSignal): Promise<ComboOption[]> {
  return httpClient<ComboOption[]>('/api/combos', { signal });
}
