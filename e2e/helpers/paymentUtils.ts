import { origin } from './target';

export async function sendSepayWebhook(params: {
  txId: number;
  bookingCode: string;
  amount: number;
  secret: string;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const res = await fetch(`${origin}/api/webhooks/sepay`, {
    method: 'POST', redirect: 'error',
    headers: { 'Content-Type': 'application/json', Authorization: `Apikey ${params.secret}` },
    body: JSON.stringify({
      id: params.txId,
      gateway: 'VCB',
      transactionDate: new Date().toISOString(),
      content: `Thanh toan ${params.bookingCode}`,
      transferType: 'in',
      transferAmount: params.amount,
      referenceCode: `FT${params.txId}`,
    }),
  });
  const body = (await res.json()) as Record<string, unknown>;
  return { status: res.status, body };
}
