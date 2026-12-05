import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { listMigrations, migrateDown, migrateUp } from './migrator';

describe('listMigrations', () => {
  it('encontra migrações ordenadas com par down', () => {
    expect(listMigrations()).toEqual(['0001_init', '0002_user_scoping_media_consent', '0003_data_model_alignment', '0004_hybrid_search', '0005_account_flows']);
  });
});

const url = process.env.DATABASE_URL;
describe.skipIf(!url)('migrações em PostgreSQL real (integração)', () => {
  const client = new Client({ connectionString: url });
  beforeAll(async () => {
    await client.connect();
    while (await migrateDown(client).catch(() => null));
  });
  afterAll(async () => {
    await client.end();
  });
  it('up -> down -> up é reproduzível e pgvector existe', async () => {
    expect(await migrateUp(client)).toEqual(['0001_init', '0002_user_scoping_media_consent', '0003_data_model_alignment', '0004_hybrid_search', '0005_account_flows']);
    expect(await migrateUp(client)).toEqual([]);
    const ext = await client.query("SELECT 1 FROM pg_extension WHERE extname='vector'");
    expect(ext.rowCount).toBe(1);
    expect(await migrateDown(client)).toBe('0005_account_flows');
    expect(await migrateDown(client)).toBe('0004_hybrid_search');
    expect(await migrateDown(client)).toBe('0003_data_model_alignment');
    expect(await migrateDown(client)).toBe('0002_user_scoping_media_consent');
    expect(await migrateDown(client)).toBe('0001_init');
    expect(await migrateUp(client)).toEqual(['0001_init', '0002_user_scoping_media_consent', '0003_data_model_alignment', '0004_hybrid_search', '0005_account_flows']);
  });
});
