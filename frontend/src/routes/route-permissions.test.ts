import { describe, expect, it } from 'vitest'

import { getVisibleNavigationItems } from './route-permissions'

describe('getVisibleNavigationItems', () => {
  it('preserves student navigation order and hides application when an internship is active', () => {
    const allItems = getVisibleNavigationItems('STUDENT')
    const activeItems = getVisibleNavigationItems('STUDENT', true)

    expect(allItems.map(({ href }) => href)).toEqual([
      '/student/dashboard',
      '/student/internships',
      '/student/apply',
      '/student/calendar',
      '/student/resources',
      '/student/companies',
      '/student/profile',
    ])
    expect(activeItems.map(({ href }) => href)).toEqual([
      '/student/dashboard',
      '/student/internships',
      '/student/calendar',
      '/student/resources',
      '/student/companies',
      '/student/profile',
    ])
  })

  it.each([
    [
      'ACADEMIC',
      [
        '/academic/dashboard',
        '/academic/applications',
        '/academic/evaluations',
        '/academic/students',
        '/academic/document-types',
        '/academic/resources',
        '/academic/announcements',
        '/academic/companies',
        '/academic/archive',
        '/academic/profile',
        '/calendar',
      ],
    ],
    [
      'ADMINISTRATIVE',
      [
        '/admin-staff/dashboard',
        '/admin-staff/sgk-queue',
        '/admin-staff/internships',
        '/admin-staff/companies',
        '/admin-staff/announcements',
        '/profile',
      ],
    ],
    [
      'ADMIN',
      [
        '/dashboard',
        '/calendar',
        '/profile',
        '/companies',
        '/users',
        '/departments',
        '/system-configs',
        '/admin/reports',
        '/announcements',
      ],
    ],
  ] as const)('preserves %s navigation permissions and order', (role, expectedHrefs) => {
    expect(getVisibleNavigationItems(role).map(({ href }) => href)).toEqual(expectedHrefs)
  })
})
