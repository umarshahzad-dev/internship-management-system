import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { Readable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MinioFileStorageService } from './minio-file-storage.service';

function createService(client: Record<string, ReturnType<typeof vi.fn>>) {
  const service = new MinioFileStorageService();
  Object.defineProperty(service, 'client', { value: client });
  return service;
}

describe('MinioFileStorageService', () => {
  const originalAccessKey = process.env.MINIO_ACCESS_KEY;
  const originalSecretKey = process.env.MINIO_SECRET_KEY;

  beforeEach(() => {
    process.env.MINIO_ACCESS_KEY = 'test-access-key';
    process.env.MINIO_SECRET_KEY = 'test-secret-key';
  });

  afterEach(() => {
    if (originalAccessKey === undefined) delete process.env.MINIO_ACCESS_KEY;
    else process.env.MINIO_ACCESS_KEY = originalAccessKey;

    if (originalSecretKey === undefined) delete process.env.MINIO_SECRET_KEY;
    else process.env.MINIO_SECRET_KEY = originalSecretKey;
  });

  it('fails fast when MINIO_ACCESS_KEY or MINIO_SECRET_KEY is missing', () => {
    delete process.env.MINIO_ACCESS_KEY;
    expect(() => new MinioFileStorageService()).toThrow(
      'MINIO_ACCESS_KEY and MINIO_SECRET_KEY',
    );

    process.env.MINIO_ACCESS_KEY = 'test-access-key';
    delete process.env.MINIO_SECRET_KEY;
    expect(() => new MinioFileStorageService()).toThrow(
      'MINIO_ACCESS_KEY and MINIO_SECRET_KEY',
    );
  });

  it('returns the concatenated MinIO object stream', async () => {
    const client = {
      getObject: vi.fn().mockResolvedValue(Readable.from([Buffer.from('first'), Buffer.from('second')])),
    };
    const service = createService(client);

    await expect(service.get('internships/report.pdf')).resolves.toEqual(Buffer.from('firstsecond'));
    expect(client.getObject).toHaveBeenCalledWith(expect.any(String), 'internships/report.pdf');
  });

  it('throws NOT_FOUND without returning a placeholder PDF when MinIO object key is missing', async () => {
    const notFoundError = Object.assign(new Error('The specified key does not exist.'), {
      code: 'NoSuchKey',
    });
    const client = { getObject: vi.fn().mockRejectedValue(notFoundError) };
    const service = createService(client);

    await expect(service.get('internships/missing.pdf')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('rethrows MinIO errors without falling back to local disk reads', async () => {
    const error = new Error('MinIO unavailable');
    const client = { getObject: vi.fn().mockRejectedValue(error) };
    const service = createService(client);
    const temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'imas-minio-no-fallback-'));
    const localFilePath = path.join(temporaryDirectory, 'stored-file.pdf');

    try {
      await fs.writeFile(localFilePath, Buffer.from('%PDF-1.4\nlocal'));
      await expect(service.get(localFilePath)).rejects.toBe(error);
    } finally {
      await fs.rm(temporaryDirectory, { recursive: true, force: true });
    }
  });

  it('normalizes leading slashes when deleting objects (F13-013)', async () => {
    const client = { removeObject: vi.fn().mockResolvedValue(undefined) };
    const service = createService(client);

    await service.delete('/documents/sample.pdf');
    expect(client.removeObject).toHaveBeenCalledWith(expect.any(String), 'documents/sample.pdf');
  });
});
