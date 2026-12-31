import { useCallback, useEffect, useRef } from 'react';
import { formatBookingStatusVi, useFeedbackStore } from '@/shared/feedback';
import type { BookingDetailResponse } from '../api/bookingApi';
import { openHardStopDialog } from './bookingFeedbackHelpers';
import { useBookingStore } from './bookingStore';
import { useSeatHoldTimer } from './useSeatHoldTimer';

interface SyncParams {
  showtimeIdParam: string; movieParam: string; cinemaParam: string; dateParam: string;
  timeParam: string; requestedStep: 1 | 2; fallbackShowtimeId: string; fallbackFormat: string;
  fallbackLoading: boolean; codeParam: string; restored?: BookingDetailResponse; restoredError: boolean;
  navigate: (url: string, options?: { replace?: boolean }) => void;
  release: (input: { showtimeId: string; holdToken: string }) => void;
  setFlowError: (value: string) => void;
}

export function useBookingFlowSync(params: SyncParams) {
  const {
    showtimeIdParam, movieParam, cinemaParam, dateParam, timeParam, requestedStep,
    fallbackShowtimeId, fallbackFormat, fallbackLoading, codeParam, restored, restoredError,
    navigate, release, setFlowError,
  } = params;
  const step = useBookingStore((s) => s.step);
  const showtimeId = useBookingStore((s) => s.showtimeId);
  const holdToken = useBookingStore((s) => s.holdToken);
  const holdExpiresAt = useBookingStore((s) => s.holdExpiresAt);
  const pendingBooking = useBookingStore((s) => s.pendingBooking);
  const previousShowtimeRef = useRef(showtimeId);
  const lastQueryKeyRef = useRef('');
  const lastRestoredKeyRef = useRef('');
  const lastFailedCodeRef = useRef('');

  const expire = useCallback(() => {
    const s = useBookingStore.getState();
    if (s.showtimeId && s.holdToken) release({ showtimeId: s.showtimeId, holdToken: s.holdToken });
    s.clearSelectedSeats(); s.setPendingBooking(null);
    openHardStopDialog({
      title: 'Phiên giữ ghế đã hết hạn', confirmLabel: 'Chọn lại ghế',
      message: 'Thời gian giữ ghế (8 phút) đã kết thúc và mã thanh toán cũ không còn hiệu lực. Vui lòng chọn lại ghế.',
      onConfirm: () => { useBookingStore.getState().setStep(2); navigate('/booking', { replace: true }); },
    });
  }, [navigate, release]);

  const holdTimer = useSeatHoldTimer({
    enabled: step >= 2 && step <= 4 && Boolean(holdExpiresAt || pendingBooking?.expiresAt),
    expiresAt: pendingBooking?.expiresAt ?? holdExpiresAt, onExpire: expire,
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
      if (!fallbackLoading) { setFlowError('Không tìm thấy suất chiếu phù hợp. Vui lòng chọn lại suất chiếu.'); useBookingStore.getState().setStep(1); }
      return;
    }
    const queryKey = `${resolvedId}|${movieParam}|${cinemaParam}|${dateParam}|${timeParam}|${requestedStep}`;
    if (lastQueryKeyRef.current === queryKey) return;
    lastQueryKeyRef.current = queryKey;
    const store = useBookingStore.getState();
    store.setSelection({ showtimeId: resolvedId, movieSlug: movieParam, cinemaId: cinemaParam, date: dateParam, time: timeParam, ...(fallbackFormat ? { format: fallbackFormat } : {}) });
    if (requestedStep === 2) store.setStep(2);
  }, [showtimeIdParam, movieParam, cinemaParam, dateParam, timeParam, requestedStep, fallbackShowtimeId, fallbackFormat, fallbackLoading, setFlowError]);

  useEffect(() => {
    if (!codeParam || !restoredError || lastFailedCodeRef.current === codeParam) return;
    lastFailedCodeRef.current = codeParam;
    useBookingStore.getState().setPendingBooking(null); useBookingStore.getState().setStep(1);
    useFeedbackStore.getState().pushToast({ tone: 'danger', message: `Mã đặt vé ${codeParam} không tồn tại hoặc không thuộc tài khoản của bạn.` });
    navigate('/booking', { replace: true });
  }, [codeParam, restoredError, navigate]);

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
    store.hydrateFromDetail(restored);
    if (restored.showtimeId) store.setSelection({ showtimeId: restored.showtimeId, movieSlug: restored.movieSlug || '', cinemaId: restored.cinemaId || '', date: restored.date, time: restored.time, format: restored.format });
    if (restored.status === 'PAID') { store.setPaidQrToken(restored.qrToken); store.setStep(5); }
    else if (active) store.setStep(4);
    else {
      store.setPendingBooking(null);
      const vi = formatBookingStatusVi(restored.status);
      openHardStopDialog({
        title: `Đơn đặt vé ${vi.toLowerCase()}`, confirmLabel: 'Đặt vé mới',
        message: `Đơn ${restored.bookingCode} hiện ở trạng thái "${vi}" và không còn hiệu lực thanh toán.`,
        onConfirm: () => { useBookingStore.getState().setStep(1); navigate('/booking', { replace: true }); },
      });
    }
  }, [restored, navigate]);

  return holdTimer;
}
