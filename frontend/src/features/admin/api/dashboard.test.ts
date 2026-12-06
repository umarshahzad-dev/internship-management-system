import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { downloadCurrentTermReport, fetchAdminDashboardSummary } from './dashboard'

describe('admin dashboard API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the summary with the currently selected department scope', async () => {
    const summary = { term: null, kpis: {}, warnings: [] }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: summary } as never)

    await expect(fetchAdminDashboardSummary('department-1')).resolves.toBe(summary)
    expect(get).toHaveBeenCalledWith('/admin/dashboard-summary', {
      params: { departmentId: 'department-1' },
    })
  })

  it('omits the dashboard summary department parameter when none is selected', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: {} } as never)

    await fetchAdminDashboardSummary(undefined)

    expect(get).toHaveBeenCalledWith('/admin/dashboard-summary', { params: undefined })
  })

  it('downloads the current-term report as a blob with the selected department scope', async () => {
    const blob = new Blob(['report'])
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: blob } as never)

    await expect(downloadCurrentTermReport('department-1')).resolves.toBe(blob)
    expect(get).toHaveBeenCalledWith('/admin/reports/current-term', {
      responseType: 'blob',
      params: { departmentId: 'department-1' },
    })
  })

  it('omits the report department parameter when none is selected', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: new Blob() } as never)

    await downloadCurrentTermReport('')

    expect(get).toHaveBeenCalledWith('/admin/reports/current-term', {
      responseType: 'blob',
      params: undefined,
    })
  })
})
