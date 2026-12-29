import { useEffect, useRef, useState } from 'react';

const HOLD_DURATION_SECONDS = 480;

interface UseSeatHoldTimerOptions {
  enabled: boolean;
  expiresAt?: string | null;
  onExpire: () => void;
}

function parseServerExpiresAt(expiresAt?: string | null): number | null {
  if (!expiresAt) return null;
  const normalized = expiresAt.includes('T') ? expiresAt : `${expiresAt.replace(' ', 'T')}Z`;
  const ms = Date.parse(normalized);
  return Number.isFinite(ms) ? ms : null;
}

export function useSeatHoldTimer({ enabled, expiresAt, onExpire }: UseSeatHoldTimerOptions) {
  const [remainingSeconds, setRemainingSeconds] = useState(HOLD_DURATION_SECONDS);
  const fallbackTargetRef = useRef<number | null>(null);
  const expiredRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      fallbackTargetRef.current = null;
      expiredRef.current = false;
      setRemainingSeconds(HOLD_DURATION_SECONDS);
      return;
    }

    const serverMs = parseServerExpiresAt(expiresAt);
    if (!serverMs && !fallbackTargetRef.current) {
      fallbackTargetRef.current = Date.now() + HOLD_DURATION_SECONDS * 1000;
    }
    expiredRef.current = false;

    const update = () => {
      const target = serverMs ?? fallbackTargetRef.current ?? Date.now();
      const next = Math.max(0, Math.floor((target - Date.now()) / 1000));
      setRemainingSeconds(next);
      if (next === 0 && !expiredRef.current) {
        expiredRef.current = true;
        onExpire();
      }
    };

    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [enabled, expiresAt, onExpire]);

  return {
    remainingSeconds,
    isExpired: remainingSeconds === 0,
    formattedTime: `${String(Math.floor(remainingSeconds / 60)).padStart(2, '0')}:${String(remainingSeconds % 60).padStart(2, '0')}`,
  };
}
