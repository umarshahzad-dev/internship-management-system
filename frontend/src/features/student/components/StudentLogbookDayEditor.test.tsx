import { createRef } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { ExpectedWorkingDay } from '../types'
import { StudentLogbookDayEditor } from './StudentLogbookDayEditor'

function makeDay(overrides: Partial<ExpectedWorkingDay> = {}): ExpectedWorkingDay {
  return {
    dayNumber: 1,
    date: '2026-06-01',
    id: 'log-1',
    isFilled: false,
    isRevisionFlagged: false,
    revisionNote: null,
    department: null,
    content: '',
    attachmentStorageKey: null,
    attachmentUrl: null,
    ...overrides,
  }
}

function renderEditor(
  overrides: Partial<React.ComponentProps<typeof StudentLogbookDayEditor>> = {},
) {
  const props: React.ComponentProps<typeof StudentLogbookDayEditor> = {
    day: makeDay(),
    isEditable: true,
    department: '',
    content: '',
    selectedFile: null,
    fileInputRef: createRef<HTMLInputElement>(),
    isSaving: false,
    onDepartmentChange: vi.fn(),
    onContentChange: vi.fn(),
    onFileSelect: vi.fn(),
    onClearFile: vi.fn(),
    onOpenFilePicker: vi.fn(),
    onSave: vi.fn(),
    ...overrides,
  }

  return { ...render(<StudentLogbookDayEditor {...props} />), props }
}

describe('StudentLogbookDayEditor', () => {
  it('shows the empty selection message and read-only footer when no day is selected', () => {
    renderEditor({ day: undefined, isEditable: false })

    expect(screen.getByText('Lütfen sol menüden bir gün seçiniz.')).toBeVisible()
    expect(screen.getByText('Bu gün salt okunur durumdadır.')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Günü Kaydet' })).toBeNull()
  })

  it('keeps a read-only revision day disabled while showing its note and attachment link', () => {
    renderEditor({
      day: makeDay({
        isFilled: true,
        isRevisionFlagged: true,
        revisionNote: 'Lütfen teknik ayrıntıları ekleyiniz.',
        attachmentStorageKey: 'logbook/log-1.pdf',
      }),
      isEditable: false,
      department: 'Yazılım',
      content: 'API testi yapıldı.',
    })

    expect(screen.getByText('Dolduruldu')).toBeVisible()
    expect(screen.getByText('Komisyon Revizyon İstedi')).toBeVisible()
    expect(screen.getByText('Lütfen teknik ayrıntıları ekleyiniz.')).toBeVisible()
    expect(screen.getByLabelText('Çalışılan Departman / Birim')).toBeDisabled()
    expect(screen.getByLabelText('Yapılan İşler ve Kazanımlar')).toBeDisabled()
    expect(screen.getByRole('link', { name: /Kayıtlı Ek Dosyayı Görüntüle/ })).toHaveAttribute(
      'href',
      '/api/v1/daily-logs/log-1/attachment',
    )
    expect(screen.queryByRole('button', { name: 'Dosyayı Değiştir' })).toBeNull()
    expect(screen.getByText('Bu gün salt okunur durumdadır.')).toBeVisible()
  })

  it('uses a supplied attachment URL instead of the fallback endpoint', () => {
    renderEditor({
      day: makeDay({
        attachmentStorageKey: 'logbook/log-1.pdf',
        attachmentUrl: 'https://files.example.test/log-1.pdf',
      }),
      isEditable: false,
    })

    expect(screen.getByRole('link', { name: /Kayıtlı Ek Dosyayı Görüntüle/ })).toHaveAttribute(
      'href',
      'https://files.example.test/log-1.pdf',
    )
  })

  it('forwards edits and file actions and preserves save and pending states', () => {
    const onDepartmentChange = vi.fn()
    const onContentChange = vi.fn()
    const onFileSelect = vi.fn()
    const onOpenFilePicker = vi.fn()
    const onClearFile = vi.fn()
    const onSave = vi.fn()
    const selectedFile = new File(['attachment'], 'evidence.pdf', { type: 'application/pdf' })
    const { container, rerender, props } = renderEditor({
      day: makeDay({ attachmentStorageKey: 'logbook/log-1.pdf' }),
      onDepartmentChange,
      onContentChange,
      onFileSelect,
      onOpenFilePicker,
      onClearFile,
      onSave,
    })

    fireEvent.change(screen.getByLabelText('Çalışılan Departman / Birim'), {
      target: { value: 'Ar-Ge' },
    })
    fireEvent.change(screen.getByLabelText('Yapılan İşler ve Kazanımlar'), {
      target: { value: 'Servis testleri tamamlandı.' },
    })
    expect(onDepartmentChange).toHaveBeenCalledWith('Ar-Ge')
    expect(onContentChange).toHaveBeenCalledWith('Servis testleri tamamlandı.')

    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')
    expect(fileInput).not.toBeNull()
    expect(fileInput).toHaveAttribute('accept', '.pdf,image/png,image/jpeg')
    fireEvent.change(fileInput!, { target: { files: [selectedFile] } })
    expect(onFileSelect).toHaveBeenCalledWith(selectedFile)
    rerender(<StudentLogbookDayEditor {...props} selectedFile={selectedFile} />)
    fireEvent.click(screen.getByRole('button', { name: 'Dosyayı Değiştir' }))
    expect(onOpenFilePicker).toHaveBeenCalledOnce()

    const selectedFileClearButton = screen
      .getByText(/evidence\.pdf/)
      .closest('span')
      ?.querySelector('button')
    expect(selectedFileClearButton).not.toBeNull()
    fireEvent.click(selectedFileClearButton!)
    expect(onClearFile).toHaveBeenCalledOnce()

    const saveButton = screen.getByRole('button', { name: 'Günü Kaydet' })
    expect(saveButton).toBeDisabled()
    rerender(
      <StudentLogbookDayEditor {...props} content="Çalışma tamamlandı." selectedFile={selectedFile} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Günü Kaydet' }))
    expect(onSave).toHaveBeenCalledOnce()

    rerender(
      <StudentLogbookDayEditor
        {...props}
        content="Çalışma tamamlandı."
        selectedFile={selectedFile}
        isSaving
      />,
    )
    expect(screen.getByRole('button', { name: 'Kaydediliyor...' })).toBeDisabled()
  })
})
