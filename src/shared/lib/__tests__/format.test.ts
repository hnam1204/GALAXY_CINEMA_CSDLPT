import { describe, expect, it } from 'vitest';
import { normalizeDisplayName } from '../../../../functions/api/lib/nameNormalizer';
import { formatDisplayName, formatTicketSeats, getAvatarInitials, sortSeatsNatural, splitDisplayName } from '../format';

describe('ticket seat history', () => {
  it('sorts codes naturally without mutating the source array', () => {
    const input = ['B1', 'A10', 'A2'];
    expect(sortSeatsNatural(input)).toEqual(['A2', 'A10', 'B1']);
    expect(input).toEqual(['B1', 'A10', 'A2']);
  });

  it.each(['CANCELLED', 'EXPIRED', 'REFUNDED'])('labels the historical seats of a %s ticket', (status) => {
    expect(formatTicketSeats(['A12', 'A3'], status)).toBe('A3, A12 · Đã nhả ghế');
    expect(formatTicketSeats([], status)).toBe('Đã nhả ghế');
  });
});

describe('displayName & avatar helpers', () => {
  it('splits joined Vietnamese camelCase words and collapses spaces', () => {
    expect(normalizeDisplayName('  Nguyễn  HảiNam ')).toBe('Nguyễn Hải Nam');
    expect(normalizeDisplayName('TrầnMinh')).toBe('Trần Minh');
    expect(formatDisplayName('Nguyễn HảiNam')).toBe('Nguyễn Hải Nam');
  });

  it('splits lastAndMiddle and firstName cleanly', () => {
    expect(splitDisplayName('Nguyễn HảiNam')).toEqual({
      lastAndMiddle: 'Nguyễn Hải',
      firstName: 'Nam',
    });
    expect(splitDisplayName('An')).toEqual({ lastAndMiddle: '', firstName: 'An' });
  });

  it('computes 2-letter avatar initials', () => {
    expect(getAvatarInitials('Nguyễn HảiNam')).toBe('HN');
    expect(getAvatarInitials('Trần Minh')).toBe('TM');
    expect(getAvatarInitials('An')).toBe('AN');
  });
});
