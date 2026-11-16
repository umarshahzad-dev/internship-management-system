import { createHash } from 'crypto';

export function hashAuthToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
