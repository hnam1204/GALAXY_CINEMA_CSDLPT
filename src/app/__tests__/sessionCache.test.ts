import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { useBookingStore } from '@/features/booking-flow';
import type { MemberUser } from '@/shared/types/auth';
import { authKeys, setCurrentSession, useAuthStore } from '@/features/auth';
import { bindBookingSession } from '@/app/bindBookingSession';

const client = new QueryClient();
const user: MemberUser = {
  id: 'one', role: 'MEMBER', name: 'Test', email: '', phone: '', gender: null, birthDate: null,
  stars: 20, tier: 'Star', annualSpend: 0, earnRate: 0, nextTierSpend: null, starsExpiresAt: '',
};

beforeEach(bindBookingSession);

afterEach(() => {
  client.clear();
  useBookingStore.getState().reset();
  useAuthStore.setState(useAuthStore.getInitialState());
});

describe('private cinema session state', () => {
  it('preserves guest choices through the first authentication gate', () => {
    useBookingStore.getState().setSelection({ showtimeId: 'upcoming' });
    useAuthStore.getState().openAuthModal('register', { pendingAction: 'HOLD_AND_CONTINUE' });
    setCurrentSession(client, user);
    expect(client.getQueryData(authKeys.me)).toEqual(user);
    expect(useBookingStore.getState().showtimeId).toBe('upcoming');
    expect(useAuthStore.getState().pendingAction).toBe('HOLD_AND_CONTINUE');
  });

  it.each([null, { ...user, id: 'two' }, { ...user, role: 'STAFF' }])(
    'clears account details, holds, QR and booking cache when identity changes (%#)',
    (next) => {
      client.setQueryData(authKeys.me, user);
      client.setQueryData(authKeys.ticketDetail('abc'), { seats: ['C3'] });
      client.setQueryData(['admin', 'stats'], { totalRevenue: 10 });
      client.setQueryData(['booking-status', 'abc'], { status: 'PAID' });
      const store = useBookingStore.getState();
      store.setSelection({ movieSlug: 'test-film', cinemaId: 'test-cinema', showtimeId: 'slot' });
      store.setHold('reserved', '2027-01-01 00:00:00');
      store.setPaidQrToken('demo-qr');
      store.setStep(5);
      setCurrentSession(client, next);
      expect(client.getQueryData(authKeys.me)).toEqual(next);
      expect(client.getQueryCache().getAll().map((q) => q.queryKey)).toEqual([authKeys.me]);
      expect(useBookingStore.getState()).toEqual(useBookingStore.getInitialState());
      expect(useAuthStore.getState().sessionVersion).toBe(1);
    },
  );
});
