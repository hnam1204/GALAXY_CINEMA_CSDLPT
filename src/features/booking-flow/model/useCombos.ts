import { useQuery } from '@tanstack/react-query';
import { fetchCombos } from '../api/comboApi';

export function useCombos() {
  return useQuery({ queryKey: ['combos'], queryFn: ({ signal }) => fetchCombos(signal) });
}
