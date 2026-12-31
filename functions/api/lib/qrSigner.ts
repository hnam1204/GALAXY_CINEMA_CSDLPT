import { timingSafeEqual } from './crypto';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export interface TicketQrPayload {
  bookingCode: string;
  showtimeId: string;
  seats: string[];
  issuedAt: number;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function toBase64Url(input: string): string {
  const bytes = encoder.encode(input);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(input: string): string | null {
  try {
    const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (input.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return decoder.decode(bytes);
  } catch {
    return null;
  }
}

async function hmacHex(data: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  return bytesToHex(new Uint8Array(sig));
}

export async function signTicketQr(payload: TicketQrPayload, secret: string): Promise<string> {
  const encoded = toBase64Url(JSON.stringify(payload));
  const signature = await hmacHex(encoded, secret);
  return `${encoded}.${signature}`;
}

export async function verifyTicketQr(
  token: string,
  secret: string,
): Promise<TicketQrPayload | null> {
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const expected = await hmacHex(parts[0], secret);
  if (!timingSafeEqual(parts[1], expected)) return null;
  const raw = fromBase64Url(parts[0]);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as TicketQrPayload;
    if (!parsed.bookingCode || !parsed.showtimeId || !Array.isArray(parsed.seats)) return null;
    return parsed;
  } catch {
    return null;
  }
}
