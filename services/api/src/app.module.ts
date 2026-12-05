import { type DynamicModule, Module } from '@nestjs/common';
import type { Env } from '@memora/config';
import { PostgresHybridSearch, type MemoraRepository } from '@memora/database';
import { AuthGuard } from './auth/auth.guard';
import type { TokenVerifier } from './auth/verifier';
import { HealthController, type Probes, V1Controller } from './controllers';
import type { ObjectStorage } from '@memora/ai';
import type { JobQueue } from './infra';
import { ENV, PROBES, QUEUE, REPO, SEARCH, STORAGE, VERIFIER } from './tokens';

export interface AppDeps {
  env: Env;
  repo: MemoraRepository;
  queue: JobQueue;
  storage: ObjectStorage | null;
  verifier: TokenVerifier;
  probes: Probes;
  search?: PostgresHybridSearch | null;
}

@Module({})
export class AppModule {
  static register(d: AppDeps): DynamicModule {
    return {
      module: AppModule,
      controllers: [HealthController, V1Controller],
      providers: [
        AuthGuard,
        { provide: ENV, useValue: d.env },
        { provide: REPO, useValue: d.repo },
        { provide: QUEUE, useValue: d.queue },
        { provide: STORAGE, useValue: d.storage },
        { provide: VERIFIER, useValue: d.verifier },
        { provide: PROBES, useValue: d.probes },
        { provide: SEARCH, useValue: d.search ?? null },
      ],
    };
  }
}
