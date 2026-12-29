import { describe, expect, it } from 'vitest';
import { hasOrphanSeat } from '../seatRules';

const rows = ['A'];
const cols = [1, 2, 3, 4, 5, 6];

describe('hasOrphanSeat', () => {
  it('allows a normal selection with no isolated empty segment', () => {
    expect(hasOrphanSeat(rows, cols, [], ['A3'])).toBe(false);
  });

  it('rejects one empty seat at the left edge', () => {
    expect(hasOrphanSeat(rows, cols, [], ['A2', 'A3', 'A4', 'A5', 'A6'])).toBe(true);
  });

  it('rejects one empty seat at the right edge', () => {
    expect(hasOrphanSeat(rows, cols, [], ['A1', 'A2', 'A3', 'A4', 'A5'])).toBe(true);
  });

  it('rejects one empty seat between two selected seats', () => {
    expect(hasOrphanSeat(rows, cols, [], ['A2', 'A4'])).toBe(true);
  });

  it('rejects one empty seat between sold and selected seats', () => {
    expect(hasOrphanSeat(rows, cols, ['A2'], ['A4'])).toBe(true);
  });

  it('allows a Sweetbox pair selected together', () => {
    expect(hasOrphanSeat(rows, cols, [], ['A3', 'A4'])).toBe(false);
  });
});
