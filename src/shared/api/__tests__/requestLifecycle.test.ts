import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient, requestEnvelope } from '@/shared/api/httpClient';
import { cancelSessionRequests } from '@/shared/api/requestLifecycle';

afterEach(() => {
  cancelSessionRequests();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function stallFetch() {
  const fetcher = vi.fn((_input: RequestInfo | URL, init: RequestInit) => new Promise<Response>((_, reject) => {
    init.signal?.addEventListener('abort', () => reject(init.signal?.reason));
  }));
  vi.stubGlobal('fetch', fetcher);
  return fetcher;
}

describe('HTTP lifecycle', () => {
  it('aborts a delayed booking write after the deadline without a second POST', async () => {
    vi.useFakeTimers();
    const fetcher = stallFetch();
    const result = httpClient('/api/bookings', { method: 'POST', json: {} });
    const check = expect(result).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    await vi.advanceTimersByTimeAsync(15_000);
    await check;
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('cancels active requests on session change and leaves new requests alone', async () => {
    const fetcher = stallFetch();
    const previous = httpClient('/api/admin/stats');
    cancelSessionRequests();
    await expect(previous).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    fetcher.mockResolvedValueOnce(Response.json({ data: [], error: null, meta: { page: 1, limit: 30, total: 0 } }));
    await expect(requestEnvelope('/api/member/tickets')).resolves.toEqual({
      data: [], meta: { page: 1, limit: 30, total: 0 },
    });
  });

  it('honors TanStack Query cancellation', async () => {
    stallFetch();
    const controller = new AbortController();
    const result = httpClient('/api/cinemas', { signal: controller.signal });
    controller.abort();
    await expect(result).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});
