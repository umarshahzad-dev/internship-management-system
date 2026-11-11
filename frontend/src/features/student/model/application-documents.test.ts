import { describe, expect, it } from 'vitest'
import { isRequiredApplicationDocument } from './application-documents'

describe('isRequiredApplicationDocument', () => {
  it('keeps the required flag for ordinary document types', () => {
    expect(isRequiredApplicationDocument({ name: 'Transcript', isRequired: true }, true)).toBe(true)
    expect(isRequiredApplicationDocument({ name: 'Transcript', isRequired: false }, false)).toBe(false)
  })

  it('requires Turkish and ASCII unemployment-insurance documents only for paid internships', () => {
    const turkishName = { name: 'işsizlik sigortası belgesi', isRequired: false }
    const uppercaseTurkishName = { name: 'İşsizlik Sigortası Belgesi', isRequired: false }
    const asciiName = { name: 'Issizlik Insurance Form', isRequired: false }

    expect(isRequiredApplicationDocument(turkishName, true)).toBe(true)
    expect(isRequiredApplicationDocument(turkishName, false)).toBe(false)
    expect(isRequiredApplicationDocument(uppercaseTurkishName, true)).toBe(false)
    expect(isRequiredApplicationDocument(asciiName, true)).toBe(true)
    expect(isRequiredApplicationDocument(asciiName, false)).toBe(false)
  })
})
