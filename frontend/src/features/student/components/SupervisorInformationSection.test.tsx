import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  SupervisorInformationSection,
  type SupervisorInformation,
} from './SupervisorInformationSection'

const supervisor: SupervisorInformation = {
  fullName: '',
  branch: 'Yazılım',
  title: '',
  email: '',
}

describe('SupervisorInformationSection', () => {
  it('retains the existing supervisor fields and branch options', () => {
    render(<SupervisorInformationSection supervisor={supervisor} onChange={vi.fn()} />)

    expect(screen.getByPlaceholderText('Örn: Dr. Ahmet Yılmaz')).toBeRequired()
    expect(screen.getByPlaceholderText('Örn: Kıdemli Yazılım Mühendisi')).toBeRequired()
    expect(screen.getByPlaceholderText('ahmet@firma.example')).toBeRequired()
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Yazılım',
      'Bilgisayar',
      'Elektronik',
      'Sistem',
      'Diğer',
    ])
  })

  it('emits the updated supervisor object while retaining other values', () => {
    const onChange = vi.fn()
    render(<SupervisorInformationSection supervisor={supervisor} onChange={onChange} />)

    fireEvent.change(screen.getByPlaceholderText('Örn: Dr. Ahmet Yılmaz'), {
      target: { value: 'Ada Yılmaz' },
    })

    expect(onChange).toHaveBeenCalledWith({ ...supervisor, fullName: 'Ada Yılmaz' })
  })
})
