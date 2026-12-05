import { loadEnv } from '@memora/config';
import { PROCESS_CAPTURE_QUEUE } from '@memora/contracts';
import { PostgresRepository } from '@memora/database';
import { Worker } from 'bullmq';
import { Pool } from 'pg';
import { S3Storage, createSttProvider } from '@memora/ai';
import { makeHandler } from './handler';

const env = loadEnv();
if (!env.DATABASE_URL || !env.REDIS_URL) {
  console.error('worker requer DATABASE_URL e REDIS_URL');
  process.exit(1);
}
const u = new URL(env.REDIS_URL);
const handle = makeHandler(
  new PostgresRepository(new Pool({ connectionString: env.DATABASE_URL })),
  new S3Storage(env),
  createSttProvider(env),
);
const worker = new Worker(PROCESS_CAPTURE_QUEUE, (job) => handle(job.data), {
  connection: { host: u.hostname, port: Number(u.port || 6379), password: u.password || undefined },
  concurrency: 4,
});
worker.on('completed', (job, r) => console.warn(`job ${job.id} ok`, r));
worker.on('failed', (job, err) => console.error(`job ${job?.id} failed: ${err.name}`));
console.warn(`worker listening on queue ${PROCESS_CAPTURE_QUEUE}`);
