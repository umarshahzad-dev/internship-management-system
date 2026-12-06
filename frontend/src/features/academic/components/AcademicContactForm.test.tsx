import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AcademicContactForm } from './AcademicContactForm'

describe('AcademicContactForm', () => {
  it('shows the controlled contact fields and forwards edits and save', () => {
    const onPhoneChange = vi.fn()
    const onAddressChange = vi.fn()
    const onSave = vi.fn()

    render(
      <AcademicContactForm
        phone="555 123 4567"
        address="Fakülte Binası"
        phoneError={null}
        isDirty
        isSaving={false}
        onPhoneChange={onPhoneChange}
        onAddressChange={onAddressChange}
        onSave={onSave}
      />,
    )

    expect(screen.getByLabelText('İletişim Telefonu')).toHaveValue('555 123 4567')
    expect(screen.getByLabelText('Ofis / Çalışma Adresi')).toHaveValue('Fakülte Binası')
    expect(screen.getByText('Dahili veya cep telefonu numarası')).toBeVisible()

    fireEvent.change(screen.getByLabelText('İletişim Telefonu'), { target: { value: '555 000 0000' } })
    fireEvent.change(screen.getByLabelText('Ofis / Çalışma Adresi'), { target: { value: 'Yeni adres' } })
    fireEvent.click(screen.getByRole('button', { name: 'Değişiklikleri Kaydet' }))

    expect(onPhoneChange).toHaveBeenCalledWith('555 000 0000')
    expect(onAddressChange).toHaveBeenCalledWith('Yeni adres')
    expect(onSave).toHaveBeenCalledOnce()
  })

  it('preserves the existing disabled conditions and phone validation message', () => {
    const { rerender } = render(
      <AcademicContactForm
        phone=""
        address=""
        phoneError={null}
        isDirty={false}
        isSaving={false}
        onPhoneChange={vi.fn()}
        onAddressChange={vi.fn()}
        onSave={vi.fn()}
      />,
    )

    const saveButton = screen.getByRole('button', { name: 'Değişiklikleri Kaydet' })
    expect(saveButton).toBeDisabled()

    rerender(
      <AcademicContactForm
        phone="invalid"
        address=""
        phoneError="Telefon numarası yalnızca rakam, +, -, boşluk ve parantez içerebilir."
        isDirty
        isSaving={false}
        onPhoneChange={vi.fn()}
        onAddressChange={vi.fn()}
        onSave={vi.fn()}
      />,
    )

    expect(screen.getByText('Telefon numarası yalnızca rakam, +, -, boşluk ve parantez içerebilir.')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Değişiklikleri Kaydet' })).toBeDisabled()
  })
})
