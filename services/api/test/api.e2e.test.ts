import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { loadEnv } from '@memora/config';
import { AssistantAnswer, Capture, HealthResponse } from '@memora/contracts';
import { InMemoryRepository } from '@memora/database';
import { SignJWT } from 'jose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module';
import { JoseTokenVerifier } from '../src/auth/verifier';
import { ErrorFilter } from '../src/error.filter';
import { InlineQueue } from '../src/infra';
import { InMemoryStorage } from '@memora/ai';
import { createHash } from 'node:crypto';

// Segredo gerado em tempo de teste; nunca hardcoded.
const SECRET = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('hex');
const env = loadEnv({
  NODE_ENV: 'test',
  AUTH_ISSUER_URL: 'https://issuer.test',
  AUTH_AUDIENCE: 'memora-api',
  AUTH_DEV_HS256_SECRET: SECRET,
});
const token = (sub: string, opts: { aud?: string; secret?: string; exp?: string } = {}) =>
  new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(sub)
    .setIssuer('https://issuer.test')
    .setAudience(opts.aud ?? 'memora-api')
    .setIssuedAt()
    .setExpirationTime(opts.exp ?? '5m')
    .sign(new TextEncoder().encode(opts.secret ?? SECRET));

describe('API F0 (e2e, in-memory)', () => {
  let app: INestApplication;
  const storage = new InMemoryStorage();
  beforeAll(async () => {
    const repo = new InMemoryRepository();
    const mod = await Test.createTestingModule({
      imports: [
        AppModule.register({
          env,
          repo,
          queue: new InlineQueue(repo, storage),
          storage,
          verifier: new JoseTokenVerifier(env),
          probes: {},
        }),
      ],
    }).compile();
    app = mod.createNestApplication();
    app.useGlobalFilters(new ErrorFilter());
    await app.init();
  });
  afterAll(() => app.close());

  it('healthcheck público', async () => {
    const r = await request(app.getHttpServer()).get('/v1/health').expect(200);
    expect(HealthResponse.parse(r.body).status).toBe('ok');
  });

  it('rejeita sem token, token com segredo errado, audience errada e expirado', async () => {
    const s = app.getHttpServer();
    await request(s).get('/v1/me').expect(401);
    await request(s).get('/v1/me').set('Authorization', `Bearer ${await token('a', { secret: 'y'.repeat(40) })}`).expect(401);
    await request(s).get('/v1/me').set('Authorization', `Bearer ${await token('a', { aud: 'other' })}`).expect(401);
    await request(s).get('/v1/me').set('Authorization', `Bearer ${await token('a', { exp: '-1m' })}`).expect(401);
    const r = await request(s).get('/v1/me').set('Authorization', `Bearer ${await token('alice')}`).expect(200);
    expect(r.body.userId).toBe('alice');
  });

  it('fatia vertical: captura -> upload-url -> transcrição mock -> memória -> consulta com fonte', async () => {
    const s = app.getHttpServer();
    const A = `Bearer ${await token('alice')}`;
    const B = `Bearer ${await token('bob')}`;

    await request(s).post('/v1/captures').set('Authorization', A).send({ source: 'audio_session' }).expect(400);
    const created = await request(s)
      .post('/v1/captures')
      .set('Authorization', A)
      .send({ source: 'audio_session', consentAcknowledged: true, consentPolicyVersion: '2026-10', userId: 'bob' })
      .expect(201);
    const cap = Capture.parse(created.body);

    // "Áudio" mock: bytes UTF-8 interpretados pelo STT mock.
    const bytes = Buffer.from('A Ana recomendou o filme Central do Brasil. Preciso comprar leite amanhã.');
    const sha = createHash('sha256').update(bytes).digest('hex');
    await request(s).post(`/v1/captures/${cap.id}/complete`).set('Authorization', A).send({}).expect(400);
    const up = await request(s)
      .post(`/v1/captures/${cap.id}/upload-url`)
      .set('Authorization', A)
      .send({ mime: 'audio/m4a', sizeBytes: bytes.length, checksumSha256: sha })
      .expect(201);
    expect(up.body.objectKey).toBe(`users/alice/captures/${cap.id}/audio`);
    // complete antes do upload real => 400 upload_missing
    const missing = await request(s).post(`/v1/captures/${cap.id}/complete`).set('Authorization', A).send({}).expect(400);
    expect(missing.body.code).toBe('upload_missing');
    // conteúdo extra no corpo é rejeitado (fila só recebe IDs)
    await request(s).post(`/v1/captures/${cap.id}/complete`).set('Authorization', A).send({ mockTranscript: 'x' }).expect(400);
    storage.objects.set(up.body.objectKey, new Uint8Array(bytes));

    // Bob não enxerga nem processa a captura da Alice
    await request(s).get(`/v1/captures/${cap.id}`).set('Authorization', B).expect(404);
    await request(s).post(`/v1/captures/${cap.id}/complete`).set('Authorization', B).send({}).expect(404);

    const done = await request(s)
      .post(`/v1/captures/${cap.id}/complete`)
      .set('Authorization', A)
      .send({})
      .expect(202);
    expect(done.body.status).toBe('ready');

    const got = Capture.parse((await request(s).get(`/v1/captures/${cap.id}`).set('Authorization', A).expect(200)).body);
    expect(got.segments).toHaveLength(2);

    const ans = AssistantAnswer.parse(
      (await request(s).post('/v1/assistant/messages').set('Authorization', A).send({ question: 'Qual filme a Ana recomendou?' }).expect(201)).body,
    );
    expect(ans.insufficientEvidence).toBe(false);
    expect(ans.citations[0]?.sessionId).toBe(cap.id);
    expect(ans.answer).toContain('Central do Brasil');

    const bobAns = AssistantAnswer.parse(
      (await request(s).post('/v1/assistant/messages').set('Authorization', B).send({ question: 'Qual filme a Ana recomendou?' }).expect(201)).body,
    );
    expect(bobAns.insufficientEvidence).toBe(true);

    await request(s).delete(`/v1/captures/${cap.id}`).set('Authorization', B).expect(404);
    await request(s).delete(`/v1/captures/${cap.id}`).set('Authorization', A).expect(204);
    const after = await request(s).get('/v1/memories').set('Authorization', A).expect(200);
    expect(after.body).toEqual([]);
    expect(storage.objects.has(up.body.objectKey)).toBe(false); // objeto removido do storage
  });

  it('erros seguem formato padrão sem ecoar conteúdo', async () => {
    const r = await request(app.getHttpServer())
      .post('/v1/assistant/messages')
      .set('Authorization', `Bearer ${await token('alice')}`)
      .send({ question: '' })
      .expect(400);
    expect(r.body.code).toBe('validation_error');
    expect(typeof r.body.requestId).toBe('string');
  });
});
