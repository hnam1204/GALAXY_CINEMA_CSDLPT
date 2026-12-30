import { describe, expect, it } from 'vitest';
import {
  getCheckinWindowStatus,
  isShowtimeBookable,
  parseVnShowtimeUtcMs,
} from '../time';

const showtimeMs = parseVnShowtimeUtcMs('2026-12-30', '20:00');

describe('Vietnamese showtime time rules', () => {
  it('allows a showtime with at least 15 minutes remaining', () => {
    expect(isShowtimeBookable('2026-12-30', '20:00', showtimeMs - 20 * 60_000)).toBe(true);
    expect(isShowtimeBookable('2026-12-30', '20:00', showtimeMs - 10 * 60_000)).toBe(false);
    expect(isShowtimeBookable('2026-12-30', '20:00', showtimeMs + 1)).toBe(false);
  });

  it('enforces the check-in window around the showtime', () => {
    expect(getCheckinWindowStatus('2026-12-30', '20:00', showtimeMs - 90 * 60_000)).toBe('TOO_EARLY');
    expect(getCheckinWindowStatus('2026-12-30', '20:00', showtimeMs - 30 * 60_000)).toBe('VALID');
    expect(getCheckinWindowStatus('2026-12-30', '20:00', showtimeMs + 15 * 60_000)).toBe('VALID');
    expect(getCheckinWindowStatus('2026-12-30', '20:00', showtimeMs + 45 * 60_000)).toBe('EXPIRED');
  });
});
