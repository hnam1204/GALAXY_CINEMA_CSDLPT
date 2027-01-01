import type { DatabaseSync } from 'node:sqlite';

export function applySchemaCompatSqlite(db: DatabaseSync): string[];
