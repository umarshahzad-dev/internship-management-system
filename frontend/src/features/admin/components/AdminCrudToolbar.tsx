import { DataToolbar, Select } from '../../../components/ui'

interface AdminCrudToolbarProps {
  showCompanyFilters: boolean
  search: string
  city: string
  industry: string
  isVerified: string
  cities: string[]
  industries: string[]
  onSearchChange: (value: string) => void
  onFilterChange: (key: 'city' | 'industry' | 'isVerified', value: string) => void
}

export function AdminCrudToolbar({
  showCompanyFilters,
  search,
  city,
  industry,
  isVerified,
  cities,
  industries,
  onSearchChange,
  onFilterChange,
}: AdminCrudToolbarProps) {
  return (
    <DataToolbar
      search={{
        value: search,
        onChange: onSearchChange,
        placeholder: 'Kayıtlarda ara',
      }}
      filters={
        showCompanyFilters ? (
        <div className="flex gap-2">
          <Select
            label="Şehir"
            value={city}
            onChange={(event) => onFilterChange('city', event.target.value)}
            options={[{ value: '', label: 'Tüm şehirler' }, ...cities.map((value) => ({ value, label: value }))]}
          />
          <Select
            label="Sektör"
            value={industry}
            onChange={(event) => onFilterChange('industry', event.target.value)}
            options={[{ value: '', label: 'Tüm sektörler' }, ...industries.map((value) => ({ value, label: value }))]}
          />
          <Select
            label="Doğrulama"
            value={isVerified}
            onChange={(event) => onFilterChange('isVerified', event.target.value)}
            options={[
              { value: '', label: 'Tümü' },
              { value: 'true', label: 'Doğrulanmış' },
              { value: 'false', label: 'Doğrulanmamış' },
            ]}
          />
        </div>
        ) : null
      }
    />
  )
}
