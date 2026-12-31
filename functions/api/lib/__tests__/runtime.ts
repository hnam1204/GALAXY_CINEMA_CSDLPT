import { timingSafeEqual } from 'node:crypto';

// Workers exposes this method on SubtleCrypto. Node's native equivalent lives in node:crypto.
if (!crypto.subtle.timingSafeEqual) {
  Object.defineProperty(crypto.subtle, 'timingSafeEqual', { value: timingSafeEqual, configurable: true });
}
