import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { announcementApi } from './announcement.api'

describe('administrative announcement API', () => {
  afterEach(() => vi.restoreAllMocks())

  it.each([
    ['array response', [{ id: 'announcement-1', title: 'Title' }], [{ id: 'announcement-1', title: 'Title' }]],
    ['paginated response', { items: [{ id: 'announcement-2', title: 'Other title' }] }, [{ id: 'announcement-2', title: 'Other title' }]],
    ['empty response', undefined, []],
  ])('normalizes the admin list %s at the API boundary', async (_label, response, expected) => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: response } as never)

    await expect(announcementApi.listAdmin()).resolves.toEqual(expected)
    expect(get).toHaveBeenCalledWith('/announcements/admin')
  })

  it('loads and normalizes existing announcement response fields', async () => {
    const items = [
      {
        id: 'announcement-1',
        title: 'Current title',
        content: 'Current content',
        departmentId: 'department-1',
        createdAt: '2026-01-01',
        isActive: false,
      },
      {
        _id: 'announcement-2',
        _title: 'Legacy title',
        _content: 'Legacy content',
        _departmentId: null,
        _createdAt: '2025-01-01',
      },
    ]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items } } as never)

    await expect(announcementApi.listAdministrativePortal()).resolves.toEqual([
      {
        id: 'announcement-1',
        title: 'Current title',
        content: 'Current content',
        departmentId: 'department-1',
        createdAt: '2026-01-01',
        isActive: false,
      },
      {
        id: 'announcement-2',
        title: 'Legacy title',
        content: 'Legacy content',
        departmentId: null,
        createdAt: '2025-01-01',
        isActive: true,
      },
    ])
    expect(get).toHaveBeenCalledWith('/announcements')
  })
})
