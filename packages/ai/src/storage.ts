import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { Env } from '@memora/config';

export interface ObjectStorage {
  presignPut(key: string, mime: string, sizeBytes: number): Promise<string>;
  head(key: string): Promise<{ sizeBytes: number } | null>;
  getObject(key: string): Promise<Uint8Array>;
  deleteObject(key: string): Promise<void>;
}

export class S3Storage implements ObjectStorage {
  private readonly s3: S3Client;
  constructor(private readonly env: Env) {
    if (!env.S3_ACCESS_KEY_ID || !env.S3_SECRET_ACCESS_KEY) throw new Error('S3 sem credenciais');
    this.s3 = new S3Client({
      region: env.S3_REGION,
      endpoint: env.S3_ENDPOINT,
      forcePathStyle: true,
      // Evita checksum CRC32 calculado sobre corpo vazio em URLs pré-assinadas.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
      credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY },
    });
  }
  /** URL curta (5 min), limitada a chave, content-type e tamanho. Checksum é verificado no worker. */
  async presignPut(key: string, mime: string, sizeBytes: number) {
    const cmd = new PutObjectCommand({
      Bucket: this.env.S3_BUCKET,
      Key: key,
      ContentType: mime,
      ContentLength: sizeBytes,
    });
    return getSignedUrl(this.s3, cmd, { expiresIn: 300 });
  }
  async head(key: string) {
    try {
      const r = await this.s3.send(new HeadObjectCommand({ Bucket: this.env.S3_BUCKET, Key: key }));
      return { sizeBytes: r.ContentLength ?? -1 };
    } catch (e) {
      if ((e as { name?: string }).name === 'NotFound') return null;
      throw e;
    }
  }
  async getObject(key: string) {
    const r = await this.s3.send(new GetObjectCommand({ Bucket: this.env.S3_BUCKET, Key: key }));
    if (!r.Body) throw new Error('empty object');
    return r.Body.transformToByteArray();
  }
  async deleteObject(key: string) {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.env.S3_BUCKET, Key: key }));
  }
}

/** Implementação em memória para testes (não usada em runtime). */
export class InMemoryStorage implements ObjectStorage {
  readonly objects = new Map<string, Uint8Array>();
  async presignPut(key: string) {
    return `memory://upload/${encodeURIComponent(key)}`;
  }
  async head(key: string) {
    const o = this.objects.get(key);
    return o ? { sizeBytes: o.byteLength } : null;
  }
  async getObject(key: string) {
    const o = this.objects.get(key);
    if (!o) throw new Error('not found');
    return o;
  }
  async deleteObject(key: string) {
    this.objects.delete(key);
  }
}
