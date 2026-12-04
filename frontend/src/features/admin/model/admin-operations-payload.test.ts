import { describe, expect, it } from 'vitest'
import {
  buildAdminDepartmentPayload,
  buildAdminUserCreatePayload,
  buildAdminUserUpdatePayload,
} from './admin-operations-payload'

describe('admin operation payload builders', () => {
  it('preserves create payload fields and current role-specific empty values', () => {
    expect(
      buildAdminUserCreatePayload(
        {
          email: 'student@example.test',
          role: 'STUDENT',
          firstName: 'Ada',
          lastName: 'Yılmaz',
          studentNumber: '',
          departmentId: '',
          tcKimlik: ' 12345678910 ',
        },
        'STUDENT',
      ),
    ).toEqual({
      email: 'student@example.test',
      role: 'STUDENT',
      firstName: 'Ada',
      lastName: 'Yılmaz',
      studentNumber: undefined,
      departmentId: undefined,
      tcKimlik: '12345678910',
    })

    expect(
      buildAdminUserCreatePayload({ email: 'admin@example.test', role: 'ADMIN' }, 'ADMIN'),
    ).toEqual({
      email: 'admin@example.test',
      role: 'ADMIN',
      departmentId: null,
      studentNumber: undefined,
      tcKimlik: undefined,
    })
  })

  it('preserves user update trimming, null values, role, and active default', () => {
    expect(
      buildAdminUserUpdatePayload({
        firstName: ' Ada ',
        lastName: ' Yılmaz ',
        role: 'STUDENT',
        isActive: undefined,
        studentNumber: ' 2026001 ',
        departmentId: '',
      }),
    ).toEqual({
      firstName: 'Ada',
      lastName: 'Yılmaz',
      role: 'STUDENT',
      isActive: true,
      studentNumber: '2026001',
      departmentId: null,
    })

    expect(
      buildAdminUserUpdatePayload({
        firstName: 'Ada',
        lastName: 'Yılmaz',
        role: 'STUDENT',
        tcKimlik: ' 12345678910 ',
        departmentId: 'dept-1',
      }),
    ).toEqual({
      firstName: 'Ada',
      lastName: 'Yılmaz',
      role: 'STUDENT',
      isActive: true,
      studentNumber: null,
      departmentId: 'dept-1',
      tcKimlik: '12345678910',
    })

    expect(
      buildAdminUserUpdatePayload({
        firstName: 'Ada',
        lastName: 'Yılmaz',
        role: 'ACADEMIC',
        tcKimlik: '   ',
      }),
    ).toEqual({
      firstName: 'Ada',
      lastName: 'Yılmaz',
      role: 'ACADEMIC',
      isActive: true,
      studentNumber: null,
      departmentId: null,
      tcKimlik: null,
    })
  })

  it('preserves department trimming and numeric default values', () => {
    expect(
      buildAdminDepartmentPayload({
        name: ' Bilgisayar Mühendisliği ',
        facultyName: ' Mühendislik ',
        minInternshipDays: 0,
        maxInternshipDays: '45',
      }),
    ).toEqual({
      name: 'Bilgisayar Mühendisliği',
      facultyName: 'Mühendislik',
      minInternshipDays: 20,
      maxInternshipDays: 45,
    })
  })
})
