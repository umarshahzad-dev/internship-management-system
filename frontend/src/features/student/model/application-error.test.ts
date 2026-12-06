import { describe, expect, it } from 'vitest'
import { extractApplicationErrorMessage } from './application-error'

describe('extractApplicationErrorMessage', () => {
  const fallback = 'Başvuru işlemi tamamlanamadı.'

  it('uses the nested API error message before other message fields', () => {
    const error = {
      message: 'transport message',
      response: {
        data: {
          message: 'response message',
          error: { message: 'domain message' },
        },
      },
    }

    expect(extractApplicationErrorMessage(error, fallback)).toBe('domain message')
  })

  it('uses the response message when the nested error message is absent', () => {
    expect(
      extractApplicationErrorMessage(
        { message: 'transport', response: { data: { message: 'response' } } },
        fallback,
      ),
    ).toBe('response')
  })

  it('joins array messages with newlines', () => {
    expect(
      extractApplicationErrorMessage(
        { response: { data: { error: { message: ['first', 2] } } } },
        fallback,
      ),
    ).toBe('first\n2')
  })

  it('preserves non-empty string whitespace and falls back for empty or missing messages', () => {
    expect(extractApplicationErrorMessage({ message: '  keep spaces  ' }, fallback)).toBe(
      '  keep spaces  ',
    )
    expect(extractApplicationErrorMessage({ message: '   ' }, fallback)).toBe(fallback)
    expect(extractApplicationErrorMessage(null, fallback)).toBe(fallback)
  })
})
