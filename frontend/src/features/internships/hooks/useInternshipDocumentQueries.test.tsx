import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  fetchInternshipDocuments,
  fetchRequiredDocumentTypes,
} from '../api/documents'
import { useInternshipDocumentQueries } from './useInternshipDocumentQueries'

vi.mock('../api/documents', () => ({
  fetchInternshipDocuments: vi.fn(),
  fetchRequiredDocumentTypes: vi.fn(),
}))

function renderQueries(internshipId: string | undefined) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  const rendered = renderHook(
    () => useInternshipDocumentQueries(internshipId),
    { wrapper },
  )

  return { ...rendered, queryClient }
}

describe('useInternshipDocumentQueries', () => {
  afterEach(() => vi.clearAllMocks())

  it('preserves both existing keys and raw API adapter calls', async () => {
    vi.mocked(fetchInternshipDocuments).mockResolvedValue([])
    vi.mocked(fetchRequiredDocumentTypes).mockResolvedValue([])
    const { queryClient } = renderQueries('internship-1')

    await waitFor(() => {
      expect(fetchInternshipDocuments).toHaveBeenCalledWith('internship-1')
      expect(fetchRequiredDocumentTypes).toHaveBeenCalledOnce()
    })
    expect(queryClient.getQueryCache().find({
      queryKey: ['internships', 'internship-1', 'documents'],
    })).toBeDefined()
    expect(queryClient.getQueryCache().find({
      queryKey: ['document-types'],
    })).toBeDefined()
  })

  it('keeps document reads disabled without an internship id while loading document types', async () => {
    vi.mocked(fetchRequiredDocumentTypes).mockResolvedValue([])
    const { queryClient } = renderQueries(undefined)

    await waitFor(() => expect(fetchRequiredDocumentTypes).toHaveBeenCalledOnce())
    expect(fetchInternshipDocuments).not.toHaveBeenCalled()
    expect(queryClient.getQueryCache().find({
      queryKey: ['internships', '', 'documents'],
    })).toBeDefined()
  })
})
