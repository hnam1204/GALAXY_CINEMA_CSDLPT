import { useSearchParams } from 'react-router-dom';
import { MovieCatalogSection, type MovieTab } from '@/features/movie-catalog';

interface MoviesListPageProps {
  defaultTab?: MovieTab;
}

export default function MoviesListPage({ defaultTab = 'showing' }: MoviesListPageProps) {
  const [params] = useSearchParams();
  const tabParam = params.get('tab') as MovieTab | null;

  return <MovieCatalogSection limit={0} showMoreButton={false} initialTab={tabParam || defaultTab} headingAs="h1" />;
}
