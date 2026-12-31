import { useEffect, useRef, useState } from 'react';
import { parseUtcExpiresAt } from './holdStorage';

interface UseSeatHoldTimerOptions {
  enabled: boolean;
  expiresAt?: string | null;
  onExpire: () => void;
}

export function useSeatHoldTimer({ enabled, expiresAt, onExpire }: UseSeatHoldTimerOptions) {
  const [remainingSeconds, setRemainingSeconds] = useState(() => {
    const ms = parseUtcExpiresAt(expiresAt);
    return enabled && ms ? Math.max(0, Math.floor((ms - Date.now()) / 1000)) : 0;
  });
  const expiredRef = useRef(false);

  useEffect(() => {
    const serverMs = parseUtcExpiresAt(expiresAt);
    if (!enabled || !serverMs) {
      expiredRef.current = false;
      setRemainingSeconds(0);
      return;
    }

    expiredRef.current = false;
    let timerId = 0;

    const update = () => {
      const next = Math.max(0, Math.floor((serverMs - Date.now()) / 1000));
      setRemainingSeconds(next);
      if (next <= 0 && !expiredRef.current) {
        expiredRef.current = true;
        if (timerId) window.clearInterval(timerId);
        onExpire();
      }
    };

    update();
    if (!expiredRef.current) {
      timerId = window.setInterval(update, 1000);
    }
    return () => {
      if (timerId) window.clearInterval(timerId);
    };
  }, [enabled, expiresAt, onExpire]);

  return {
    remainingSeconds,
    isExpired: enabled && remainingSeconds === 0,
    formattedTime: `${String(Math.floor(remainingSeconds / 60)).padStart(2, '0')}:${String(remainingSeconds % 60).padStart(2, '0')}`,
  };
}
