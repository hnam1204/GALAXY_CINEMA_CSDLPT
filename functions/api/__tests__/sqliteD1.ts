import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';

class Statement {
  constructor(private sql: DatabaseSync, private source: string, private args: SQLInputValue[] = []) {}
  bind(...args: SQLInputValue[]) {
    if (args.length > 100) throw new Error('D1 parameter limit exceeded');
    return new Statement(this.sql, this.source, args);
  }
  first() {
    return this.sql.prepare(this.source).get(...this.args) ?? null;
  }
  all() {
    return { results: this.sql.prepare(this.source).all(...this.args) };
  }
  run() {
    return { meta: this.sql.prepare(this.source).run(...this.args) };
  }
}

// Real SQLite constraints and rollback. This implements just the D1 calls used by the API.
export function sqliteD1(sql: DatabaseSync, skipMigrations = false) {
  if (!skipMigrations) {
    for (const name of readdirSync('migrations').filter((file) => file.endsWith('.sql')).sort()) {
      sql.exec(readFileSync('migrations/' + name, 'utf8'));
    }
  }
  return {
    prepare: (source: string) => new Statement(sql, source),
    async batch(statements: Statement[]) {
      sql.exec('BEGIN');
      try {
        const results = statements.map((s) => s.run());
        sql.exec('COMMIT');
        return results;
      } catch (error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    },
  } as unknown as D1Database;
}
