import type { Hono } from 'hono';
import type { AppEnv } from '../lib/db';
import { success } from '../lib/response';

interface CfGeoProperties {
  city?: string;
  region?: string;
  country?: string;
  latitude?: string | number;
  longitude?: string | number;
}

function parseNum(value: string | number | undefined): number | null {
  if (value === undefined || value === null || value === '') return null;
  const num = typeof value === 'number' ? value : Number.parseFloat(value);
  return Number.isFinite(num) ? num : null;
}

export function registerGeoRoute(app: Hono<AppEnv>): void {
  app.get('/geo', (context) => {
    context.header('Cache-Control', 'private, no-store');
    const url = new URL(context.req.url);
    const isLocalHost = url.hostname === 'localhost' || url.hostname === '127.0.0.1';

    if (isLocalHost) {
      const mockLat = parseNum(url.searchParams.get('mockLat') ?? undefined);
      const mockLng = parseNum(url.searchParams.get('mockLng') ?? undefined);
      const mockCity = url.searchParams.get('mockCity');
      if (mockLat !== null && mockLng !== null) {
        return success(context, {
          source: 'edge' as const,
          city: mockCity || null,
          region: mockCity || null,
          lat: mockLat,
          lng: mockLng,
        });
      }
    }

    const cf = (context.req.raw as Request & { cf?: CfGeoProperties }).cf;
    const lat = parseNum(cf?.latitude);
    const lng = parseNum(cf?.longitude);
    if (lat !== null && lng !== null) {
      return success(context, {
        source: 'edge' as const,
        city: cf?.city ?? null,
        region: cf?.region ?? null,
        lat,
        lng,
      });
    }

    return success(context, {
      source: 'fallback' as const,
      city: null,
      region: null,
      lat: null,
      lng: null,
    });
  });
}
