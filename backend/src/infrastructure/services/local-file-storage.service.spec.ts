import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LocalFileStorageService } from './local-file-storage.service';

describe('LocalFileStorageService', () => {
  let baseDir: string;
  let service: LocalFileStorageService;

  beforeEach(async () => {
    baseDir = await fs.mkdtemp(path.join(os.tmpdir(), 'imas-local-storage-'));
    service = new LocalFileStorageService();
    Object.defineProperty(service, 'baseDir', { value: baseDir });
  });

  afterEach(async () => {
    await fs.rm(baseDir, { recursive: true, force: true });
  });

  it('saves, reads, and deletes a file under the configured base directory', async () => {
    const contents = Buffer.from('characterized local file');

    const savedPath = await service.save(contents, 'documents', 'sample.pdf');

    expect(savedPath).toBe(path.join(baseDir, 'documents', 'sample.pdf'));
    await expect(service.get(savedPath)).resolves.toEqual(contents);

    await service.delete(savedPath);
    await expect(fs.access(savedPath)).rejects.toThrow();
  });

  it('rejects reads outside the configured base directory', async () => {
    const outsidePath = path.join(path.dirname(baseDir), 'outside.pdf');

    await expect(service.get(outsidePath)).rejects.toThrow('FILE_ACCESS_DENIED');
  });

  it('keeps delete best-effort when the file does not exist', async () => {
    const missingPath = path.join(baseDir, 'missing.pdf');

    await expect(service.delete(missingPath)).resolves.toBeUndefined();
  });
});
