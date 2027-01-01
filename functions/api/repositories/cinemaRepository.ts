import { queryAll } from '../lib/db';

export interface CinemaRecord {
  id: string;
  name: string;
  slug: string;
  address: string;
  phone: string;
  region: string;
  lat: number | null;
  lng: number | null;
}

export interface CinemaGroupRecord {
  region: string;
  cinemas: CinemaRecord[];
}

export async function listCinemaGroups(db: D1Database): Promise<CinemaGroupRecord[]> {
  const rows = await queryAll<CinemaRecord>(
    db,
    'SELECT id, name, slug, address, phone, region, lat, lng FROM cinemas WHERE is_active = 1 ORDER BY region, name',
  );
  const groups = new Map<string, CinemaRecord[]>();
  for (const row of rows) {
    const existing = groups.get(row.region) ?? [];
    existing.push(row);
    groups.set(row.region, existing);
  }
  return [...groups.entries()].map(([region, cinemas]) => ({ region, cinemas }));
}
