import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AcademicDocumentTypeFormModal } from './AcademicDocumentTypeFormModal'

describe('AcademicDocumentTypeFormModal', () => {
  it('renders the existing document type values and forwards edits and actions', () => {
    const onClose = vi.fn()
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
    const setName = vi.fn()
    const setDescription = vi.fn()
    const setSource = vi.fn()
    const setAllowedFormatsStr = vi.fn()
    const setMaxSizeMb = vi.fn()
    const setIsRequired = vi.fn()
    const setDisplayOrder = vi.fn()

    render(
      <AcademicDocumentTypeFormModal
        open
        editingItem={{
          id: 'type-1',
          departmentId: 'dept-1',
          name: 'Kabul Formu',
          description: null,
          isRequired: true,
          source: 'EXTERNAL_UPLOAD',
          allowedFileTypes: ['pdf'],
          maxFileSize: 5,
          displayOrder: 1,
          createdAt: '2026-01-01',
        }}
        name="Kabul Formu"
        setName={setName}
        description="Açıklama"
        setDescription={setDescription}
        source="EXTERNAL_UPLOAD"
        setSource={setSource}
        allowedFormatsStr="pdf, jpg"
        setAllowedFormatsStr={setAllowedFormatsStr}
        maxSizeMb={5}
        setMaxSizeMb={setMaxSizeMb}
        isRequired
        setIsRequired={setIsRequired}
        displayOrder={1}
        setDisplayOrder={setDisplayOrder}
        errors={{ name: 'Belge adı hatalı' }}
        isSaving={false}
        onSubmit={onSubmit}
        onClose={onClose}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Belge Türünü Düzenle' })).toBeVisible()
    expect(screen.getByLabelText('Belge Türü Adı *')).toHaveValue('Kabul Formu')
    expect(screen.getByLabelText('Açıklama / Yönerge (İsteğe Bağlı)')).toHaveValue('Açıklama')
    expect(screen.getByLabelText('İzin Verilen Formatlar (Virgülle ayırın)')).toHaveValue('pdf, jpg')
    expect(screen.getByText('Belge adı hatalı')).toBeVisible()

    fireEvent.change(screen.getByLabelText('Belge Türü Adı *'), { target: { value: 'Yeni ad' } })
    fireEvent.change(screen.getByLabelText('Maksimum Dosya Boyutu (MB) *'), { target: { value: '8' } })
    fireEvent.click(screen.getByLabelText(/Başvuru tesliminde yüklenmesi/))
    fireEvent.click(screen.getByRole('button', { name: 'Güncellemeleri Kaydet' }))
    fireEvent.click(screen.getByRole('button', { name: 'Vazgeç' }))

    expect(setName).toHaveBeenCalledWith('Yeni ad')
    expect(setMaxSizeMb).toHaveBeenCalledWith(8)
    expect(setIsRequired).toHaveBeenCalledWith(false)
    expect(onSubmit).toHaveBeenCalledOnce()
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('keeps create labels and disables submission while saving', () => {
    render(
      <AcademicDocumentTypeFormModal
        open
        editingItem={null}
        name=""
        setName={vi.fn()}
        description=""
        setDescription={vi.fn()}
        source="EXTERNAL_UPLOAD"
        setSource={vi.fn()}
        allowedFormatsStr="pdf, jpg, png"
        setAllowedFormatsStr={vi.fn()}
        maxSizeMb={5}
        setMaxSizeMb={vi.fn()}
        isRequired={false}
        setIsRequired={vi.fn()}
        displayOrder={1}
        setDisplayOrder={vi.fn()}
        errors={{}}
        isSaving
        onSubmit={(event) => event.preventDefault()}
        onClose={vi.fn()}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Yeni Belge Türü Ekle' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Belge Türünü Oluştur' })).toBeDisabled()
  })
})
