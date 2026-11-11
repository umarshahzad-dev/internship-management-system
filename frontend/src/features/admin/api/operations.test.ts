import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  createAdminOperation,
  deleteAdminDepartment,
  fetchAdminOperationDepartments,
  fetchAdminOperations,
  fetchAdminUser,
  fetchAdminUserCsvTemplate,
  importAdminUsers,
  updateAdminOperation,
  updateAdminUserActiveStatus,
} from './operations'

describe('admin operations API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches users or departments with current filters and pagination', async () => {
    const rows = [{ id: 'user-1' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: rows, total: 1, page: 2, pageSize: 10 } } as never)

    await expect(fetchAdminOperations('users', {
      search: 'student', role: 'STUDENT', departmentId: 'department-1',
      page: 2, pageSize: 10, sortBy: 'name', sortDir: 'ASC',
    })).resolves.toMatchObject({ items: rows, total: 1, page: 2, pageSize: 10 })

    expect(get).toHaveBeenCalledWith('/users', {
      params: {
        search: 'student', role: 'STUDENT', departmentId: 'department-1',
        page: 2, pageSize: 10, sortBy: 'name', sortDir: 'ASC',
      },
    })
  })

  it('fetches department options with the existing fixed page size', async () => {
    const departments = [{ id: 'department-1', name: 'Engineering' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: departments } } as never)

    await expect(fetchAdminOperationDepartments()).resolves.toEqual(departments)
    expect(get).toHaveBeenCalledWith('/departments', { params: { page: 1, pageSize: 100 } })
  })

  it('fetches a user detail from the existing path', async () => {
    const user = { id: 'user-1', firstName: 'Ada' }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: user } as never)

    await expect(fetchAdminUser('user-1')).resolves.toBe(user)
    expect(get).toHaveBeenCalledWith('/users/user-1')
  })

  it('creates or updates records with the existing dynamic mode and payload', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)
    const payload = { firstName: 'Ada', departmentId: 'department-1' }

    await createAdminOperation('users', payload)
    await updateAdminOperation('users', 'user-1', payload)

    expect(post).toHaveBeenCalledWith('/users', payload)
    expect(patch).toHaveBeenCalledWith('/users/user-1', payload)
  })

  it('deletes a department from the current endpoint', async () => {
    const remove = vi.spyOn(api, 'delete').mockResolvedValue({ data: {} } as never)

    await deleteAdminDepartment('department-1')

    expect(remove).toHaveBeenCalledWith('/departments/department-1')
  })

  it('imports users with the same multipart body', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const formData = new FormData()
    formData.append('file', new Blob(['csv']), 'users.csv')

    await importAdminUsers(formData)

    expect(post).toHaveBeenCalledWith('/users/import', formData)
  })

  it('downloads the existing CSV template as a blob', async () => {
    const blob = new Blob(['csv'], { type: 'text/csv' })
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: blob } as never)

    await expect(fetchAdminUserCsvTemplate()).resolves.toBe(blob)
    expect(get).toHaveBeenCalledWith('/users/template-csv', { responseType: 'blob' })
  })

  it('updates active status using the existing user patch contract', async () => {
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)

    await updateAdminUserActiveStatus('user-1', false)

    expect(patch).toHaveBeenCalledWith('/users/user-1', { isActive: false })
  })
})
