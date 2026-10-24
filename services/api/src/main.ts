import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { loadEnv } from '@memora/config';
import { InMemoryRepository, PostgresRepository, type MemoraRepository } from '@memora/database';
import { Redis } from 'ioredis';
import { Pool } from 'pg';
import { AppModule } from './app.module';
import { JoseTokenVerifier } from './auth/verifier';
import type { Probes } from './controllers';
import { ErrorFilter } from './error.filter';
import { S3Storage } from '@memora/ai';
import { BullJobQueue, InlineQueue, type JobQueue } from './infra';

async function bootstrap(): Promise<void> {
  const env = loadEnv();
  const probes: Probes = {};
  let repo: MemoraRepository;
  if (env.DATABASE_URL) {
    const pool = new Pool({ connectionString: env.DATABASE_URL });
    repo = new PostgresRepository(pool);
    probes.database = async () => (await pool.query('SELECT 1')).rowCount === 1;
  } else {
    if (env.NODE_ENV === 'production') throw new Error('DATABASE_URL obrigatório em produção');
    repo = new InMemoryRepository();
  }
  const storage = env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY ? new S3Storage(env) : null;
  let queue: JobQueue;
  if (env.REDIS_URL) {
    queue = new BullJobQueue(env.REDIS_URL);
    const redis = new Redis(env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 });
    probes.redis = async () => (await redis.ping()) === 'PONG';
  } else {
    if (!storage) throw new Error('sem REDIS_URL, a fila inline exige storage S3 configurado');
    queue = new InlineQueue(repo, storage);
  }

  const app = await NestFactory.create(
    AppModule.register({ env, repo, queue, storage, verifier: new JoseTokenVerifier(env), probes }),
    { logger: ['error', 'warn', 'log'] },
  );
  app.useGlobalFilters(new ErrorFilter());
  app.enableShutdownHooks();
  await app.listen(env.API_PORT);
  console.warn(`api listening on :${env.API_PORT} (queue=${queue.kind}, storage=${storage ? 's3' : 'none'})`);
}
bootstrap().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : 'bootstrap failed');
  process.exit(1);
});
