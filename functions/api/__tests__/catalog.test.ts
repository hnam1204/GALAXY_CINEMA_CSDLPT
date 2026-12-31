import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { ApiError } from '@/shared/api/httpClient';
import { ERROR_CATALOG } from '@/shared/feedback/errorCatalog';
import { mapApiErrorToFeedback } from '@/shared/feedback/errorMapper';

it('B9 handles the 62 audited backend errors and all new response codes in Vietnamese', () => {
  const codes = new Set<string>();
  for (const file of readdirSync('functions/api', { recursive: true, encoding: 'utf8' })) {
    if (!file.endsWith('.ts') || file.includes('__tests__')) continue;
    const source = readFileSync('functions/api/' + file, 'utf8');
    for (const match of source.matchAll(/new ApiError\(\s*\d+,\s*['"]([A-Z_]+)['"]/g)) codes.add(match[1]);
    // assertSeatCodesExist supplies a default and an optional override.
    for (const match of source.matchAll(/(?:code = |assertSeatCodesExist\([^\n]+, )'(INVALID_SEAT(?:_CODE)?)'/g)) codes.add(match[1]);
  }
  expect([...codes].filter((code) => !code.startsWith('PAYMENT_ALERT_') || code === 'PAYMENT_ALERT_NOT_FOUND').length).toBeGreaterThanOrEqual(62);
  expect(codes.size).toBeGreaterThanOrEqual(69);
  const raw = 'Invalid input: expected string, received undefined SQLITE_ERROR';
  for (const code of codes) {
    expect(Object.hasOwn(ERROR_CATALOG, code), code).toBe(true);
    const mapped = mapApiErrorToFeedback(new ApiError(400, raw, code));
    expect(mapped.message).toMatch(/[^\x00-\x7f]/);
    expect(mapped.message).not.toMatch(/Invalid input|SQLITE_/);
  }
  for (const error of [new Error(raw), new ApiError(500, raw, 'FUTURE_CODE')]) {
    expect(mapApiErrorToFeedback(error).message).not.toContain(raw);
  }
});
