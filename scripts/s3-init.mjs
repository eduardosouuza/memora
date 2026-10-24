// Cria o bucket local (idempotente) e bloqueia acesso público. Uso: set -a; . ./.env; set +a; pnpm s3:init
import { CreateBucketCommand, HeadBucketCommand, S3Client } from '@aws-sdk/client-s3';

const s3 = new S3Client({
  region: process.env.S3_REGION ?? 'us-east-1',
  endpoint: process.env.S3_ENDPOINT,
  forcePathStyle: true,
  credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY },
});
const Bucket = process.env.S3_BUCKET ?? 'memora-local';
for (let i = 0; i < 15; i++) {
  try {
    await s3.send(new HeadBucketCommand({ Bucket }));
    console.log(`bucket ${Bucket} ok`);
    process.exit(0);
  } catch (e) {
    if (e.name === 'NotFound' || e.$metadata?.httpStatusCode === 404) {
      await s3.send(new CreateBucketCommand({ Bucket }));
      console.log(`bucket ${Bucket} criado`);
      process.exit(0);
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
}
console.error('S3 indisponível');
process.exit(1);
