import { SafeImage } from '@/shared/ui/SafeImage';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Star, X } from 'lucide-react';
import { useSearchMovies } from '@/features/movie-catalog';
import { ROUTES } from '@/shared/config/constants';
import { AgeBadge } from '@/shared/ui/AgeBadge';

export function HeaderSearch() {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 200);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const { data: results = [], isFetching } = useSearchMovies(debounced);

  const toggleSearch = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) window.setTimeout(() => inputRef.current?.focus(), 0);
      return next;
    });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && results[0]) {
      event.preventDefault();
      setOpen(false);
      setQuery('');
      navigate(`${ROUTES.movieDetail}/${results[0].slug}`);
    }
  };

  return (
    <div ref={containerRef} className="relative hidden md:block">
      <button
        type="button"
        onClick={toggleSearch}
        aria-expanded={open}
        aria-label="Tìm kiếm"
        className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
          open ? 'bg-orange-50 text-[#F58020]' : 'text-[#777777] hover:text-[#F58020]'
        }`}
      >
        <Search className="h-4 w-4" />
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+10px)] z-[60] w-[280px] rounded-md border border-neutral-200 bg-white p-2 shadow-[0_6px_16px_rgba(0,0,0,0.08),0_3px_6px_-4px_rgba(0,0,0,0.12),0_9px_28px_8px_rgba(0,0,0,0.05)] transition-opacity duration-300 sm:w-[380px] lg:w-[440px]">
          <div className="flex items-center rounded border border-neutral-300 bg-white px-2.5 py-1.5 focus-within:border-[#F58020]">
            <Search className="mr-2 h-4 w-4 shrink-0 text-neutral-400" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Tìm kiếm phim..."
              className="w-full text-sm text-[#333333] outline-none"
            />
            <button
              type="button"
              onClick={() => { setQuery(''); setOpen(false); }}
              aria-label="Đóng tìm kiếm"
              className="ml-1 text-neutral-400 hover:text-neutral-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {debounced.length >= 1 && (
            <div data-testid="header-search-results" className="mt-2 max-h-80 overflow-y-auto border-t border-neutral-100 pt-1">
              {isFetching ? (
                <p className="p-3 text-center text-xs text-neutral-500">Đang tìm kiếm...</p>
              ) : results.length === 0 ? (
                <p className="p-3 text-center text-xs text-neutral-500">Không tìm thấy phim phù hợp.</p>
              ) : (
                <ul className="divide-y divide-neutral-100">
                  {results.slice(0, 8).map((movie) => (
                    <li key={movie.id}>
                      <Link
                        to={`${ROUTES.movieDetail}/${movie.slug}`}
                        onClick={() => { setOpen(false); setQuery(''); }}
                        className="flex items-center gap-3 rounded p-2 transition hover:bg-orange-50/70"
                      >
                        <SafeImage src={movie.imagePortrait} alt={movie.name} className="h-14 w-10 shrink-0 rounded object-cover" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-[#333333]">{movie.name}</p>
                          <div className="mt-1 flex items-center gap-2 text-xs text-neutral-500">
                            <span className="inline-flex items-center gap-0.5 font-semibold text-[#333333]">
                              <Star className="h-3.5 w-3.5 fill-[#f5c518] text-[#f5c518]" /> {movie.rate.toFixed(1)}
                            </span>
                            <span>{movie.status === 'showing' ? 'Đang chiếu' : 'Sắp chiếu'}</span>
                          </div>
                        </div>
                        <AgeBadge age={movie.age} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
