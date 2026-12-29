import { Button } from './Button';
import { GalaxyLoader } from './GalaxyLoader';

export function QueryLoadingState() {
  return <GalaxyLoader />;
}

interface QueryErrorStateProps {
  onRetry: () => void;
  message?: string;
}

export function QueryErrorState({
  onRetry,
  message = 'Không thể tải dữ liệu.',
}: QueryErrorStateProps) {
  return (
    <div className="rounded-lg border border-red-100 bg-red-50 p-8 text-center space-y-3">
      <p className="text-sm font-semibold text-red-600">{message}</p>
      <Button size="sm" onClick={onRetry}>
        Thử lại
      </Button>
    </div>
  );
}

interface QueryEmptyStateProps {
  message?: string;
}

export function QueryEmptyState({ message = 'Chưa có dữ liệu.' }: QueryEmptyStateProps) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-500">
      {message}
    </div>
  );
}
