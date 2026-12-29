import { describe, expect, it } from 'vitest';
import { signTicketQr, verifyTicketQr } from '../qrSigner';

describe('qrSigner', () => {
  const secret = 'super-secret-galaxy-key';
  const payload = {
    bookingCode: 'GLX849201',
    showtimeId: 'st-001',
    seats: ['E5', 'E6'],
    issuedAt: 1798550000000,
  };

  it('signs and verifies a valid ticket QR token', async () => {
    const token = await signTicketQr(payload, secret);
    expect(token.split('.')).toHaveLength(2);
    const verified = await verifyTicketQr(token, secret);
    expect(verified).toEqual(payload);
  });

  it('rejects tampered payload or wrong secret', async () => {
    const token = await signTicketQr(payload, secret);
    const [encoded, sig] = token.split('.');
    const tampered = `${encoded}A.${sig}`;
    expect(await verifyTicketQr(tampered, secret)).toBeNull();
    expect(await verifyTicketQr(token, 'wrong-secret')).toBeNull();
    expect(await verifyTicketQr('not-a-token', secret)).toBeNull();
  });
});
