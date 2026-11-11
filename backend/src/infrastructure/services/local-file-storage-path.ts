import * as path from 'path';

export function resolveLocalStoragePath(baseDir: string, filePath: string): string {
  const root = path.resolve(baseDir);
  const candidate = path.resolve(filePath);
  if (candidate !== root && !candidate.startsWith(`${root}${path.sep}`)) {
    throw new Error('FILE_ACCESS_DENIED');
  }
  return candidate;
}
