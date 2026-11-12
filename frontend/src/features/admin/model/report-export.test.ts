import { describe, expect, it } from 'vitest'
import { buildAdminReportExportOptions } from './report-export'

describe('buildAdminReportExportOptions', () => {
  it('keeps the consolidated export as XLSX and includes both applicable filters', () => {
    expect(buildAdminReportExportOptions({
      exportType: 'all',
      format: 'csv',
      departmentId: 'department-1',
      status: 'ONGOING',
      userRole: 'ACADEMIC',
    })).toEqual({
      activeFormat: 'xlsx',
      params: {
        type: 'all',
        format: 'xlsx',
        departmentId: 'department-1',
        status: 'ONGOING',
        role: 'ACADEMIC',
      },
    })
  })

  it('includes status only for internship exports and role only for user exports', () => {
    const internships = buildAdminReportExportOptions({
      exportType: 'internships',
      format: 'csv',
      departmentId: '',
      status: 'ONGOING',
      userRole: 'ACADEMIC',
    })
    const users = buildAdminReportExportOptions({
      exportType: 'users',
      format: 'csv',
      departmentId: '',
      status: 'ONGOING',
      userRole: 'ACADEMIC',
    })
    const companies = buildAdminReportExportOptions({
      exportType: 'companies',
      format: 'xlsx',
      departmentId: 'department-1',
      status: 'ONGOING',
      userRole: 'ACADEMIC',
    })

    expect(internships).toEqual({
      activeFormat: 'csv',
      params: { type: 'internships', format: 'csv', status: 'ONGOING' },
    })
    expect(users).toEqual({
      activeFormat: 'csv',
      params: { type: 'users', format: 'csv', role: 'ACADEMIC' },
    })
    expect(companies).toEqual({
      activeFormat: 'xlsx',
      params: { type: 'companies', format: 'xlsx', departmentId: 'department-1' },
    })
  })
})
