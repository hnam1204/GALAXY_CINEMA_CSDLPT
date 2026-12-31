import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMoviesByTab } from '@/features/movie-catalog';
import { useCinemaGroups, useShowtimes } from '@/features/showtime';
import { getUpcomingVnDates } from '@/shared/lib/dateVn';
import { formatDistanceKm, getCinemaDistanceKm, sortCinemasByDistance } from '@/shared/lib/geo';
import { useLocationStore } from '@/shared/model/useLocationStore';
import { ROUTES } from '@/shared/config/constants';

export function useQuickBooking() {
  const navigate = useNavigate();
  const [movieSlug, setMovieSlug] = useState('');
  const [cinemaId, setCinemaId] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');

  const { data: movies = [] } = useMoviesByTab('showing');
  const { data: cinemaGroups = [] } = useCinemaGroups();
  const coords = useLocationStore((s) => s.coords);
  const initEdgeLocation = useLocationStore((s) => s.initEdgeLocation);

  useEffect(() => {
    void initEdgeLocation();
  }, [initEdgeLocation]);

  const { data: movieShowtimes = [], isLoading: isShowtimesLoading } = useShowtimes({
    movieSlug: movieSlug || undefined,
  });

  const bookableShowtimes = useMemo(
    () => (movieSlug ? movieShowtimes.filter((st) => st.isBookable) : []),
    [movieSlug, movieShowtimes],
  );

  const cinemas = useMemo(() => {
    const allCinemas = cinemaGroups.flatMap((group) => group.cinemas);
    if (!movieSlug) return [];
    const availableIds = new Set(bookableShowtimes.map((st) => st.cinemaId));
    const sorted = sortCinemasByDistance(
      allCinemas.filter((c) => availableIds.has(c.id)),
      coords,
    );
    return sorted.map((c) => {
      const dist = getCinemaDistanceKm(c, coords);
      return { ...c, label: dist !== null ? `${c.name} (~${formatDistanceKm(dist)})` : c.name };
    });
  }, [cinemaGroups, movieSlug, bookableShowtimes, coords]);

  const dates = useMemo(() => {
    if (!cinemaId) return [];
    const availableDates = new Set(
      bookableShowtimes.filter((st) => st.cinemaId === cinemaId).map((st) => st.date),
    );
    return getUpcomingVnDates(7).filter((d) => availableDates.has(d.value));
  }, [cinemaId, bookableShowtimes]);

  const times = useMemo(
    () =>
      bookableShowtimes
        .filter((st) => st.cinemaId === cinemaId && st.date === date)
        .map((st) => ({ value: st.time, label: `${st.time} - ${st.format}`, showtimeId: st.id })),
    [bookableShowtimes, cinemaId, date],
  );

  const handleSelectMovie = (slug: string) => {
    setMovieSlug(slug);
    setCinemaId('');
    setDate('');
    setTime('');
  };

  const handleSelectCinema = (id: string) => {
    setCinemaId(id);
    setDate('');
    setTime('');
  };

  const handleSelectDate = (d: string) => {
    setDate(d);
    setTime('');
  };

  const selectedShowtime = times.find((item) => item.value === time);
  const selectedCinema = cinemas.find((c) => c.id === cinemaId);
  const canSubmit = Boolean(movieSlug && cinemaId && date && selectedShowtime);

  const submit = () => {
    if (!selectedShowtime) return;
    const search = new URLSearchParams({
      showtimeId: selectedShowtime.showtimeId,
      movie: movieSlug,
      cinema: selectedCinema?.slug || cinemaId,
      date,
      time,
      step: '2',
    });
    navigate(`${ROUTES.booking}?${search.toString()}`);
  };

  return {
    movies,
    cinemas,
    dates,
    times,
    isShowtimesLoading,
    movieSlug,
    cinemaId,
    date,
    time,
    canSubmit,
    handleSelectMovie,
    handleSelectCinema,
    handleSelectDate,
    setTime,
    submit,
  };
}
