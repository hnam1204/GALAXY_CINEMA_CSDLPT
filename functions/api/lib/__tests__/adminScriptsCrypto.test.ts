import { expect, it } from 'vitest';
import { hashPasswordForD1 } from '../../../../scripts/create-admin.mjs';
import { verifyPassword } from '../crypto';

it('hashes passwords in create-admin.mjs identically to backend PBKDF2 verifyPassword', async () => {
  const hash = hashPasswordForD1('AdminPass123!');
  expect(hash).toMatch(/^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
  expect(await verifyPassword('AdminPass123!', hash)).toBe(true);
  expect(await verifyPassword('WrongPass123!', hash)).toBe(false);
});
