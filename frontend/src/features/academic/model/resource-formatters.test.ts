import { describe, expect, it } from 'vitest'
import { formatBytes } from './resource-formatters'

describe('academic resource file size formatting', () => {
  it.each([
    [0, '0 B'],
    [1, '1 B'],
    [1023, '1023 B'],
    [1024, '1 KB'],
    [1536, '1.5 KB'],
    [1048576, '1 MB'],
    [1073741824, '1 GB'],
  ])('formats %i bytes as %s', (size, expected) => {
    expect(formatBytes(size)).toBe(expected)
  })
})
