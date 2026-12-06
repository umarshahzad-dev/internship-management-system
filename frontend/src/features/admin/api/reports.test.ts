import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  downloadHistoricalReport,
  exportAdminReport,
  fetchHistoricalTerms,
  fetchReportDepartments,
  fetchReportSummary,
} from './reports'

describe('admin reports API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the current summary', async () => {
    const summary = { totalApplications: 4, pendingApplications: 2, completedApplications: 2 }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: summary } as never)

    await expect(fetchReportSummary()).resolves.toBe(summary)
    expect(get).toHaveBeenCalledWith('/reports/summary')
  })

  it('fetches departments and keeps the existing paginated response unwrapping', async () => {
    const departments = [{ id: 'department-1', name: 'Engineering' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: departments } } as never)

    await expect(fetchReportDepartments()).resolves.toEqual(departments)
    expect(get).toHaveBeenCalledWith('/departments')
  })

  it('fetches historical terms', async () => {
    const terms = [{ id: 'term-1', name: '2025', totalApplications: 3, archivedAt: '2025-09-01' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: terms } as never)

    await expect(fetchHistoricalTerms()).resolves.toBe(terms)
    expect(get).toHaveBeenCalledWith('/admin/historical-terms')
  })

  it('exports a report with the existing filters and blob response type', async () => {
    const blob = new Blob(['report'])
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: blob } as never)
    const params = { type: 'internships', format: 'csv', departmentId: 'department-1' }

    await expect(exportAdminReport(params)).resolves.toBe(blob)
    expect(get).toHaveBeenCalledWith('/reports/export', { params, responseType: 'blob' })
  })

  it('downloads the selected historical report as a blob', async () => {
    const blob = new Blob(['historical report'])
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: blob } as never)

    await expect(downloadHistoricalReport('term-1')).resolves.toBe(blob)
    expect(get).toHaveBeenCalledWith('/admin/reports/historical/term-1', {
      responseType: 'blob',
    })
  })
})
