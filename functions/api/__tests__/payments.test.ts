import { expect, it } from 'vitest';
import { insertReceivedTransaction } from '../repositories/paymentRepository';
import { processMatchedSePayPayment, type SePayBooking } from '../services/sepayPaymentService';
import { fixture } from './fixture';

const payment = { id: 101, transferAmount: 110_000, content: 'GLXABC234', transferType: 'in' };
const receipt = { transactionId: '101', amount: payment.transferAmount, content: payment.content, rawPayload: JSON.stringify(payment) };

async function order() {
  const { db, sql, request } = await fixture();
  sql.exec(`
    INSERT INTO vouchers(code,discount_type,value,max_usage,owner_user_id)
    VALUES ('TESTPAY','FIXED',10000,4,'user');
    INSERT INTO bookings(id,booking_code,user_id,showtime_id,subtotal,voucher_code,stars_used,total_amount,payment_method,status,expires_at)
    VALUES ('b','GLXABC234','user','show',130000,'TESTPAY',20,100000,'sepay','PENDING',datetime('now','+8 minutes'));
    INSERT INTO booking_seats(id,booking_id,showtime_id,seat_code,seat_type,price)
    VALUES ('seat','b','show','A1','NORMAL',130000);`);
  const pay = (id = payment.id, transferAmount = payment.transferAmount) =>
    request('/webhooks/sepay', undefined, { ...payment, id, transferAmount });
  const resolve = (markRefunded: boolean) => {
    const tx = sql.prepare("SELECT id FROM payment_transactions WHERE sepay_tx_id='101'").get();
    return request(`/admin/payment-alerts/${tx?.id}/resolve`, 'admin', { note: 'Đã đối chiếu', markRefunded });
  };
  const row = (query: string) => sql.prepare(query).get();
  const voucher = () => row("SELECT used_count FROM vouchers WHERE code='TESTPAY'")?.used_count;
  const ledger = () => sql.prepare("SELECT type,delta FROM stars_ledger WHERE booking_id='b' ORDER BY type").all();
  return { db, sql, request, pay, resolve, row, ledger, voucher };
}

const blocked = ["expires_at=datetime('now','-1 second')", "status='CANCELLED'", 'stars_used=500'];
it.each(blocked)('A1 rejects a stale settlement after %s', async (mutation) => {
  const { db, sql, row, ledger, voucher } = await order();
  const booking = await db.prepare("SELECT * FROM bookings WHERE id='b'").first<SePayBooking>();
  const tx = await insertReceivedTransaction(db, receipt);
  if (!booking || !tx) throw new Error('Missing test booking or payment receipt');
  sql.exec(`UPDATE bookings SET ${mutation} WHERE id='b'`);
  await processMatchedSePayPayment(db, booking, tx, payment.transferAmount, crypto.randomUUID());
  expect(row('SELECT status FROM payment_transactions')?.status).toBe('LATE_PAYMENT_NEEDS_REFUND');
  expect(voucher()).toBe(0);
  expect(ledger()).toHaveLength(0);
});

it('A1 issues one ticket, one voucher use and one pair of ledger entries under competing deliveries', async () => {
  const { sql, pay, row, ledger, voucher } = await order();
  const responses = await Promise.all([pay(), pay(), pay(102)]);
  for (const response of responses) expect(response.status).toBe(200);
  expect(voucher()).toBe(1);
  expect(ledger()).toEqual([{ type: 'EARN', delta: 3 }, { type: 'REDEEM', delta: -20 }]);
  expect(sql.prepare('SELECT status FROM payment_transactions ORDER BY status').all()).toEqual([
    { status: 'LATE_PAYMENT_NEEDS_REFUND' }, { status: 'OVERPAID_MATCHED' },
  ]);
  expect(row(`SELECT p.status FROM bookings b JOIN payment_transactions p ON b.paid_transaction_id = p.id
    WHERE b.paid_at IS NOT NULL AND b.qr_token IS NOT NULL AND b.status='PAID'`)?.status).toBe('OVERPAID_MATCHED');
});

it.each(['used_count=max_usage', "owner_user_id='staff'"])('A1 rechecks voucher eligibility after %s', async (mutation) => {
  const { pay, sql, ledger, row } = await order();
  sql.exec(`UPDATE vouchers SET ${mutation} WHERE code='TESTPAY'`);
  expect((await pay()).status).toBe(200);
  expect(row('SELECT status FROM payment_transactions')?.status).toBe('LATE_PAYMENT_NEEDS_REFUND');
  expect(ledger()).toHaveLength(0);
});

