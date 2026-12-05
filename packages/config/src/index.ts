import { z } from 'zod';

const optionalUrl = z.preprocess((v) => (v === '' ? undefined : v), z.string().url().optional());
const optionalStr = z.preprocess((v) => (v === '' ? undefined : v), z.string().optional());

export const EnvSchema = z
  .object({
    // Default seguro: sem NODE_ENV explícito, assume produção (proíbe auth de dev).
    NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
    API_PORT: z.coerce.number().int().default(3000),
    CORS_ORIGINS: z.string().default('').transform((value) => value.split(',').map((origin) => origin.trim()).filter(Boolean)).pipe(z.array(z.string().url())),
    DATABASE_URL: optionalStr,
    REDIS_URL: optionalStr,
    S3_ENDPOINT: optionalUrl,
    S3_REGION: z.string().default('us-east-1'),
    S3_BUCKET: z.string().default('memora-local'),
    S3_ACCESS_KEY_ID: optionalStr,
    S3_SECRET_ACCESS_KEY: optionalStr,
    AUTH_ISSUER_URL: z.string().url(),
    AUTH_AUDIENCE: z.string().min(1),
    AUTH_PROVIDER: z.enum(['oidc', 'firebase']).default('oidc'),
    FIREBASE_PROJECT_ID: optionalStr.pipe(z.string().regex(/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/).optional()),
    AUTH_JWKS_URL: optionalUrl,
    AUTH_DEV_HS256_SECRET: optionalStr.pipe(z.string().min(32).optional()),
    STT_PROVIDER: z.enum(['mock', 'openai']).default('mock'),
    OPENAI_API_KEY: optionalStr,
    LLM_PROVIDER: z.enum(['mock']).default('mock'),
    EMBEDDING_PROVIDER: z.enum(['mock']).default('mock'),
  })
  .superRefine((env, ctx) => {
    if (env.STT_PROVIDER === 'openai' && !env.OPENAI_API_KEY) ctx.addIssue({ code: 'custom', message: 'STT_PROVIDER=openai exige OPENAI_API_KEY no backend' });
    if (env.AUTH_PROVIDER === 'firebase' && (!env.FIREBASE_PROJECT_ID || env.AUTH_DEV_HS256_SECRET)) {
      ctx.addIssue({ code: 'custom', message: 'Firebase exige FIREBASE_PROJECT_ID e não permite AUTH_DEV_HS256_SECRET' });
    }
    if (!env.AUTH_JWKS_URL && !env.AUTH_DEV_HS256_SECRET) {
      ctx.addIssue({ code: 'custom', message: 'Defina AUTH_JWKS_URL ou AUTH_DEV_HS256_SECRET' });
    }
    if (env.AUTH_DEV_HS256_SECRET && env.NODE_ENV !== 'development' && env.NODE_ENV !== 'test') {
      ctx.addIssue({
        code: 'custom',
        message: 'AUTH_DEV_HS256_SECRET só é permitido com NODE_ENV=development ou test (proibido em produção)',
      });
    }
  });
export type Env = z.infer<typeof EnvSchema>;

/** Valida o ambiente. Mensagens de erro listam apenas nomes de variáveis, nunca valores. */
export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const firebase = source.AUTH_PROVIDER === 'firebase';
  const r = EnvSchema.safeParse(firebase ? {
    ...source,
    AUTH_ISSUER_URL: `https://securetoken.google.com/${source.FIREBASE_PROJECT_ID ?? ''}`,
    AUTH_AUDIENCE: source.FIREBASE_PROJECT_ID ?? '',
    AUTH_JWKS_URL: 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',
  } : source);
  if (!r.success) {
    const issues = r.error.issues.map((i) => `${i.path.join('.') || 'env'}: ${i.message}`);
    throw new Error(`Configuração inválida:\n${issues.join('\n')}`);
  }
  return r.data;
}
