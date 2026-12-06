import * as path from 'path';

export function resolveLocalStoragePath(baseDir: string, filePath: string): string {
  const root = path.resolve(baseDir);
  if (path.isAbsolute(filePath)) {
    const candidate = path.resolve(filePath);
    if (candidate !== root && !candidate.startsWith(`${root}${path.sep}`)) {
      throw new Error('FILE_ACCESS_DENIED');
    }
    return candidate;
  }

  const directCandidate = path.resolve(filePath);
  if (directCandidate === root || directCandidate.startsWith(`${root}${path.sep}`)) {
    return directCandidate;
  }

  const relativeCandidate = path.resolve(root, filePath);
  if (relativeCandidate !== root && !relativeCandidate.startsWith(`${root}${path.sep}`)) {
    throw new Error('FILE_ACCESS_DENIED');
  }
  return relativeCandidate;
}
