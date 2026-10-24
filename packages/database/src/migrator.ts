import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ClientBase } from 'pg';
type Client = Pick<ClientBase, 'query'>;

export const MIGRATIONS_DIR = join(__dirname, '..', 'migrations');

export function listMigrations(dir = MIGRATIONS_DIR): string[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.up.sql'))
    .map((f) => f.replace(/\.up\.sql$/, ''))
    .sort();
}

/** Aplica migrações pendentes em transação, registrando em schema_migrations. */
export async function migrateUp(client: Client, dir = MIGRATIONS_DIR): Promise<string[]> {
  await client.query(
    'CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())',
  );
  const done = new Set(
    (await client.query<{ name: string }>('SELECT name FROM schema_migrations')).rows.map((r) => r.name),
  );
  const applied: string[] = [];
  for (const name of listMigrations(dir)) {
    if (done.has(name)) continue;
    await client.query('BEGIN');
    try {
      await client.query(readFileSync(join(dir, `${name}.up.sql`), 'utf8'));
      await client.query('INSERT INTO schema_migrations(name) VALUES ($1)', [name]);
      await client.query('COMMIT');
      applied.push(name);
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    }
  }
  return applied;
}

/** Reverte a última migração aplicada. */
export async function migrateDown(client: Client, dir = MIGRATIONS_DIR): Promise<string | null> {
  const r = await client.query<{ name: string }>(
    'SELECT name FROM schema_migrations ORDER BY name DESC LIMIT 1',
  );
  const name = r.rows[0]?.name;
  if (!name) return null;
  await client.query('BEGIN');
  try {
    await client.query(readFileSync(join(dir, `${name}.down.sql`), 'utf8'));
    await client.query('DELETE FROM schema_migrations WHERE name = $1', [name]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  }
  return name;
}
