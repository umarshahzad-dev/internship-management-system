import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { DepartmentOption } from '../api'
import type { AdminReportExportType } from '../model/report-export'
import { AdminReportExportConsole } from './AdminReportExportConsole'

const departments: DepartmentOption[] = [
  { id: 'department-1', name: 'Computer Engineering' },
]

function renderConsole(
  overrides: Partial<ComponentProps<typeof AdminReportExportConsole>> = {},
) {
  const callbacks = {
    onExportTypeChange: vi.fn(),
    onFormatChange: vi.fn(),
    onDepartmentChange: vi.fn(),
    onStatusChange: vi.fn(),
    onUserRoleChange: vi.fn(),
    onExport: vi.fn(),
  }

  const props: ComponentProps<typeof AdminReportExportConsole> = {
    exportType: 'all',
    format: 'xlsx',
    departmentId: '',
    status: '',
    userRole: '',
    departments,
    isExporting: false,
    ...callbacks,
    ...overrides,
  }

  const view = render(<AdminReportExportConsole {...props} />)
  return { ...view, callbacks }
}

describe('AdminReportExportConsole', () => {
  it('keeps export choices, department options, and filter callbacks', () => {
    const { callbacks } = renderConsole()

    fireEvent.click(screen.getByRole('button', { name: /Tüm Veriler/ }))
    fireEvent.click(screen.getByRole('button', { name: /Sadece Stajlar/ }))
    fireEvent.click(screen.getByRole('button', { name: /Sadece Kullanıcılar/ }))
    fireEvent.click(screen.getByRole('button', { name: /Sadece Firmalar/ }))
    fireEvent.change(screen.getByLabelText('Bölüm Filtresi'), {
      target: { value: 'department-1' },
    })
    fireEvent.change(screen.getByLabelText('Staj Durumu'), {
      target: { value: 'REVISION_REQUESTED' },
    })
    fireEvent.change(screen.getByLabelText('Kullanıcı Rolü'), {
      target: { value: 'ACADEMIC' },
    })

    expect(callbacks.onExportTypeChange.mock.calls.map(([type]) => type)).toEqual([
      'all',
      'internships',
      'users',
      'companies',
    ])
    expect(callbacks.onDepartmentChange).toHaveBeenCalledWith('department-1')
    expect(callbacks.onStatusChange).toHaveBeenCalledWith('REVISION_REQUESTED')
    expect(callbacks.onUserRoleChange).toHaveBeenCalledWith('ACADEMIC')
    expect(screen.getByRole('option', { name: 'Computer Engineering' })).toHaveValue(
      'department-1',
    )
  })

  it.each([
    ['all', false, false, true],
    ['internships', false, true, false],
    ['users', true, false, false],
    ['companies', true, true, false],
  ] as const)(
    'preserves format and filter availability for %s exports',
    (exportType: AdminReportExportType, statusDisabled, roleDisabled, csvDisabled) => {
      renderConsole({ exportType })

      expect(screen.getByLabelText('Staj Durumu')).toHaveProperty(
        'disabled',
        statusDisabled,
      )
      expect(screen.getByLabelText('Kullanıcı Rolü')).toHaveProperty(
        'disabled',
        roleDisabled,
      )
      expect(screen.getByRole('button', { name: 'CSV (.csv)' })).toHaveProperty(
        'disabled',
        csvDisabled,
      )
    },
  )

  it('preserves the existing EVALUATION token in the report status filter', () => {
    renderConsole({ exportType: 'internships' })

    const evaluationOption = screen.getByRole('option', { name: 'Değerlendirme' })
    expect(evaluationOption).toHaveValue('EVALUATION')
    expect(screen.queryByRole('option', { name: 'PENDING_EVALUATION' })).not.toBeInTheDocument()
  })

  it('keeps export button loading and callback behavior', () => {
    const { callbacks, rerender } = renderConsole()
    const exportButton = screen.getByRole('button', {
      name: 'Raporu Oluştur ve İndir',
    })
    fireEvent.click(exportButton)
    expect(callbacks.onExport).toHaveBeenCalledTimes(1)

    rerender(
      <AdminReportExportConsole
        exportType="all"
        format="xlsx"
        departmentId=""
        status=""
        userRole=""
        departments={departments}
        isExporting
        {...callbacks}
      />,
    )
    expect(screen.getByRole('button', { name: 'Rapor Hazırlanıyor...' })).toBeDisabled()
  })
})
