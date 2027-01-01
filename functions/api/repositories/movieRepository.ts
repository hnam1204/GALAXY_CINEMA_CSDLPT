import { parseJsonArray, queryAll, queryFirst } from '../lib/db';

export interface MovieSummaryRecord {
  id: string;
  name: string;
  slug: string;
  age: string;
  rate: number;
  imagePortrait: string;
  trailer: string;
  startDate: string;
  status: 'showing' | 'comingSoon';
  isImax: boolean;
}

export interface MovieDetailRecord extends MovieSummaryRecord {
  duration: number;
  imageLandscape: string;
  totalVotes: number;
  description: string;
  country: string;
  producers: string[];
  directors: Array<{ name: string; avatar: string }>;
  actors: Array<{ name: string; avatar: string }>;
  categories: string[];
}

interface MovieRow {
  id: string;
  name: string;
  slug: string;
  age: string;
  rate: number;
  image_portrait: string;
  trailer: string;
  start_date: string;
  status: 'showing' | 'comingSoon';
  is_imax: number;
  duration: number;
  image_landscape: string;
  total_votes: number;
  description: string;
  country: string;
  producers_json: string;
  directors_json: string;
  actors_json: string;
  categories_json: string;
}

function mapSummary(row: MovieRow): MovieSummaryRecord {
  return {
    id: row.id, name: row.name, slug: row.slug, age: row.age, rate: row.rate,
    imagePortrait: row.image_portrait, trailer: row.trailer, startDate: row.start_date,
    status: row.status, isImax: row.is_imax === 1,
  };
}

function mapDetail(row: MovieRow): MovieDetailRecord {
  return {
    ...mapSummary(row), duration: row.duration, imageLandscape: row.image_landscape,
    totalVotes: row.total_votes, description: row.description, country: row.country,
    producers: parseJsonArray<string>(row.producers_json),
    directors: parseJsonArray<{ name: string; avatar: string }>(row.directors_json),
    actors: parseJsonArray<{ name: string; avatar: string }>(row.actors_json),
    categories: parseJsonArray<string>(row.categories_json),
  };
}

const movieColumns = 'id, name, slug, age, rate, image_portrait, trailer, start_date, status, is_imax, duration, image_landscape, total_votes, description, country, producers_json, directors_json, actors_json, categories_json';

export async function listMovies(db: D1Database, tab: string | undefined): Promise<MovieSummaryRecord[]> {
  const filter = tab === 'imax' ? 'WHERE is_ended = 0 AND is_imax = 1' : tab === 'comingSoon' ? "WHERE is_ended = 0 AND status = 'comingSoon'" : "WHERE is_ended = 0 AND status = 'showing'";
  const rows = await queryAll<MovieRow>(db, `SELECT ${movieColumns} FROM movies ${filter} ORDER BY is_featured DESC, start_date DESC, name`);
  return rows.map(mapSummary);
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}

export async function searchMovies(db: D1Database, query: string): Promise<MovieSummaryRecord[]> {
  const needle = normalizeSearch(query);
  if (!needle) return [];
  const rows = await queryAll<MovieRow>(
    db,
    `SELECT ${movieColumns} FROM movies WHERE is_ended = 0
     ORDER BY CASE WHEN status = 'showing' THEN 0 ELSE 1 END, is_featured DESC, start_date DESC, name`,
  );
  return rows
    .filter((row) => {
      const directors = parseJsonArray<{ name: string }>(row.directors_json).map((d) => d.name).join(' ');
      const actors = parseJsonArray<{ name: string }>(row.actors_json).map((a) => a.name).join(' ');
      const categories = parseJsonArray<string>(row.categories_json).join(' ');
      const haystack = normalizeSearch(`${row.name} ${row.slug} ${directors} ${actors} ${categories}`);
      return haystack.includes(needle);
    })
    .slice(0, 20)
    .map(mapSummary);
}

export async function findMovieBySlug(db: D1Database, slug: string): Promise<MovieDetailRecord | null> {
  const row = await queryFirst<MovieRow>(db, `SELECT ${movieColumns} FROM movies WHERE slug = ?1 AND is_ended = 0`, slug);
  return row ? mapDetail(row) : null;
}
