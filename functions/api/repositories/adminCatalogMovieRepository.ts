import { queryAll } from '../lib/db';
import type { AdminMovieItem } from './adminTypes';

export async function listAdminMovies(db: D1Database): Promise<AdminMovieItem[]> {
  const rows = await queryAll<{
    id: string;
    slug: string;
    name: string;
    age: string;
    duration: number;
    start_date: string;
    status: string;
  }>(db, 'SELECT id, slug, name, age, duration, start_date, status FROM movies ORDER BY created_at DESC');
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    age: row.age,
    duration: row.duration,
    startDate: row.start_date,
    status: row.status,
  }));
}

export interface CreateMovieInput {
  slug: string;
  name: string;
  age: string;
  duration: number;
  startDate: string;
  status: 'showing' | 'comingSoon';
  imagePortrait: string;
  imageLandscape: string;
  description: string;
}

export async function createAdminMovie(db: D1Database, input: CreateMovieInput): Promise<{ id: string; slug: string }> {
  const id = crypto.randomUUID();
  await db.prepare(
    `INSERT INTO movies (id, slug, name, age, duration, start_date, status, image_portrait, image_landscape, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(
    id, input.slug, input.name, input.age, input.duration, input.startDate, input.status,
    input.imagePortrait, input.imageLandscape, input.description,
  ).run();
  return { id, slug: input.slug };
}
