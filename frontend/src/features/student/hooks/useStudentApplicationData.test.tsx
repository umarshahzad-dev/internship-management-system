import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as applicationApi from '../api/application'
import { useStudentApplicationData } from './useStudentApplicationData'

function createWrapper() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

describe('useStudentApplicationData', () => {
  afterEach(() => vi.restoreAllMocks())

  it('returns application reference data and only externally uploaded document types', async () => {
    vi.spyOn(applicationApi, 'fetchStudentCompanies').mockResolvedValue([
      { id: 'company-1', name: 'Example Ltd' },
    ] as never)
    vi.spyOn(applicationApi, 'fetchStudentApplicationCalendar').mockResolvedValue({
      holidays: [],
      activeWindow: null,
    } as never)
    vi.spyOn(applicationApi, 'fetchStudentApplicationDocumentTypes').mockResolvedValue([
      { id: 'upload-1', name: 'Application PDF', source: 'EXTERNAL_UPLOAD' },
      { id: 'generated-1', name: 'Generated form', source: 'SYSTEM_GENERATED' },
    ] as never)
    vi.spyOn(applicationApi, 'fetchStudentApplicationProfile').mockResolvedValue({
      minInternshipDays: 20,
      maxInternshipDays: 60,
    } as never)
    const fetchInternship = vi.spyOn(applicationApi, 'fetchStudentApplicationInternship')
      .mockResolvedValue({ id: 'unused-internship' } as never)

    const { result } = renderHook(() => useStudentApplicationData(null), { wrapper: createWrapper() })

    await waitFor(() => expect(result.current.studentProfile?.minInternshipDays).toBe(20))
    expect(result.current.companies).toEqual([{ id: 'company-1', name: 'Example Ltd' }])
    expect(result.current.calendarData).toEqual({ holidays: [], activeWindow: null })
    expect(result.current.docTypes).toEqual([
      { id: 'upload-1', name: 'Application PDF', source: 'EXTERNAL_UPLOAD' },
    ])
    expect(fetchInternship).not.toHaveBeenCalled()
  })

  it('loads an existing internship only when an id is supplied', async () => {
    const fetchCompanies = vi.spyOn(applicationApi, 'fetchStudentCompanies').mockResolvedValue([])
    vi.spyOn(applicationApi, 'fetchStudentApplicationCalendar').mockResolvedValue({ holidays: [], activeWindow: null } as never)
    vi.spyOn(applicationApi, 'fetchStudentApplicationDocumentTypes').mockResolvedValue([])
    vi.spyOn(applicationApi, 'fetchStudentApplicationProfile').mockResolvedValue({ minInternshipDays: 20, maxInternshipDays: 60 } as never)
    const fetchInternship = vi
      .spyOn(applicationApi, 'fetchStudentApplicationInternship')
      .mockResolvedValue({ id: 'internship-1' } as never)

    const withoutId = renderHook(() => useStudentApplicationData(null), { wrapper: createWrapper() })
    await waitFor(() => expect(fetchCompanies).toHaveBeenCalled())
    expect(fetchInternship).not.toHaveBeenCalled()
    withoutId.unmount()

    const withId = renderHook(() => useStudentApplicationData('internship-1'), { wrapper: createWrapper() })
    await waitFor(() => expect(withId.result.current.existingData?.id).toBe('internship-1'))
    expect(fetchInternship).toHaveBeenCalledWith('internship-1')
  })
})
