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

  it('saves, reads, and deletes a file using canonical relative keys and stays compatible with prefixed paths', async () => {
    const contents = Buffer.from('characterized local file');

    const savedKey = await service.save(contents, 'documents', 'sample.pdf');
    const physicalPath = path.join(baseDir, 'documents', 'sample.pdf');

    expect(savedKey).toBe('documents/sample.pdf');
    await expect(service.get(savedKey)).resolves.toEqual(contents);
    await expect(service.get(physicalPath)).resolves.toEqual(contents);

    await service.delete(savedKey);
    await expect(fs.access(physicalPath)).rejects.toThrow();
  });

  it('rejects reads outside the configured base directory and relative traversal on save', async () => {
    const outsidePath = path.join(path.dirname(baseDir), 'outside.pdf');

    await expect(service.get(outsidePath)).rejects.toThrow('FILE_ACCESS_DENIED');
    await expect(service.save(Buffer.from('x'), '../escape', 'pwn.pdf')).rejects.toThrow('FILE_ACCESS_DENIED');
  });

  it('resolves relative storage keys and maps ENOENT reads to 404 DomainException', async () => {
    await service.save(Buffer.from('relative-ok'), 'documents', 'rel.pdf');
    await expect(service.get('documents/rel.pdf')).resolves.toEqual(Buffer.from('relative-ok'));

    await expect(service.get('documents/missing.pdf')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('keeps delete best-effort when the file does not exist', async () => {
    const missingPath = path.join(baseDir, 'missing.pdf');

    await expect(service.delete(missingPath)).resolves.toBeUndefined();
  });
});
