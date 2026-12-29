import { describe, expect, it } from 'vitest';
import { generateSessionToken, hashPassword, sha256Hex, verifyPassword } from '../crypto';

describe('Web Crypto Auth Helpers', () => {
  it('hashes and verifies a valid password', async () => {
    const hash = await hashPassword('Galaxy@2026');
    expect(hash.startsWith('pbkdf2$100000$')).toBe(true);
    expect(await verifyPassword('Galaxy@2026', hash)).toBe(true);
  });

  it('rejects a wrong password or malformed hash', async () => {
    const hash = await hashPassword('SecretPass123');
    expect(await verifyPassword('WrongPass123', hash)).toBe(false);
    expect(await verifyPassword('SecretPass123', 'invalid-hash')).toBe(false);
  });

  it('produces unique salts for identical passwords', async () => {
    const h1 = await hashPassword('SamePassword1');
    const h2 = await hashPassword('SamePassword1');
    expect(h1).not.toBe(h2);
    expect(await verifyPassword('SamePassword1', h1)).toBe(true);
    expect(await verifyPassword('SamePassword1', h2)).toBe(true);
  });

  it('computes deterministic sha256Hex and random base64url session tokens', async () => {
    const digest = await sha256Hex('hello');
    expect(digest).toBe('2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824');

    const t1 = generateSessionToken();
    const t2 = generateSessionToken();
    expect(t1).not.toBe(t2);
    expect(t1).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });
});
