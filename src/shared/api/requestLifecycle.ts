const inFlight = new Set<AbortController>();
const REQUEST_TIMEOUT_MS = 15_000;

export function cancelSessionRequests() {
  for (const controller of inFlight) controller.abort();
  inFlight.clear();
}

export async function fetchJson(input: RequestInfo | URL, init: RequestInit) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (init.signal?.aborted) abort();
  init.signal?.addEventListener('abort', abort, { once: true });
  inFlight.add(controller);
  const timer = setTimeout(abort, REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(input, { ...init, signal: controller.signal });
    const payload: unknown = await response.json().catch(() => null);
    controller.signal.throwIfAborted();
    return { response, payload };
  } finally {
    clearTimeout(timer);
    inFlight.delete(controller);
    init.signal?.removeEventListener('abort', abort);
  }
}
