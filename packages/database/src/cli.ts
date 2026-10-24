import { Client } from 'pg';
import { migrateDown, migrateUp } from './migrator';

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL não definido');
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    if (process.argv[2] === 'down') console.warn('reverted:', await migrateDown(client));
    else console.warn('applied:', await migrateUp(client));
  } finally {
    await client.end();
  }
}
main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : 'migration failed');
  process.exit(1);
});
