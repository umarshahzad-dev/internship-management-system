import * as os from 'node:os';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveLocalStoragePath } from './local-file-storage-path';

describe('resolveLocalStoragePath', () => {
  const root = path.join(os.tmpdir(), 'imas-uploads');

  it('resolves the root and paths inside the root', () => {
    expect(resolveLocalStoragePath(root, root)).toBe(path.resolve(root));
    expect(resolveLocalStoragePath(root, path.join(root, 'documents', 'file.pdf')))
      .toBe(path.resolve(root, 'documents', 'file.pdf'));
  });

  it('rejects parent traversal and sibling paths sharing the root prefix', () => {
    expect(() => resolveLocalStoragePath(root, path.resolve(root, '..', 'secret.pdf')))
      .toThrow('FILE_ACCESS_DENIED');
    expect(() => resolveLocalStoragePath(root, `${path.resolve(root)}-other/file.pdf`))
      .toThrow('FILE_ACCESS_DENIED');
  });
});
