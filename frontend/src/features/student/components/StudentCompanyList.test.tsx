import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { StudentCompany } from '../types'
import { StudentCompanyList } from './StudentCompanyList'

const company: StudentCompany = {
  id: 'company-1',
  name: 'Example Company',
  taxNumber: '1234567890',
  sgkNumber: 'SGK-123',
  city: 'Konya',
  address: 'Campus Street 1',
  industry: 'Software',
  contactPhone: '+90 332 123 45 67',
  contactEmail: 'contact@example.test',
  website: 'example.test',
  isVerified: true,
}

describe('StudentCompanyList', () => {
  it('renders the existing company summary and forwards selection', () => {
    const onSelect = vi.fn()

    render(<StudentCompanyList companies={[company]} onSelect={onSelect} />)

    expect(screen.getByText('Example Company')).toBeInTheDocument()
    expect(screen.getByText('Doğrulanmış')).toBeInTheDocument()
    expect(screen.getByText('Konya')).toBeInTheDocument()
    expect(screen.getByText('Software')).toBeInTheDocument()
    expect(screen.getByText('VKN: 1234567890')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Example Company'))

    expect(onSelect).toHaveBeenCalledWith(company)
  })
})