it('A2 rolls back partial settlement, reports a stalled receipt and resumes only the same transfer', async () => {
  const { sql, row, pay, request, voucher, ledger } = await order();
  sql.exec("CREATE TEMP TRIGGER fail BEFORE INSERT ON stars_ledger BEGIN SELECT RAISE(ABORT,'test failure'); END");
  expect((await pay()).status).toBe(500);
  expect(voucher()).toBe(0);
  expect(ledger()).toHaveLength(0);
  expect(row('SELECT status FROM bookings')?.status).toBe('PENDING');
  expect(await (await request('/admin/payment-alerts', 'admin')).json()).toMatchObject({ data: [] });
  sql.exec("DROP TRIGGER fail; UPDATE payment_transactions SET created_at=datetime('now','-3 minutes'), updated_at=datetime('now')");
  const alerts = await request('/admin/payment-alerts', 'admin');
  expect(await alerts.json()).toMatchObject({ data: [{ status: 'RECEIVED', attemptCount: 1 }] });
  expect((await pay(101, 120_000)).status).toBe(409);
  expect((await pay()).status).toBe(200);
  expect(await (await pay()).json()).toMatchObject({ success: true, duplicate: true });
  expect(row('SELECT status,attempt_count FROM payment_transactions')).toEqual({ status: 'OVERPAID_MATCHED', attempt_count: 2 });
  expect(voucher()).toBe(1);
  expect(ledger()).toHaveLength(2);
  const body = await (await request('/admin/payment-alerts', 'staff')).text();
  expect(body).toContain('OVERPAID_MATCHED');
  expect(body).not.toMatch(/amount|transferContent/i);
});

it('A4 cancels an unchecked paid ticket once, snapshots seats and reverses EARN in its original period', async () => {
  const { pay, resolve, sql, row } = await order();
  expect((await pay()).status).toBe(200);
  sql.exec("UPDATE stars_ledger SET expires_at='2025-12-31 17:00:00' WHERE booking_id='b' AND type='EARN'");
  const results = await Promise.all([resolve(true), resolve(true)]);
  expect(results.map((response) => response.status).sort()).toEqual([200, 409]);
  expect(await results.find((r) => r.ok)?.json()).toMatchObject({ data: { refunded: true } });
  expect(await results.find((r) => !r.ok)?.json()).toMatchObject({ error: { code: 'PAYMENT_ALERT_ALREADY_RESOLVED' } });
  expect(row('SELECT status,seat_snapshot,qr_token FROM bookings')).toEqual({ status: 'REFUNDED', seat_snapshot: '["A1"]', qr_token: null });
  expect(row('SELECT COUNT(*) n FROM booking_seats')?.n).toBe(0);
  expect(row("SELECT delta,expires_at FROM stars_ledger WHERE type='REFUND'")).toEqual({ delta: -3, expires_at: '2025-12-31 17:00:00' });
});

it.each([true, false])('A4 closing without a ticket refund preserves the valid ticket (checked in = %s)', async (checkedIn) => {
  const { pay, resolve, sql, row, ledger } = await order();
  expect((await pay()).status).toBe(200);
  if (checkedIn) {
    sql.exec("UPDATE bookings SET checked_in_at=datetime('now') WHERE id='b'");
    expect(await (await resolve(true)).json()).toMatchObject({ error: { code: 'PAYMENT_ALERT_NOT_REFUNDABLE' } });
  }
  expect(await (await resolve(false)).json()).toMatchObject({ data: { refunded: false } });
  expect((await resolve(true)).status).toBe(409);
  expect(row('SELECT status FROM bookings')?.status).toBe('PAID');
  expect(row('SELECT COUNT(*) n FROM booking_seats')?.n).toBe(1);
  expect(ledger()).toHaveLength(2);
});

it('A4 resolves an underpayment without refunding the ticket', async () => {
  const { pay, resolve, row } = await order();
  expect((await pay(101, 90_000)).status).toBe(200);
  expect(row('SELECT status FROM payment_transactions')?.status).toBe('UNDERPAID');
  expect((await resolve(true)).status).toBe(409);
  expect(await (await resolve(false)).json()).toMatchObject({ data: { refunded: false } });
  expect(row('SELECT status FROM bookings')?.status).toBe('PENDING');
});
