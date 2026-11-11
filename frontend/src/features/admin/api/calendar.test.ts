import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  deleteCalendarEntry,
  fetchCalendarRows,
  saveCalendarEntry,
} from './calendar'

describe('admin calendar API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches terms with existing table filters', async () => {
    const rows = [{ id: 'term-1', termName: '2032 Güz' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: rows, total: 1 } } as never)

    await expect(fetchCalendarRows({
      tab: 'terms', search: '2032', year: '2032', page: 2, pageSize: 10, sortDir: 'DESC',
    })).resolves.toMatchObject({ items: rows, total: 1 })

    expect(get).toHaveBeenCalledWith('/calendars', {
      params: { search: '2032', year: '2032', page: 2, pageSize: 10, sortDir: 'DESC' },
    })
  })

  it('fetches holidays from the existing endpoint and omits empty filters', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: [] } as never)

    await fetchCalendarRows({
      tab: 'holidays', search: '', year: '', page: 1, pageSize: 20, sortDir: 'ASC',
    })

    expect(get).toHaveBeenCalledWith('/holidays', {
      params: { search: undefined, year: undefined, page: 1, pageSize: 20, sortDir: 'ASC' },
    })
  })

  it('creates a holiday using the existing POST request and payload', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const payload = { holidayDate: '2032-07-15', name: 'Holiday', departmentId: '' }

    await saveCalendarEntry(payload, null, null)

    expect(post).toHaveBeenCalledWith('/holidays', payload)
  })

  it('updates a holiday using its existing PATCH request and payload', async () => {
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)
    const payload = { holidayDate: '2032-07-15', name: 'Holiday', departmentId: 'department-1' }

    await saveCalendarEntry(payload, { id: 'holiday-1' }, null)

    expect(patch).toHaveBeenCalledWith('/holidays/holiday-1', payload)
  })

  it('keeps the existing edit branch even when the selected row has no ID', async () => {
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)
    const payload = { holidayDate: '2032-07-15', name: 'Holiday' }

    await saveCalendarEntry(payload, {}, null)

    expect(patch).toHaveBeenCalledWith('/holidays/undefined', payload)
  })

  it('creates a term using the existing POST request and payload', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const payload = { termName: '2032 Güz' }

    await saveCalendarEntry(payload, null, null)

    expect(post).toHaveBeenCalledWith('/calendars', payload)
  })

  it('updates a term using its existing PATCH request and payload', async () => {
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)
    const payload = { termName: '2032 Güz' }

    await saveCalendarEntry(payload, null, { id: 'term-1' })

    expect(patch).toHaveBeenCalledWith('/calendars/term-1', payload)
  })

  it('deletes the selected term or holiday from its current endpoint', async () => {
    const remove = vi.spyOn(api, 'delete').mockResolvedValue({ data: {} } as never)

    await deleteCalendarEntry('term-1', 'term')
    await deleteCalendarEntry('holiday-1', 'holiday')

    expect(remove).toHaveBeenNthCalledWith(1, '/calendars/term-1')
    expect(remove).toHaveBeenNthCalledWith(2, '/holidays/holiday-1')
  })
})
