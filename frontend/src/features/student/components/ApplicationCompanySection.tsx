import { NewCompanyForm } from './NewCompanyForm'
import { VerifiedCompanyPicker } from './VerifiedCompanyPicker'
import type { StudentCompany } from '../types'
import type { NewCompanyDraftDetails } from '../model/application-payload'

interface ApplicationCompanySectionProps {
  companyMode: 'SELECT' | 'NEW'
  onCompanyModeChange: (mode: 'SELECT' | 'NEW') => void
  companies: StudentCompany[]
  selectedCompanyId: string
  onSelectedCompanyChange: (companyId: string) => void
  companySearch: string
  onCompanySearchChange: (search: string) => void
  newCompany: NewCompanyDraftDetails
  onNewCompanyChange: (company: NewCompanyDraftDetails) => void
}

export function ApplicationCompanySection({
  companyMode,
  onCompanyModeChange,
  companies,
  selectedCompanyId,
  onSelectedCompanyChange,
  companySearch,
  onCompanySearchChange,
  newCompany,
  onNewCompanyChange,
}: ApplicationCompanySectionProps) {
  return (
    <>
      <div className="flex rounded-xl bg-gray-100 p-1 max-w-md">
        <button
          type="button"
          onClick={() => onCompanyModeChange('SELECT')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
            companyMode === 'SELECT'
              ? 'bg-white text-navy shadow-sm'
              : 'text-gray-600 hover:text-navy'
          }`}
        >
          Doğrulanmış Firmalardan Seç
        </button>
        <button
          type="button"
          onClick={() => onCompanyModeChange('NEW')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
            companyMode === 'NEW'
              ? 'bg-white text-navy shadow-sm'
              : 'text-gray-600 hover:text-navy'
          }`}
        >
          + Yeni Firma Ekle
        </button>
      </div>

      {companyMode === 'SELECT' ? (
        <VerifiedCompanyPicker
          companies={companies}
          selectedCompanyId={selectedCompanyId}
          onSelectedCompanyChange={onSelectedCompanyChange}
          companySearch={companySearch}
          onCompanySearchChange={onCompanySearchChange}
        />
      ) : (
        <NewCompanyForm company={newCompany} onCompanyChange={onNewCompanyChange} />
      )}
    </>
  )
}
