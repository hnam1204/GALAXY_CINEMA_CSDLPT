import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMoviesByTab } from '@/features/movie-catalog';
import { QUICK_BOOKING_TIMES, useCinemaGroups } from '@/features/showtime';
import { ROUTES } from '@/shared/config/constants';

const DATES = [
  { value: '2026-12-29', label: 'Hôm nay 29/12' },
  { value: '2026-12-30', label: 'Thứ Tư 30/12' },
  { value: '2026-12-31', label: 'Thứ Năm 31/12' },
  { value: '2027-01-01', label: 'Thứ Sáu 01/01' },
];

export function useQuickBooking() {
  const navigate = useNavigate();
  const [movieSlug, setMovieSlug] = useState('');
  const [cinemaId, setCinemaId] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');

  const { data: movieData = [] } = useMoviesByTab('showing');
  const { data: cinemaGroups = [] } = useCinemaGroups();
  const movies = useMemo(() => movieData, [movieData]);
  const cinemas = useMemo(() => cinemaGroups.flatMap((group) => group.cinemas), [cinemaGroups]);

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

  const canSubmit = Boolean(movieSlug && cinemaId && date && time);

  const submit = () => {
    if (!canSubmit) return;
    const search = new URLSearchParams({
      movie: movieSlug,
      cinema: cinemaId,
      date,
      time,
      step: '2',
    });
    navigate(`${ROUTES.booking}?${search.toString()}`);
  };

  return {
    movies,
    cinemas,
    dates: DATES,
    times: QUICK_BOOKING_TIMES,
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
