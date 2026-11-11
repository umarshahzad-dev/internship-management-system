import { describe, expect, it } from 'vitest';
import { trimRequestStrings } from './trim-request-strings';

describe('trimRequestStrings', () => {
  it('trims strings recursively while preserving password field values', () => {
    const body = {
      name: ' Ada Lovelace ',
      nested: [' first ', { label: ' second ' }],
      password: ' secret ',
      currentPassword: ' current ',
      newPassword: ' new ',
      confirmPassword: ' confirm ',
    };

    const result = trimRequestStrings(body);

    expect(result).toEqual({
      name: 'Ada Lovelace',
      nested: ['first', { label: 'second' }],
      password: ' secret ',
      currentPassword: ' current ',
      newPassword: ' new ',
      confirmPassword: ' confirm ',
    });
    expect(result).toBe(body);
  });

  it('returns a new trimmed array when the request body itself is an array', () => {
    const body = [' first ', ' second '];

    const result = trimRequestStrings(body);

    expect(result).toEqual(['first', 'second']);
    expect(result).not.toBe(body);
    expect(body).toEqual([' first ', ' second ']);
  });

  it('preserves nullish and non-string primitive values', () => {
    expect(trimRequestStrings(null)).toBeNull();
    expect(trimRequestStrings(undefined)).toBeUndefined();
    expect(trimRequestStrings(42)).toBe(42);
    expect(trimRequestStrings(false)).toBe(false);
  });
});
