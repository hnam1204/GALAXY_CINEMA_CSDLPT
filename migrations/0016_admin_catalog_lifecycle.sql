-- Migration 0016: Admin catalog lifecycle (movies.is_featured, movies.status='ended', cinemas.is_active, indexes)

PRAGMA defer_foreign_keys = ON;

CREATE TABLE movies_v2 (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  age TEXT NOT NULL,
  rate REAL NOT NULL DEFAULT 0,
  total_votes INTEGER NOT NULL DEFAULT 0,
  duration INTEGER NOT NULL DEFAULT 0,
  start_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('showing', 'comingSoon', 'ended')),
  is_imax INTEGER NOT NULL DEFAULT 0,
  is_featured INTEGER NOT NULL DEFAULT 0,
  image_portrait TEXT NOT NULL,
  image_landscape TEXT NOT NULL,
  trailer TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '',
  producers_json TEXT NOT NULL DEFAULT '[]',
  directors_json TEXT NOT NULL DEFAULT '[]',
  actors_json TEXT NOT NULL DEFAULT '[]',
  categories_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO movies_v2 (
  id, slug, name, age, rate, total_votes, duration, start_date, status, is_imax, is_featured,
  image_portrait, image_landscape, trailer, description, country,
  producers_json, directors_json, actors_json, categories_json, created_at
)
SELECT
  id, slug, name, age, rate, total_votes, duration, start_date, status, is_imax, 0,
  image_portrait, image_landscape, trailer, description, country,
  producers_json, directors_json, actors_json, categories_json, created_at
FROM movies;

DROP TABLE movies;
ALTER TABLE movies_v2 RENAME TO movies;

ALTER TABLE cinemas ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;

CREATE INDEX IF NOT EXISTS idx_movies_status ON movies(status);
CREATE INDEX IF NOT EXISTS idx_movies_status_featured ON movies(status, is_featured DESC, start_date DESC);
CREATE INDEX IF NOT EXISTS idx_showtimes_room_status_date ON showtimes(room_id, status, show_date, show_time);
