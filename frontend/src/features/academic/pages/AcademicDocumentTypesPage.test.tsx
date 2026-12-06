import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastContext } from '../../../components/ui/toast-context'
import { api } from '../../../lib/api'
import type { DocumentTypeItem } from '../api'
import { AcademicDocumentTypesPage } from './AcademicDocumentTypesPage'

const toast = { addToast: vi.fn(), dismissToast: vi.fn() }

const documentType: DocumentTypeItem = {
  id: 'document-type-1',
  departmentId: 'department-1',
  name: 'Kabul Formu',
  description: 'İşyeri onaylı form',
  isRequired: true,
  source: 'EXTERNAL_UPLOAD',
  allowedFileTypes: ['pdf'],
  maxFileSize: 5,
  displayOrder: 2,
  createdAt: '2026-01-01',
}

function renderPage(items: DocumentTypeItem[] = []) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  vi.spyOn(api, 'get').mockResolvedValue({ data: items } as never)
  const rendered = render(
    <QueryClientProvider client={queryClient}>
      <ToastContext.Provider value={toast}>
        <MemoryRouter>
          <AcademicDocumentTypesPage />
        </MemoryRouter>
      </ToastContext.Provider>
    </QueryClientProvider>,
  )
  return { ...rendered, queryClient }
}

describe('AcademicDocumentTypesPage actions', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    toast.addToast.mockReset()
    toast.dismissToast.mockReset()
  })

  it('validates and preserves the create payload and list invalidation', async () => {
    const { queryClient } = renderPage()
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    fireEvent.click(await screen.findByRole('button', { name: 'Yeni Belge Türü Ekle' }))
    fireEvent.click(screen.getByRole('button', { name: 'Belge Türünü Oluştur' }))
    expect(screen.getByText('Belge adı 2 ile 120 karakter arasında olmalıdır.')).toBeVisible()
    expect(post).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Belge Türü Adı *'), {
      target: { value: '  Kabul Formu  ' },
    })
    fireEvent.change(screen.getByLabelText('Açıklama / Yönerge (İsteğe Bağlı)'), {
      target: { value: '  İşyeri tarafından imzalanır.  ' },
    })
    fireEvent.change(screen.getByLabelText('Belge Kaynağı'), {
      target: { value: 'SYSTEM_GENERATED' },
    })
    fireEvent.change(screen.getByLabelText('Maksimum Dosya Boyutu (MB) *'), {
      target: { value: '8' },
    })
    fireEvent.change(screen.getByLabelText('İzin Verilen Formatlar (Virgülle ayırın)'), {
      target: { value: ' PDF, JPG,, ' },
    })
    fireEvent.change(screen.getByLabelText('Görüntüleme Sırası'), {
      target: { value: '4' },
    })
    fireEvent.click(screen.getByLabelText('Başvuru tesliminde yüklenmesi ZORUNLU belge'))
    fireEvent.click(screen.getByRole('button', { name: 'Belge Türünü Oluştur' }))

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith('/academic/document-types', {
        name: 'Kabul Formu',
        description: 'İşyeri tarafından imzalanır.',
        source: 'SYSTEM_GENERATED',
        allowedFormats: ['pdf', 'jpg'],
        maxSizeMb: 8,
        isRequired: true,
        displayOrder: 4,
      })
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['academic', 'document-types'] })
    })
    expect(toast.addToast).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Belge Türü Oluşturuldu',
      variant: 'success',
    }))
  })

  it('preserves edit values and update request', async () => {
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)
    renderPage([documentType])

    fireEvent.click(await screen.findByRole('button', { name: 'Düzenle' }))
    fireEvent.change(screen.getByLabelText('Belge Türü Adı *'), {
      target: { value: '  Güncellenmiş Form  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Güncellemeleri Kaydet' }))

    await waitFor(() => {
      expect(patch).toHaveBeenCalledWith('/academic/document-types/document-type-1', {
        name: 'Güncellenmiş Form',
        description: 'İşyeri onaylı form',
        source: 'EXTERNAL_UPLOAD',
        allowedFormats: ['pdf'],
        maxSizeMb: 5,
        isRequired: true,
        displayOrder: 2,
      })
    })
  })

  it('preserves delete confirmation, request, feedback, and list invalidation', async () => {
    const { queryClient } = renderPage([documentType])
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
    const remove = vi.spyOn(api, 'delete').mockResolvedValue({ data: {} } as never)

    fireEvent.click(await screen.findByRole('button', { name: 'Sil' }))
    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Evet, Sil' }))

    await waitFor(() => {
      expect(remove).toHaveBeenCalledWith('/academic/document-types/document-type-1')
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['academic', 'document-types'] })
    })
    expect(toast.addToast).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Silindi',
      variant: 'success',
    }))
  })
})
