import { describe, expect, it } from 'vitest';
import { calculateDistanceKm, formatDistanceKm, sortCinemasByDistance } from '../geo';

describe('geo helpers', () => {
  it('calculates realistic Haversine distance between HCMC and Hanoi', () => {
    const dist = calculateDistanceKm(10.7769, 106.7009, 21.0285, 105.8542);
    expect(dist).toBeGreaterThan(1100);
    expect(dist).toBeLessThan(1200);
  });

  it('formats distances under 1km in meters and >=1km in km', () => {
    expect(formatDistanceKm(0.85)).toBe('850 m');
    expect(formatDistanceKm(0.123)).toBe('123 m');
    expect(formatDistanceKm(2.34)).toBe('2.3 km');
    expect(formatDistanceKm(15.0)).toBe('15.0 km');
  });

  it('sorts cinemas by nearest first while preserving order of missing coords', () => {
    const list = [
      { id: 'hanoi', lat: 20.9896, lng: 105.7519 },
      { id: 'missing-1', lat: null, lng: null },
      { id: 'hcmc-near', lat: 10.7755, lng: 106.6976 },
      { id: 'missing-2', lat: undefined, lng: undefined },
      { id: 'hcmc-mid', lat: 10.8318, lng: 106.6665 },
    ];
    const sorted = sortCinemasByDistance(list, { lat: 10.7769, lng: 106.7009 });
    expect(sorted.map((c) => c.id)).toEqual([
      'hcmc-near',
      'hcmc-mid',
      'hanoi',
      'missing-1',
      'missing-2',
    ]);
  });
});
