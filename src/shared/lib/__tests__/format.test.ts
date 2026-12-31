import { describe, expect, it } from 'vitest';
import { normalizeDisplayName } from '../../../../functions/api/lib/nameNormalizer';
import { formatDisplayName, getAvatarInitials, splitDisplayName } from '../format';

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
