import 'reflect-metadata';
import { createHash } from 'node:crypto';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { loadEnv } from '@memora/config';
import { InMemoryRepository } from '@memora/database';
import { InMemoryStorage } from '@memora/ai';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module';
import { FirebaseTokenVerifier } from '../src/auth/firebase-verifier';
import { InlineQueue } from '../src/infra';
import { ErrorFilter } from '../src/error.filter';

describe('Firebase -> API -> capture ownership (local keys/storage)', () => {
  let app: INestApplication;
  let keys: Awaited<ReturnType<typeof generateKeyPair>>;
  const storage = new InMemoryStorage();
  beforeAll(async () => {
    keys = await generateKeyPair('RS256');
    const env = loadEnv({ NODE_ENV: 'test', AUTH_PROVIDER: 'firebase', FIREBASE_PROJECT_ID: 'memora-test' });
    const repo = new InMemoryRepository();
    const verifier = new FirebaseTokenVerifier('memora-test', createLocalJWKSet({ keys: [{ ...await exportJWK(keys.publicKey), kid: 'firebase-test', alg: 'RS256' }] }));
    const module = await Test.createTestingModule({ imports: [AppModule.register({ env, repo, storage, verifier, queue: new InlineQueue(repo, storage), probes: {} })] }).compile();
    app = module.createNestApplication();
    app.useGlobalFilters(new ErrorFilter());
    await app.init();
  });
  afterAll(async () => { await app?.close(); });
  async function token(uid: string, project = 'memora-test') {
    const now = Math.floor(Date.now() / 1000);
    return new SignJWT({ auth_time: now }).setProtectedHeader({ alg: 'RS256', kid: 'firebase-test' }).setSubject(uid)
      .setIssuer(`https://securetoken.google.com/${project}`).setAudience(project).setIssuedAt(now).setExpirationTime(now + 3600).sign(keys.privateKey);
  }
  it('accepts the configured project and rejects tokens from another project', async () => {
    const server = app.getHttpServer();
    const response = await request(server).get('/v1/me').set('Authorization', `Bearer ${await token('alice')}`).expect(200);
    expect(response.body.userId).toBe('firebase:memora-test:alice');
    await request(server).get('/v1/me').set('Authorization', `Bearer ${await token('alice', 'another-project')}`).expect(401);
  });
  it('does not let the body or another Firebase account own the recording', async () => {
    const server = app.getHttpServer();
    const alice = `Bearer ${await token('alice')}`;
    const bob = `Bearer ${await token('bob')}`;
    const response = await request(server).post('/v1/captures').set('Authorization', alice)
      .send({ source: 'audio_session', consentAcknowledged: true, consentPolicyVersion: '2026-10.f1', userId: 'bob' }).expect(201);
    const id: string = response.body.id;
    await request(server).get(`/v1/captures/${id}`).set('Authorization', alice).expect(200);
    await request(server).get(`/v1/captures/${id}`).set('Authorization', bob).expect(404);
    const body = { mime: 'audio/m4a', sizeBytes: 100, checksumSha256: 'a'.repeat(64) };
    await request(server).post(`/v1/captures/${id}/upload-url`).set('Authorization', bob).send(body).expect(404);
    const signed = await request(server).post(`/v1/captures/${id}/upload-url`).set('Authorization', alice).send(body).expect(201);
    expect(signed.body.objectKey).toBe(`users/firebase%3Amemora-test%3Aalice/captures/${id}/audio`);
  });
  it('processes, queries and deletes Firebase-owned data without exposing it to another account', async () => {
    const server = app.getHttpServer();
    const alice = `Bearer ${await token('flow-alice')}`;
    const bob = `Bearer ${await token('flow-bob')}`;
    const created = await request(server).post('/v1/captures').set('Authorization', alice)
      .send({ source: 'audio_session', consentAcknowledged: true, consentPolicyVersion: '2026-10.f1' }).expect(201);
    const id: string = created.body.id;
    const bytes = Buffer.from('A Ana recomendou o filme Central do Brasil.');
    const upload = await request(server).post(`/v1/captures/${id}/upload-url`).set('Authorization', alice)
      .send({ mime: 'audio/m4a', sizeBytes: bytes.length, checksumSha256: createHash('sha256').update(bytes).digest('hex') }).expect(201);
    storage.objects.set(upload.body.objectKey, bytes);
    await request(server).post(`/v1/captures/${id}/complete`).set('Authorization', bob).send({}).expect(404);
    const done = await request(server).post(`/v1/captures/${id}/complete`).set('Authorization', alice).send({}).expect(202);
    expect(done.body.status).toBe('ready');
    const memories = await request(server).get('/v1/memories').set('Authorization', alice).expect(200);
    expect(memories.body.length).toBeGreaterThan(0);
    expect((await request(server).get('/v1/memories').set('Authorization', bob).expect(200)).body).toEqual([]);
    const query = { question: 'Qual filme a Ana recomendou?' };
    const answer = await request(server).post('/v1/assistant/messages').set('Authorization', alice).send(query).expect(201);
    expect(answer.body.answer).toContain('Central do Brasil');
    expect(answer.body.citations[0].sessionId).toBe(id);
    const other = await request(server).post('/v1/assistant/messages').set('Authorization', bob).send(query).expect(201);
    expect(other.body.insufficientEvidence).toBe(true);
    await request(server).delete(`/v1/captures/${id}`).set('Authorization', bob).expect(404);
    await request(server).delete(`/v1/captures/${id}`).set('Authorization', alice).expect(204);
    expect(storage.objects.has(upload.body.objectKey)).toBe(false);
    expect((await request(server).get('/v1/memories').set('Authorization', alice).expect(200)).body).toEqual([]);
  });
});
