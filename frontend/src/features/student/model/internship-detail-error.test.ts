import { describe, expect, it } from 'vitest'
import { getInternshipDetailErrorMessage } from './internship-detail-error'

describe('getInternshipDetailErrorMessage', () => {
  it('prefers a nested API error message', () => {
    expect(getInternshipDetailErrorMessage({
      response: { data: { error: { message: 'Nested message' }, message: 'Response message' } },
      message: 'Request message',
    })).toBe('Nested message')
  })

  it('falls back to the response message and then the request message', () => {
    expect(getInternshipDetailErrorMessage({ response: { data: { message: 'Response message' } }, message: 'Request message' }))
      .toBe('Response message')
    expect(getInternshipDetailErrorMessage({ message: 'Request message' })).toBe('Request message')
  })

  it('returns undefined when no message exists so the page can use its existing fallback', () => {
    expect(getInternshipDetailErrorMessage({})).toBeUndefined()
    expect(getInternshipDetailErrorMessage(undefined)).toBeUndefined()
  })
})
