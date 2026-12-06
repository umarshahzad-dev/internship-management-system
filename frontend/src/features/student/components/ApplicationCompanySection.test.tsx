import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { StudentCompany } from '../types'
import type { NewCompanyDraftDetails } from '../model/application-payload'
import { ApplicationCompanySection } from './ApplicationCompanySection'

const companies: StudentCompany[] = [
  {
    id: 'company-1',
    name: 'Example Teknoloji',
    taxNumber: '1234567890',
    sgkNumber: null,
    city: 'Konya',
    address: 'Meram',
    industry: 'Bilişim',
    contactPhone: null,
    contactEmail: 'info@example.test',
    website: null,
    isVerified: true,
  },
  {
    id: 'company-2',
    name: 'Other Company',
    taxNumber: '0987654321',
    sgkNumber: null,
    city: 'Ankara',
    address: 'Çankaya',
    industry: 'Üretim',
    contactPhone: null,
    contactEmail: 'info@other.test',
    website: null,
    isVerified: true,
  },
]

const newCompany: NewCompanyDraftDetails = {
  name: '',
  taxNumber: '',
  sgkNumber: '',
  city: '',
  address: '',
  industry: '',
  phone: '',
  fax: '',
  website: '',
  contactEmail: '',
}

function renderSection(overrides: Partial<React.ComponentProps<typeof ApplicationCompanySection>> = {}) {
  const props: React.ComponentProps<typeof ApplicationCompanySection> = {
    companyMode: 'SELECT',
    onCompanyModeChange: vi.fn(),
    companies,
    selectedCompanyId: '',
    onSelectedCompanyChange: vi.fn(),
    companySearch: '',
    onCompanySearchChange: vi.fn(),
    newCompany,
    onNewCompanyChange: vi.fn(),
    ...overrides,
  }

  return { ...render(<ApplicationCompanySection {...props} />), props }
}

describe('ApplicationCompanySection', () => {
  it('filters companies by name or city and selects a matching company', () => {
    const onSelectedCompanyChange = vi.fn()
    renderSection({ companySearch: 'konya', onSelectedCompanyChange })

    expect(screen.getByText('Example Teknoloji')).toBeInTheDocument()
    expect(screen.queryByText('Other Company')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Example Teknoloji/ }))

    expect(onSelectedCompanyChange).toHaveBeenCalledWith('company-1')
  })

  it('filters companies by name and shows the existing empty state when there are no matches', () => {
    const view = renderSection({ companySearch: 'Other' })

    expect(screen.getByText('Other Company')).toBeInTheDocument()
    expect(screen.queryByText('Example Teknoloji')).not.toBeInTheDocument()

    view.rerender(
      <ApplicationCompanySection {...view.props} companySearch="no matching company" />,
    )

    expect(
      screen.getByText('Eşleşen doğrulanmış firma bulunamadı. "Yeni Firma Ekle" sekmesini kullanabilirsiniz.'),
    ).toBeInTheDocument()
  })

  it('retains the existing new-company fields and emits updates', () => {
    const onCompanyModeChange = vi.fn()
    const onNewCompanyChange = vi.fn()
    const view = renderSection({ onCompanyModeChange, onNewCompanyChange })

    fireEvent.click(screen.getByRole('button', { name: /Yeni Firma Ekle/ }))
    expect(onCompanyModeChange).toHaveBeenCalledWith('NEW')

    view.rerender(
      <ApplicationCompanySection
        {...view.props}
        companyMode="NEW"
        onCompanyModeChange={onCompanyModeChange}
        onNewCompanyChange={onNewCompanyChange}
      />,
    )
    fireEvent.change(screen.getByPlaceholderText('Örn: Aselsan Konya Silah Sistemleri A.Ş.'), {
      target: { value: 'New Company' },
    })

    expect(onNewCompanyChange).toHaveBeenCalledWith({ ...newCompany, name: 'New Company' })
    expect(screen.getByPlaceholderText('10 haneli VKN')).toBeRequired()
    expect(screen.getByPlaceholderText('staj@firma.example')).toBeRequired()
  })
})
