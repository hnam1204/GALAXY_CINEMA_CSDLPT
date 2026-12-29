import { Modal } from '@/shared/ui/Modal';
import { getYoutubeId } from '@/shared/lib/youtube';
import type { MovieSummary } from '../model/movie.types';

interface TrailerModalProps {
  movie: MovieSummary | null;
  onClose: () => void;
}

export function TrailerModal({ movie, onClose }: TrailerModalProps) {
  const youtubeId = movie ? getYoutubeId(movie.trailer) : null;

  return (
    <Modal open={Boolean(movie)} onClose={onClose} title={movie?.name} maxWidthClass="max-w-4xl">
      <div className="aspect-video w-full bg-black">
        {youtubeId ? (
          <iframe
            src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1`}
            title={movie?.name}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            className="h-full w-full"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-neutral-300">
            Trailer đang được cập nhật...
          </div>
        )}
      </div>
    </Modal>
  );
}
