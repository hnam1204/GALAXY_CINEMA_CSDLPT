const KEY_PREFIX = 'cv_seat_hold:';

export function clearStoredHolds() {
  if (typeof window === 'undefined') return;
  try {
    for (const key of Object.keys(window.sessionStorage)) {
      if (key.startsWith(KEY_PREFIX)) window.sessionStorage.removeItem(key);
    }
  } catch {
    // Browsers may disable session storage.
  }
}

export interface StoredSeatHold {
  holdToken: string;
  expiresAt: string;
}

export function parseUtcExpiresAt(expiresAt?: string | null): number | null {
  if (!expiresAt) return null;
  const normalized = expiresAt.includes('T') ? expiresAt : `${expiresAt.replace(' ', 'T')}Z`;
  const ms = Date.parse(normalized);
  return Number.isFinite(ms) ? ms : null;
}

export function saveShowtimeHold(showtimeId: string, holdToken: string, expiresAt: string): void {
  if (!showtimeId || !holdToken || !expiresAt || typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(`${KEY_PREFIX}${showtimeId}`, JSON.stringify({ holdToken, expiresAt }));
  } catch {
    // ignore storage quota errors
  }
}

export function loadShowtimeHold(showtimeId: string): StoredSeatHold | null {
  if (!showtimeId || typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(`${KEY_PREFIX}${showtimeId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSeatHold>;
    if (typeof parsed.holdToken !== 'string' || typeof parsed.expiresAt !== 'string') return null;
    const ms = parseUtcExpiresAt(parsed.expiresAt);
    if (!ms || ms <= Date.now()) {
      window.sessionStorage.removeItem(`${KEY_PREFIX}${showtimeId}`);
      return null;
    }
    return { holdToken: parsed.holdToken, expiresAt: parsed.expiresAt };
  } catch {
    return null;
  }
}

export function clearShowtimeHold(showtimeId: string): void {
  if (!showtimeId || typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(`${KEY_PREFIX}${showtimeId}`);
  } catch {
    // ignore storage errors
  }
}
