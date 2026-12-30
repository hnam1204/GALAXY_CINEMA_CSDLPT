import { useCallback, useEffect, useRef } from 'react';
import type { BookingDetailResponse } from '../api/bookingApi';
import { useBookingStore } from './bookingStore';
import { useSeatHoldTimer } from './useSeatHoldTimer';

interface SyncParams {
  showtimeIdParam: string;
  movieParam: string;
  cinemaParam: string;
  dateParam: string;
  timeParam: string;
  requestedStep: 1 | 2;
  fallbackShowtimeId: string;
  fallbackLoading: boolean;
  restored?: BookingDetailResponse;
  navigate: (url: string, options?: { replace?: boolean }) => void;
  release: (input: { showtimeId: string; holdToken: string }) => void;
  setFlowError: (value: string) => void;
  setHoldMessage: (value: string) => void;
}

export function useBookingFlowSync(params: SyncParams) {
  const {
    showtimeIdParam, movieParam, cinemaParam, dateParam, timeParam, requestedStep,
    fallbackShowtimeId, fallbackLoading, restored, navigate, release, setFlowError, setHoldMessage,
  } = params;

  const step = useBookingStore((s) => s.step);
  const showtimeId = useBookingStore((s) => s.showtimeId);
  const holdToken = useBookingStore((s) => s.holdToken);
  const holdExpiresAt = useBookingStore((s) => s.holdExpiresAt);
  const pendingBooking = useBookingStore((s) => s.pendingBooking);
  const previousShowtimeRef = useRef(showtimeId);
  const lastQueryKeyRef = useRef('');
  const lastRestoredKeyRef = useRef('');

  const expire = useCallback(() => {
    const s = useBookingStore.getState();
    if (s.showtimeId && s.holdToken) release({ showtimeId: s.showtimeId, holdToken: s.holdToken });
    s.clearSelectedSeats();
    s.setPendingBooking(null);
    setHoldMessage('Thời gian giữ ghế đã hết. Vui lòng chọn ghế lại.');
    s.setStep(2);
  }, [release, setHoldMessage]);

  const holdTimer = useSeatHoldTimer({
    enabled: step >= 3 && step <= 4 && Boolean(holdExpiresAt || pendingBooking?.expiresAt),
    expiresAt: pendingBooking?.expiresAt ?? holdExpiresAt,
    onExpire: expire,
  });

  useEffect(() => {
    if (previousShowtimeRef.current && previousShowtimeRef.current !== showtimeId && holdToken && !pendingBooking) {
      release({ showtimeId: previousShowtimeRef.current, holdToken });
      useBookingStore.getState().setHold('', null);
    }
    previousShowtimeRef.current = showtimeId;
  }, [showtimeId, holdToken, pendingBooking, release]);

  useEffect(() => {
    const onPageHide = () => {
      const s = useBookingStore.getState();
      if (!s.showtimeId || !s.holdToken || s.pendingBooking) return;
      void fetch(`/api/showtimes/${encodeURIComponent(s.showtimeId)}/seats/hold`, {
        method: 'DELETE', keepalive: true, credentials: 'include',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ holdToken: s.holdToken }),
      });
    };
    window.addEventListener('pagehide', onPageHide);
    return () => window.removeEventListener('pagehide', onPageHide);
  }, []);

  useEffect(() => {
    if (!movieParam) return;
    const resolvedId = showtimeIdParam || fallbackShowtimeId;
    if (!resolvedId) {
      if (!fallbackLoading) {
        setFlowError('Không tìm thấy suất chiếu phù hợp. Vui lòng chọn lại suất chiếu.');
        useBookingStore.getState().setStep(1);
      }
      return;
    }
    const queryKey = `${resolvedId}|${movieParam}|${cinemaParam}|${dateParam}|${timeParam}|${requestedStep}`;
    if (lastQueryKeyRef.current === queryKey) return;
    lastQueryKeyRef.current = queryKey;
    const store = useBookingStore.getState();
    store.setSelection({
      showtimeId: resolvedId, movieSlug: movieParam, cinemaId: cinemaParam,
      date: dateParam, time: timeParam, format: '2D Phụ Đề',
    });
    if (requestedStep === 2) store.setStep(2);
  }, [showtimeIdParam, movieParam, cinemaParam, dateParam, timeParam, requestedStep, fallbackShowtimeId, fallbackLoading, setFlowError]);

  useEffect(() => {
    if (!restored) return;
    const restoredKey = `${restored.bookingCode}|${restored.status}|${restored.totalAmount}|${restored.qrToken ?? ''}`;
    if (lastRestoredKeyRef.current === restoredKey) return;
    lastRestoredKeyRef.current = restoredKey;
    const store = useBookingStore.getState();
    const expiresAt = restored.expiresAt || '';
    const active = restored.status === 'PENDING' && Boolean(restored.payment) && expiresAt > new Date().toISOString().replace('T', ' ').slice(0, 19);
    const payment = restored.payment || { bankCode: '', accountNo: '', accountName: '', transferContent: restored.bookingCode, qrImageUrl: '' };
    store.setPendingBooking({ bookingCode: restored.bookingCode, status: restored.status, totalAmount: restored.totalAmount, expiresAt, payment });
    store.setServerTotalAmount(restored.totalAmount);
    if (restored.showtimeId) {
      store.setSelection({ showtimeId: restored.showtimeId, movieSlug: restored.movieSlug || '', cinemaId: restored.cinemaId || '', date: restored.date, time: restored.time, format: restored.format });
    }
    if (restored.status === 'PAID') { store.setPaidQrToken(restored.qrToken); store.setStep(5); }
    else if (active) store.setStep(4);
    else {
      store.setPendingBooking(null);
      setFlowError(`Đơn ${restored.status} không còn hiệu lực. Vui lòng đặt vé mới.`);
      navigate('/booking', { replace: true });
    }
  }, [restored, navigate, setFlowError]);

  return holdTimer;
}
