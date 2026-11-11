import { describe, expect, it } from 'vitest'
import { getAdminOperationRequiredFields, validateTurkishIdentityNumber } from './admin-operations-validation'

describe('Admin operations form validation', () => {
  it('keeps role and modal dependent required field order', () => {
    expect(getAdminOperationRequiredFields('users', 'ADMIN', 'create')).toEqual([
      'firstName', 'lastName', 'email',
    ])
    expect(getAdminOperationRequiredFields('users', 'ACADEMIC', 'create')).toEqual([
      'firstName', 'lastName', 'email', 'departmentId',
    ])
    expect(getAdminOperationRequiredFields('users', 'STUDENT', 'create')).toEqual([
      'firstName', 'lastName', 'email', 'departmentId', 'studentNumber', 'tcKimlik',
    ])
    expect(getAdminOperationRequiredFields('users', 'STUDENT', 'edit')).toEqual([
      'firstName', 'lastName', 'email', 'departmentId', 'studentNumber',
    ])
    expect(getAdminOperationRequiredFields('departments', 'ADMIN', null)).toEqual([
      'name', 'facultyName',
    ])
  })

  it('retains Turkish identity number format and checksum errors', () => {
    expect(validateTurkishIdentityNumber('10000000146')).toBeNull()
    expect(validateTurkishIdentityNumber('01234567890')).toBe('Geçersiz T.C. Kimlik No (11 haneli olmalıdır)')
    expect(validateTurkishIdentityNumber('10000000147')).toBe(
      'Geçersiz T.C. Kimlik Numarası (Algoritma doğrulaması başarısız)',
    )
    expect(validateTurkishIdentityNumber(' 10000000146 ')).toBeNull()
  })
})
