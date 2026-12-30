export async function sendSepayWebhook(params: {
  txId: number;
  bookingCode: string;
  amount: number;
  secret: string;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const res = await fetch('http://127.0.0.1:8788/api/webhooks/sepay', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Apikey ${params.secret}` },
    body: JSON.stringify({
      id: params.txId,
      gateway: 'VCB',
      transactionDate: new Date().toISOString(),
      accountNumber: '1029384756',
      content: `Thanh toan ${params.bookingCode}`,
      transferType: 'in',
      transferAmount: params.amount,
      referenceCode: `FT${params.txId}`,
    }),
  });
  const body = (await res.json()) as Record<string, unknown>;
  return { status: res.status, body };
}
