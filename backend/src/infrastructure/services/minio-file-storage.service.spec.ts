import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { Readable } from 'node:stream';
import { describe, expect, it, vi } from 'vitest';
import { MinioFileStorageService } from './minio-file-storage.service';

const placeholderPdf =
  '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj 3 0 obj<</Type/Page/MediaBox[0 0 595 842]/Parent 2 0 R/Resources<<>>>>endobj\nxref\n0 4\n0000000000 65535 f\n0000000010 00000 n\n0000000053 00000 n\n0000000102 00000 n\ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n178\n%%EOF\n';

function createService(client: Record<string, ReturnType<typeof vi.fn>>) {
  const service = new MinioFileStorageService();
  Object.defineProperty(service, 'client', { value: client });
  return service;
}

describe('MinioFileStorageService', () => {
  it('returns the concatenated MinIO object stream', async () => {
    const client = {
      getObject: vi.fn().mockResolvedValue(Readable.from([Buffer.from('first'), Buffer.from('second')])),
    };
    const service = createService(client);

    await expect(service.get('internships/report.pdf')).resolves.toEqual(Buffer.from('firstsecond'));
    expect(client.getObject).toHaveBeenCalledWith(expect.any(String), 'internships/report.pdf');
  });

  it('returns the existing fixed placeholder PDF when MinIO and local file reads fail', async () => {
    const client = { getObject: vi.fn().mockRejectedValue(new Error('MinIO unavailable')) };
    const service = createService(client);
    const missingPdfPath = `imas-missing-${crypto.randomUUID()}.pdf`;

    await expect(service.get(missingPdfPath)).resolves.toEqual(Buffer.from(placeholderPdf));
  });

  it('returns the local file when the MinIO read fails and the path exists locally', async () => {
    const client = { getObject: vi.fn().mockRejectedValue(new Error('MinIO unavailable')) };
    const service = createService(client);
    const temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'imas-minio-fallback-'));
    const localFilePath = path.join(temporaryDirectory, 'stored-file.bin');
    const contents = Buffer.from('existing local fallback');

    try {
      await fs.writeFile(localFilePath, contents);

      await expect(service.get(localFilePath)).resolves.toEqual(contents);
    } finally {
      await fs.rm(temporaryDirectory, { recursive: true, force: true });
    }
  });

  it('rethrows the MinIO error for a missing non-PDF local fallback', async () => {
    const error = new Error('MinIO unavailable');
    const client = { getObject: vi.fn().mockRejectedValue(error) };
    const service = createService(client);
    const missingFilePath = `imas-missing-${crypto.randomUUID()}.bin`;

    await expect(service.get(missingFilePath)).rejects.toBe(error);
  });
});
